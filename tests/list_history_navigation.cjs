// Real back/forward traversal against local documents and the shipped theme bundles.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');
const { PNG } = require(path.join(path.dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));

const [engine = 'webkit', profile = 'mobile', repetitions = '3', reportFile] = process.argv.slice(2);
const archive = process.env.O46_HISTORY_FIXTURE ? require(path.resolve(process.env.O46_HISTORY_FIXTURE)) : null;
const matrix = fs.existsSync('resources/js/matrix.min.js');
const cold = !!process.env.O46_HISTORY_COLD;
const requests = [];
let origin;
// Rendered CategoryListItem fixture, real list wrappers and the category CSS from
// this checkout. Only product identities, destinations and image bytes are local.
const actualCard = fs.readFileSync(path.join(__dirname, 'fixtures/list_history_card.html'), 'utf8');
const head = fs.readFileSync('resources/views/PageDesign/Partials/Head.twig', 'utf8');
const categoryCss = head.match(/{% else %}\s*(<style>@font-face[\s\S]*?<\/style>)/)[1].replaceAll('{{ headThemePath }}', '');
function listTags(fragment) {
    const name = fragment ? 'CategoryItemContent' : 'CategoryItem';
    const twig = fs.readFileSync('resources/views/Category/Item/' + name + '.twig', 'utf8');
    return [twig.match(/<div class="category-product-list row"[^>]*>/)[0], twig.match(/<article class="post [^"]+">/)[0]];
}
const fullTags = listTags(false), fragmentTags = listTags(true);

function asset(name) {
    return '<script src="/js/' + name + '.min.js" defer></script>';
}
function listPage(url) {
    const n = Number(url.searchParams.get('page') || 1);
    const next = new URL(url);
    const sorted = new URL(url);
    sorted.searchParams.set('sorting','sorting.price.avg_asc');
    next.searchParams.set('page', n + 1);
    next.searchParams.set('quickViewItem', 'true');
    const group = url.pathname === '/search/' ? 20000 : url.searchParams.has('facets') ? 10000 : 0;
    const [listTag, postTag] = url.searchParams.has('quickViewItem') ? fragmentTags : fullTags;
    const cards = Array.from({length: 12}, (_, index) => {
        const order = url.searchParams.has('sorting') ? 11 - index : index;
        const id = group + (n - 1) * 12 + order + 1;
        const body = archive ? archive.card(id, index) : actualCard.replaceAll('ITEM', String(id)).replaceAll('/photo.svg', '/photo.svg?item=' + id);
        return postTag + body + '</article>';
    });
    return '<header class="main-header stickyhead" style="position:fixed;inset:0 0 auto;height:62px">Artikelliste</header>' +
        '<div data-list-controls style="padding-top:64px;height:' + (n === 1 ? 240 : 70) + 'px">' +
        '<div class="eg-dropdown-sort"><ul><li><span data-eg-href="' + sorted.pathname + sorted.search.replaceAll('&','&amp;') + '">Preis aufsteigend</span></li></ul></div></div>' +
        '<section class="categoriegrid page-content container"><div class="row"><div class="col-12 category-paging-host">' +
        listTag + cards.join('') + '</div></div></div></section>' +
        (n < 32 ? '<a class="pagination__next" href="' + next.pathname + next.search.replaceAll('&', '&amp;') + '">Weiter</a><button class="view-more-button">Weitere Artikel</button>' : '') +
        '<footer><a href="/neue-kategorie/">Neue Kategorie</a></footer>';
}

function serve(req, res) {
    const url = new URL(req.url, origin);
    const file = url.pathname;
    requests.push(file + url.search);
    const send = (type, body, cache) => {
        res.writeHead(200, {'Content-Type': type, 'Cache-Control': cache || 'public, max-age=600',
            'Content-Security-Policy': "default-src 'self' data:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'"});
        res.end(body);
    };
    if (file.startsWith('/js/')) {
        const source = path.join('resources/js', path.basename(file));
        return send('application/javascript', fs.readFileSync(source));
    }
    if (file === '/style.css') return send('text/css', fs.readFileSync('resources/css/main.min.css'));
    if (file.startsWith('/rest/')) return send('application/json', JSON.stringify({data: {basket: {itemQuantity: 0, itemSum: 0, itemWishListIds: []}}}));
    if (archive && file.includes('/item/images/')) return archive.image(file, res);
    if (file === '/photo.svg') return setTimeout(() => send('image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#32679b"/><circle cx="320" cy="210" r="130" fill="#dfcebd"/></svg>', 'no-store'), 180);
    if (!/^\/(?:alle-artikel|kategorie|search|pdp|neue-kategorie)\//.test(file)) { res.writeHead(404); return res.end(); }
    const pdp = file.startsWith('/pdp/');
    const gallery = '<article class="single"><div class="eg-gallery-frame"><a id="ItemImgZoom" class="MagicZoomPlus" href="/photo.svg"><img src="/photo.svg" width="480" height="360"></a></div></article>';
    const html = '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + categoryCss + '<link rel="stylesheet" href="/style.css">' +
        (archive ? archive.head(pdp, file) : '') +
        '<style>footer{height:' + (cold ? 40 : 500) + 'px}</style></head><body>' +
        (pdp ? (archive ? archive.gallery(file) : gallery) + '<a href="/neue-kategorie/">Neue Kategorie</a>' : listPage(url)) +
        '<button id="totop">Top</button><script>window.activeLang="de";window.messageServiceTranslations={};addEventListener("load",()=>eGuardians.initialize());</script>' +
        '<script src="/js/jquery-3.7.1.min.js"></script><script src="/js/core.min.js" data-eg-magiczoom-src="/js/magiczoom.min.js"' +
        (matrix ? ' data-eg-matrix-src="/js/matrix.min.js"' : '') + ' defer></script>' +
        (pdp ? '<script src="/js/item.min.js"' + (matrix ? ' data-eg-matrix' : '') + ' defer></script>' + asset('magiczoom') : asset('cat')) + '</body></html>';
    const respond = () => send('text/html;charset=utf-8', html, 'no-cache');
    if (cold && url.searchParams.has('quickViewItem')) setTimeout(respond,350);
    else respond();
}

async function paint(page) {
    const image = PNG.sync.read(await page.screenshot({scale: 'css'}));
    let painted = 0, sampled = 0;
    for (let y = Math.floor(image.height / 5); y < image.height * .8; y += 8) {
        for (let x = 4; x < image.width; x += 8) {
            const offset = (y * image.width + x) * 4;
            if (Math.min(...image.data.subarray(offset, offset + 3)) < 235) painted++;
            sampled++;
        }
    }
    return painted / sampled;
}
function position(id) {
    const card = document.querySelector('[data-eg-item="' + id + '"]');
    return {y: scrollY, top: card?.getBoundingClientRect().top, cards: document.querySelectorAll('.post').length,
        document: performance.timeOrigin, nodes: document.getElementsByTagName('*').length,
        persisted: window.lastPageshow, scrollMode: history.scrollRestoration, anchor: history.state?.egListAnchor};
}
async function run(browser, route, cycles) {
    const ctx = await browser.newContext(profile === 'mobile' ? devices['iPhone 15 Pro Max'] : {viewport: {width: 1440, height: 900}});
    const page = await ctx.newPage();
    const errors = [], rows = [];
    if (archive?.instrument) await archive.instrument(ctx);
    page.on('pageerror', e => errors.push(e.message));
    await ctx.addInitScript(() => { addEventListener('pageshow', event => {window.lastPageshow = event.persisted;}); });
    try {
        const entryUrl = new URL(route, origin);
        if (entryUrl.searchParams.has('facets')) {
            entryUrl.searchParams.delete('sorting');
            await page.goto(entryUrl.href);
            await page.locator('.eg-dropdown-sort li span').click();
            await page.waitForURL(origin + route);
        } else await page.goto(entryUrl.href);
        const sequential = route === '/alle-artikel/';
        for (let n = 0; n < (sequential ? 0 : 2); n++) {
            await page.locator('.view-more-button').evaluate(el => el.focus({preventScroll:true}));
            await page.keyboard.press('Enter');
            await page.waitForFunction(count => document.querySelectorAll('.post').length >= count,(n + 2) * 12);
        }
        const href = page.url();
        for (let n = 0; n < cycles; n++) {
            const group = route.startsWith('/search/') ? 20000 : route.includes('facets=') ? 10000 : 0;
            const id = sequential ? 6 + n : group + (cold ? 34 - n % 3 : 28 + n % 3);
            const card = page.locator('[data-eg-item="' + id + '"]');
            if (!await card.count()) {
                await page.locator('.post').last().evaluate(el => el.scrollIntoView({block:'end'}));
                await card.waitFor({state:'attached'});
            }
            await card.evaluate(el => el.scrollIntoView({block: 'center'}));
            await page.waitForFunction(() => {
                const feed = InfiniteScroll.data(document.querySelector('.category-product-list'));
                return feed?.getClosestScrollPage() === feed?.scrollPage;
            });
            const before = await page.evaluate(position, id);
            await card.evaluate(el => { window.cardBeforeDeparture = el; });
            const returnUrl = page.url();
            const restored = () => page.waitForFunction(({id,url}) => location.href === url && !!document.querySelector('[data-eg-item="'+id+'"]'),
                {id,url:returnUrl},{timeout:3500});
            const pLink = card.locator('a[href^="/pdp/"]').first();
            await pLink.click();
            await page.waitForURL('**/pdp/**');
            await page.waitForFunction(() => window.MagicZoom?.running?.(document.querySelector('#ItemImgZoom')));
            const firstPdpPaint = await paint(page);
            let pdpPaint = firstPdpPaint;
            if (firstPdpPaint <= .008) {
                await page.waitForTimeout(500);
                pdpPaint = await paint(page);
            }
            const start = requests.length;
            await page.goBack({waitUntil:'commit'});
            await page.waitForFunction(() => window.lastPageshow !== undefined && document.querySelector('.category-product-list'));
            await restored();
            const initial = await page.evaluate(position, id);
            const firstListPaint = await paint(page);
            let listPaint = firstListPaint;
            if (firstListPaint <= .008) {
                await page.waitForTimeout(500);
                listPaint = await paint(page);
            }
            const after = await page.evaluate(position, id);
            assert.equal(page.url(), returnUrl);
            const drift = Math.abs(before.top - after.top);
            const restoreRequests = requests.slice(start);
            const sample = archive?.sample && (n === 0 || (n + 1) % 10 === 0) ? await archive.sample(page) : undefined;
            rows.push({id, before, initial, after, drift, firstListPaint, listPaint, firstPdpPaint, pdpPaint, requests: restoreRequests, sample});
            assert.ok(drift <= 1, JSON.stringify(rows.at(-1)));
            assert.ok(Math.abs(initial.top - after.top) <= 1, 'Return moved after pageshow');
            assert.ok(listPaint > .008 && pdpPaint > .008, 'Empty viewport');
            if (after.persisted) {
                assert.equal(after.document, before.document);
                assert.ok(after.cards >= before.cards, 'Previously loaded cards survived');
                assert.equal(await card.evaluate(el => el === window.cardBeforeDeparture), true);
                    assert.equal(restoreRequests.filter(u => /^\/(alle-artikel|kategorie|search)\//.test(u)).length, 0);
            }
            assert.ok(restoreRequests.filter(u => u.includes('quickViewItem')).length <= (after.persisted ? 0 : after.anchor?.following || 0));
            assert.equal(restoreRequests.filter(u => u.includes('/rest/') || u.includes('/search-service')).length, 0);
            if (n === 0 || (n + 1) % 10 === 0) {
                await page.goForward({waitUntil:'commit'});
                await page.waitForURL('**/pdp/**',{waitUntil:'commit',timeout:5000});
                await page.waitForFunction(() => window.lastPageshow !== undefined && document.querySelector('#ItemImgZoom'));
                await page.goBack({waitUntil:'commit'});
                await page.waitForFunction(() => window.lastPageshow !== undefined && document.querySelector('.category-product-list'));
                await restored();
                assert.equal(page.url(), returnUrl);
                const backAgain = await page.evaluate(position,id);
                assert.ok(Math.abs(backAgain.top - before.top) <= 1, JSON.stringify({before,backAgain}));
            }
        }
        // A newly followed category link has its own new entry. Back and forward
        // also cover a list reached in the forward direction with its own offset.
        await page.goto(origin + '/neue-kategorie/');
        assert.equal(await page.evaluate(() => scrollY), 0);
        const next = page.locator('[data-eg-item="8"]');
        await next.evaluate(el => el.scrollIntoView({block:'center'}));
        await paint(page);
        const forward = await page.evaluate(position, 8);
        await page.goBack({waitUntil:'commit'});
        await page.waitForURL(u => u.pathname !== '/neue-kategorie/', {waitUntil:'commit',timeout:5000});
        await page.waitForFunction(() => window.lastPageshow !== undefined && document.querySelector('.category-product-list'));
        await page.goForward({waitUntil:'commit'});
        await page.waitForURL('**/neue-kategorie/**',{waitUntil:'commit',timeout:5000});
        await page.waitForFunction(() => window.lastPageshow !== undefined && document.querySelector('.category-product-list'));
        const forwardAgain = await page.evaluate(position, 8);
        assert.ok(Math.abs(forwardAgain.top - forward.top) <= 1, JSON.stringify({forward,forwardAgain}));
        assert.deepEqual(errors, []);
        return {route: href, rows, errors};
    } catch (e) {
        e.message += ' [' + route + ', ' + rows.length + ' Zyklen; URL ' + page.url() + ']';
        e.progress = rows;
        throw e;
    }
    finally {await ctx.close();}
}
(async () => {
    const server = http.createServer(serve);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    origin = 'http://127.0.0.1:' + server.address().port;
    let browser;
    const result = {engine, profile, routes: []};
    try {
        browser = await (engine === 'webkit' ? webkit : chromium).launch(engine === 'webkit' ? (process.env.O46_WEBKIT_PAGE_CACHE ? {headless:false,args:['--enable-page-cache=true']} : {}) :
            {channel: 'chrome', ignoreDefaultArgs: cold ? [] : ['--disable-back-forward-cache']});
        if (profile === 'grid') {
            result.grid = await require('./list_history_grid.cjs')(browser,origin,requests,cold,engine);
        } else for (const [route, cycles] of [['/alle-artikel/', Number(repetitions)], ['/kategorie/?facets=155&sorting=sorting.price.avg_asc', 4], ['/search/?query=kappa&sorting=sorting.price.avg_desc', 3], ['/kategorie/', 2]]) {
            result.routes.push(await run(browser,route,cycles));
        }
        console.log('PASS', engine, profile, result.grid?.length || result.routes.reduce((sum,r) => sum + r.rows.length,0), 'Rückkehrvorgänge');
    } catch(e) {result.error = e.stack; result.partial = e.progress; console.error(e.message.slice(0,2200)); process.exitCode = 1;}
    finally {
        if (reportFile) fs.writeFileSync(reportFile, JSON.stringify(result,null,1));
        if (browser) await browser.close();
        server.close();
    }
})();

