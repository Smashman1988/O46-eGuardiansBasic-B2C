// node tests/checkout_compatibility.cjs <Ceres reference> <seo_pagination.json>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {chromium} = require('playwright');

const [ceres, report] = process.argv.slice(2);
const layouts = JSON.parse(fs.readFileSync(report)).cases;
const pageDesign = fs.readFileSync('resources/views/PageDesign/PageDesign.twig', 'utf8');
const historyScript = pageDesign.match(/<script data-eg-session-history>([\s\S]*?)<\/script>/)[1];
// Start only the published jQuery, Bootstrap and API event bridge. No storefront or provider is mounted.
function loadBridge(bundle, entry) {
    const source = fs.readFileSync(path.join(ceres, 'resources/js/dist', bundle + '.js'), 'utf8');
    const start = 'return __webpack_require__(__webpack_require__.s = "./resources/js/src/' + entry + '.js");';
    assert.ok(source.includes(start), 'Expected Ceres entry in ' + bundle);
    return source.replace(start, `
    __webpack_require__("./node_modules/bootstrap/dist/js/bootstrap.js");
    __webpack_require__("./resources/js/src/app/jQuery.js");
    const api = __webpack_require__("./resources/js/src/app/services/ApiService.js");
    api.initListener();
    api.listen("FixtureChanged", () => trace.ceres++);
`);
}

async function checkEvents(browser, layout, delay, eventBridge) {
    const page = await browser.newPage({serviceWorkers:'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const origin = 'https://checkout.invalid';
    const scripts = layouts[layout].scripts;
    const tags = scripts.map(asset => '<script src="/' + asset + '"' +
        (asset.startsWith('js/jquery-') ? '' : ' defer') + '></script>');
    const html = '<body id="isVueView"><div id="vue-app" data-eg-handler="initShopData" data-eg-event="load">' +
        '<button id="theme" data-eg-handler="tgClass" data-eg-event="click touchend"></button>' +
        '<button id="order"></button><button id="empty" data-eg-event=""></button></div><button id="totop"></button>' +
        '<script>window.trace={ceres:0,plugin:0,rootLoad:0,theme:0,foreign:0,empty:0,order:0};</script>' +
        '<script src="/ceres.js"></script><script>window.firstJQuery=jQuery;' +
        'jQuery(document).on("fixtureReady.probe",()=>trace.plugin++);' +
        'jQuery("#vue-app").on("load.probe",()=>trace.rootLoad++);' +
        'jQuery("#theme").on("click.probe",()=>trace.foreign++);' +
        'jQuery("#empty").on("click.probe",()=>trace.empty++);' +
        'document.addEventListener("click",e=>{if(e.target.id==="order" && !e.defaultPrevented)trace.order++});' +
        'window.publishFixture=()=>{jQuery(document).trigger("fixtureReady");' +
        'jQuery(document).trigger("ajaxComplete",[{responseText:JSON.stringify({events:{FixtureChanged:{}}})},{supressNotifications:true}]);};' +
        'publishFixture();</script>' +
        tags.join('') + '</body>';
    try {
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.origin === origin && url.pathname === '/') return route.fulfill({contentType:'text/html', body:html});
            if (url.origin === origin && url.pathname === '/ceres.js') return route.fulfill({contentType:'text/javascript', body:eventBridge});
            if (url.origin === origin && scripts.includes(url.pathname.slice(1) + url.search)) {
                if (delay) await new Promise(resolve => setTimeout(resolve, delay));
                return route.fulfill({contentType:'text/javascript', path:path.join('resources', url.pathname.slice(1))});
            }
            errors.push('Unexpected request ' + url.pathname);
            return route.abort();
        });
        await page.goto(origin);
        const result = await page.evaluate(() => {
            // Repeat the normal binding pass as happens after dynamic DOM insertion.
            eGuardians.events.initShopData = () => {};
            eGuardians.events.tgClass = () => trace.theme++;
            eGuardians.initialize();
            eGuardians.initialize();
            window.publishFixture();
            $('#vue-app').triggerHandler('load');
            $('#theme').trigger('click').trigger('touchend');
            $('#empty').trigger('click');
            document.querySelector('#order').click();
            document.querySelector('#order').click();
            return {...trace, sameJQuery:window.firstJQuery === window.jQuery};
        });
        assert.deepEqual(errors, []);
        return result;
    } finally { await page.close(); }
}

async function checkHistory({member=false, persisted=false, generation='', saved='', contact=0, back=false, timeout=false}) {
    const events = {}, calls = [];
    const history = {state:back ? {egMemberGeneration:saved} : {}, replaceState(value) { this.state=value; }};
    const root = {hasAttribute:()=>member, getAttribute:()=>'/de/', style:{setProperty(){}}};
    vm.runInNewContext(historyScript, {
        document:{documentElement:root, querySelector:()=>null}, history,
        performance:{getEntriesByType:()=>[{type:back?'back_forward':'navigate'}]},
        localStorage:{getItem:()=>generation}, window:{addEventListener:(name,fn)=>{events[name]=fn;}},
        AbortSignal, fetch:async () => {
            calls.push('check');
            if (timeout) throw Error('fixture timeout');
            return {status:200,json:async()=>({data:{id:contact}})};
        },
        location:{origin:'https://checkout.invalid',reload:()=>calls.push('reload'),replace:()=>calls.push('home')}
    });
    if (persisted) { events.pagehide({persisted}); events.pageshow({persisted}); }
    await new Promise(resolve=>setImmediate(resolve));
    return calls;
}

(async () => {
    for (const [options, expected] of [
        [{},[]], [{member:true},[]], [{persisted:true},[]],
        [{member:true,persisted:true,contact:7},['check','reload']],
        [{member:true,persisted:true,contact:0},['check','home']],
        [{member:true,persisted:true,timeout:true},['check','home']],
        [{member:true,back:true,saved:'old',generation:'new'},['home']]
    ]) assert.deepEqual(await checkHistory(options),expected);
    console.log('7/7 simulated private checkout history cases');
    const browser = await chromium.launch({executablePath:process.env.O46_BROWSER_EXECUTABLE});
    try {
        const failures = [];
        let count = 0;
        for (const [bundle, entry] of [['ceres-checkout','checkout'], ['ceres-client','entry-client']]) {
            const bridge = loadBridge(bundle, entry);
            for (const layout of ['layout-route/tpl.checkout/checkout/', 'layout-route/tpl.category.content/kasse/?return=amazon',
                'checkout-layout/es/linked-new/ceres-base', 'checkout-layout/fr/class/unset']) {
                for (const delay of [0,150]) {
                    const actual = await checkEvents(browser,layout,delay,bridge);
                    try { assert.deepEqual(actual,{ceres:2,plugin:2,rootLoad:1,theme:2,foreign:1,empty:1,order:2,sameJQuery:true}); }
                    catch { failures.push({bundle,layout,delay,actual}); }
                    count++;
                }
            }
        }
        assert.deepEqual(failures, []);
        console.log(count + ' checkout cases passed: Ceres and plugin events before/after theme init, listener ownership and two clicks.');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
