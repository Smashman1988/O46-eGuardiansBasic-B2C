const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const headings = {
    de: 'Gutschein einlösen', en: 'Redeem a coupon', fr: 'Utiliser un bon de réduction',
    it: 'Utilizza un buono sconto', es: 'Canjear un cupón'
};

async function stylePreview(page) {
    const head = fs.readFileSync(path.join(root, 'resources/views/PageDesign/Partials/Head.twig'), 'utf8');
    const critical = head.match(/<style>(@font-face[\s\S]*?)<\/style>/)[1];
    const embedFonts = css => css.replace(/url\(["']?(?:\{\{ headThemePath \}\}|\.\.)\/documents\/fonts\/([^()'"]+\.woff2)["']?\)/g,
        (_, file) => 'url(data:font/woff2;base64,' +
            fs.readFileSync(path.join(root, 'resources/documents/fonts', file)).toString('base64') + ')');
    await page.addStyleTag({content: embedFonts(critical)});
    for (const file of ['checkout.min.css', 'main.min.css']) {
        await page.addStyleTag({content: embedFonts(fs.readFileSync(path.join(root, 'resources/css', file), 'utf8'))});
    }
    await page.addStyleTag({content: '#coupon-example { box-sizing:border-box; width:100%; max-width:460px; padding:12px; background:white; }'});
}

module.exports = async function testCoupon({browser, views, fixture, snapshot, pageDesign, ceres, intent}) {
    const directive = pageDesign.match(/<script>([^<]*Vue\.directive\('o46-active-coupon'[^<]*)<\/script>/)[1];
    const dictionary = Object.fromEntries([...fs.readFileSync(path.join(ceres, 'resources/lang/de/Template.properties'), 'utf8')
        .matchAll(/^(coupon\w+)\s*=\s*"([^"]*)"/gm)].map(match => [match[1], match[2]]));
    for (const [lang, label] of Object.entries(headings)) {
        const layouts = views[lang].couponLayouts;
        for (const route of ['basket', 'checkout']) {
            assert.ok(layouts[route].includes(label), lang + ' ' + route);
            assert.equal(layouts[route].match(/<details\b/g)?.length, 1);
            assert.equal(layouts[route].match(/<coupon><\/coupon>/g)?.length, 1);
        }
        assert.doesNotMatch(layouts.unconfigured, /<details|<coupon>/);
        assert.doesNotMatch(layouts.other, /<details/);
        assert.match(layouts.other, /<coupon><\/coupon>/);
    }
    function basket(quantity, active) {
        const gross = quantity * 26 + 30;
        const state = snapshot(quantity, 1, +(gross / 1.19).toFixed(2), [26, 30]);
        const discount = active ? -Math.round(gross * 7) / 100 : 0;
        const shipping = gross + discount < 54 ? 6.99 : 0;
        Object.assign(state.basket, {itemSum:gross, totalVats:[{vatValue:19}], basketAmount:+(gross + discount + shipping).toFixed(2),
            shippingAmount:shipping, couponCode:active ? 'LOCAL7' : null, couponDiscount:discount, couponCampaignType:active ? 'promotion' : null});
        state.basketItems.forEach(item => {
            item.variation.data.prices.rrp = {currency:'EUR', isNet:false, unitPrice:{value:item.price + 10}};
        });
        return state;
    }
    async function mount(route, initial, reload) {
        const setup = await fixture(browser, views, 'de', true, initial, {
            route, reload, translations:dictionary, visibleFields:['totalSumGross','promotionCoupon']
        });
        const {page} = setup;
        await page.addScriptTag({content:directive});
        await page.evaluate(({html, valid, removed}) => {
            const component = name => ceresRequire('./resources/js/src/app/components/' + name + '.vue').default;
            Vue.component('coupon', component('basket/Coupon'));
            Vue.component('icon', component('pageDesign/Icon'));
            Vue.prototype.$translate = ceresRequire('./resources/js/src/app/services/TranslationService.js').default.translate;
            App.config.log.data = ['print_errors', 'print_success'];
            window.couponRequests = [];
            $.ajaxTransport('+json', options => {
                if (!options.url.includes('/rest/io/coupon')) return;
                return {send(_, complete) {
                    const deleting = options.type === 'DELETE';
                    const code = deleting ? options.url.split('/').pop() : new URLSearchParams(options.data).get('couponCode');
                    couponRequests.push([options.type, code]);
                    const ok = code === 'LOCAL7';
                    const reply = ok ? {data:{}, events:{AfterBasketChanged:deleting ? removed : valid}} :
                        {data:{}, error:{code:400,message:'Invalid coupon'}};
                    complete(ok ? 200 : 400, ok ? 'OK' : 'Bad Request', {text:JSON.stringify(reply)});
                }, abort() {}};
            });
            const container = document.createElement('div');
            container.id = 'coupon-example';
            container.innerHTML = html;
            container.querySelector('.widget-basket-totals').remove(); // Actual totals are already mounted by the shared fixture.
            document.getElementById('page-body').append(container);
            new Vue({el:container, store:ceresStore});
        }, {html:views.de.couponLayouts[route], valid:basket(1,true), removed:basket(1,false)});
        return setup;
    }
    function ui(page) {
        return {panel:page.locator('.o46-coupon'), summary:page.locator('.o46-coupon > summary'),
            input:page.locator('[data-testing=coupon-input]'), remove:page.locator('[data-testing=coupon-remove]')};
    }
    const counts = page => page.evaluate(() => [couponRequests.length, trace.reads.length, trace.writes.length]);
    const isOpen = panel => panel.evaluate(el => el.open);
    async function assertAmounts(page, total, saving, remaining) {
        await page.waitForFunction(({total,saving,remaining}) => {
            const meter = document.querySelector('.o46-free-ship');
            return document.querySelector('.cmp-totals .totalSum dd')?.textContent.trim() === String(total) &&
                document.querySelector('.you-save-total')?.textContent.includes(saving) &&
                (remaining ? meter.querySelector('.o46-remaining').textContent.includes(remaining) : meter.classList.contains('o46-free-ship--done'));
        }, {total,saving,remaining});
    }

    for (const route of ['basket', 'checkout']) {
        const setup = await mount(route, basket(1,false));
        const {page, errors} = setup;
        try {
            const {panel, summary, input} = ui(page);
            await stylePreview(page);
            const device = route === 'basket' ? 'Desktop' : 'Mobil';
            await page.setViewportSize(route === 'basket' ? {width:1366,height:900} : {width:390,height:844});
            async function capture(state) {
                if (process.env.O46_COUPON_IMAGES) {
                    await page.locator('#coupon-example').screenshot({path:path.join(process.env.O46_COUPON_IMAGES, device + '-' + state + '.png')});
                }
            }
            assert.equal(await isOpen(panel), false);
            assert.equal(await input.isVisible(), false);
            await capture('geschlossen');
            await summary.click();
            assert.ok(await input.isVisible());
            await capture('offen');
            const {right, maxRight, fieldWidth} = await panel.evaluate(el => ({
                right:el.querySelector('button').getBoundingClientRect().right, maxRight:el.getBoundingClientRect().right,
                fieldWidth:el.querySelector('input').getBoundingClientRect().width
            }));
            assert.ok(right <= maxRight && fieldWidth > 100, device + ' native controls fit');
            await summary.press('Space');
            assert.equal(await isOpen(panel), false);
            await summary.press('Enter');
            await summary.press('Tab');
            assert.equal(await input.evaluate(el => document.activeElement === el), true);
            assert.deepEqual(await counts(page), [0,0,0], 'Disclosure alone makes no requests');
            await assertAmounts(page, 56, '20,00', null);

            await input.fill('INVALID');
            await input.press('Enter');
            await page.waitForFunction(message => ceresRequire('./resources/js/src/app/services/NotificationService.js')
                .getNotifications().all().some(n => n.context === 'danger' && n.message === message), dictionary.couponRedeemFailure);
            assert.equal(await input.inputValue(), 'INVALID');
            assert.ok(await isOpen(panel));
            if (route === 'basket') {
                await intent(page, 0, 2);
                await page.waitForFunction(() => trace.writes.length === 1);
                await page.evaluate(state => finishPut(state), basket(2,false));
                await assertAmounts(page, 82, '30,00', null);
                assert.ok(await isOpen(panel));
                assert.equal(await input.inputValue(), 'INVALID');
                await intent(page, 0, 1);
                await page.waitForFunction(() => trace.writes.length === 2);
                await page.evaluate(state => finishPut(state), basket(1,false));
                await assertAmounts(page, 56, '20,00', null);
            }
            await input.fill('LOCAL7');
            await page.locator('[data-testing=coupon-redeem]').click();
            await assertAmounts(page, 59.07, '20,00', '1,92');
            assert.ok(await input.isDisabled());
            assert.deepEqual(await page.evaluate(() => couponRequests), [['POST','INVALID'],['POST','LOCAL7']]);
            const saved = await page.evaluate(() => ({basket:ceresStore.state.basket.data, basketItems:ceresStore.state.basket.items}));
            await page.reload();
            await mount(route, saved, setup);
            assert.ok(await isOpen(panel), 'Active coupon opens after reload');
            assert.equal(await input.inputValue(), 'LOCAL7');
            await ui(page).remove.click();
            await assertAmounts(page, 56, '20,00', null);
            assert.ok(await isOpen(panel));
            assert.ok(await input.isEnabled());
            assert.equal(await input.inputValue(), '');
            assert.deepEqual(await page.evaluate(() => couponRequests), [['DELETE','LOCAL7']]);
            await summary.click();
            assert.equal(await isOpen(panel), false);
            await page.evaluate(state => ceresStore.commit('setBasket', state.basket), basket(1,true));
            assert.ok(await isOpen(panel), 'A coupon confirmed after mount opens a closed panel');
            await summary.click();
            await page.evaluate(state => ceresStore.commit('setBasket', state.basket), basket(2,true));
            assert.equal(await isOpen(panel), false, 'A refresh with the same code respects a manual close');
            assert.deepEqual(errors, []);
            console.log('PASS coupon ' + route + ' / ' + device + ': disclosure, keyboard, native redeem/error/remove, reload, totals, shipping and savings');
        } finally { await page.close(); }
    }
    console.log('PASS coupon placement and headings for DE, EN, FR, IT, ES; unconfigured pages preserved');
};
