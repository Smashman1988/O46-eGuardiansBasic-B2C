const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const headings = {
    de: 'Gutscheincode einlösen', en: 'Redeem a coupon code', fr: 'Utiliser un code promo',
    it: 'Applica un codice sconto', es: 'Canjear un código promocional'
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
    await page.addStyleTag({content: '#coupon-example { box-sizing:content-box; padding:8px; background:white; }'});
}

async function checkLayout(page, columnWidth, inline, imagePrefix) {
    const example = page.locator('#coupon-example');
    const panel = example.locator('details');
    const summary = panel.locator('summary');
    const input = panel.locator('input');
    await example.evaluate((el, width) => { el.style.width = width + 'px'; }, columnWidth);
    await page.evaluate(() => document.fonts.ready);
    const capture = async state => {
        if (imagePrefix && process.env.O46_COUPON_IMAGES) {
            await example.screenshot({path:path.join(process.env.O46_COUPON_IMAGES, imagePrefix + '-' + state + '.png')});
        }
    };
    assert.equal(await input.isVisible(), false);
    const closed = await panel.boundingBox();
    await capture('geschlossen');
    await summary.click();
    assert.ok(await input.isVisible());
    const [opened, label, field, button] = await Promise.all([panel.boundingBox(), summary.boundingBox(),
        input.boundingBox(), panel.locator('button').boundingBox()]);
    const centerY = r => r.y + r.height / 2;
    assert.ok(field.width > 100 && button.x + button.width <= opened.x + opened.width);
    const text = await input.evaluate(el => {
        const style = getComputedStyle(el);
        const placeholder = getComputedStyle(el, '::placeholder');
        const context = document.createElement('canvas').getContext('2d');
        context.font = [placeholder.fontWeight, placeholder.fontSize, placeholder.fontFamily].join(' ');
        return {value:el.placeholder, required:context.measureText(el.placeholder).width,
            available:el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)};
    });
    assert.ok(text.required <= text.available,
        columnWidth + 'px: "' + text.value + '" needs ' + text.required + 'px, available ' + text.available + 'px');
    assert.ok((Math.abs(centerY(field) - centerY(button)) < 1 && button.x >= field.x + field.width - 1) ||
        (!inline && columnWidth < 320 && button.y >= field.y + field.height),
        'The field and button align or wrap without overlap in a very narrow column');
    if (inline) {
        assert.ok(Math.abs(opened.height - closed.height) < 1, 'Opening a wide panel keeps its height');
        assert.ok(field.x >= label.x + label.width - 1 && Math.abs(centerY(label) - centerY(field)) < 1);
        assert.ok(opened.x + opened.width - button.x - button.width >= 32, 'Arrow has its own hit area');
    } else {
        assert.ok(opened.height > closed.height && field.y >= label.y + label.height - 1, 'Narrow column stacks the input');
    }
    await capture('offen');
    await input.click();
    assert.ok(await input.isVisible(), 'Clicking the input does not close the panel');
    await panel.click({position:{x:opened.width - 18, y:label.height / 2}});
    assert.equal(await input.isVisible(), false, 'Right-hand arrow closes the panel');
    return field.width;
}

module.exports = async function testCoupon({browser, views, fixture, snapshot, pageDesign, ceres, intent}) {
    const directive = pageDesign.match(/<script>([^<]*Vue\.directive\('o46-active-coupon'[^<]*)<\/script>/)[1];
    function nativeLabels(lang) {
        // The Ceres reference ships DE/EN/FR. The IT/ES field and redeem labels come from preview 428.
        if (lang === 'it') return {couponEnterCoupon:'Inserisci il codice coupon', couponRedeem:'Riscattare', couponRemove:'Rimuovi'};
        if (lang === 'es') return {couponEnterCoupon:'Introduce el código de cupón', couponRedeem:'Redimir', couponRemove:'Quitar'};
        const file = path.join(ceres, 'resources/lang', lang, 'Template.properties');
        return Object.fromEntries([...fs.readFileSync(file, 'utf8').matchAll(/^(coupon\w+)\s*=\s*"([^"]*)"/gm)]
            .map(match => [match[1], match[2]]));
    }
    const dictionary = nativeLabels('de');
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
    async function mount(route, initial, reload, lang = 'de') {
        const setup = await fixture(browser, views, lang, true, initial, {
            route, reload, translations:lang === 'de' ? dictionary : nativeLabels(lang), visibleFields:['totalSumGross','promotionCoupon']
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
            if (App.templateType === 'checkout') container.className = 'checkout';
            container.innerHTML = html;
            container.querySelector('.widget-basket-totals').remove(); // Actual totals are already mounted by the shared fixture.
            document.getElementById('page-body').append(container);
            new Vue({el:container, store:ceresStore});
        }, {html:views[lang].couponLayouts[route], valid:basket(1,true), removed:basket(1,false)});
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
            const name = route === 'basket' ? 'Warenkorb' : 'Kasse';
            assert.equal(await isOpen(panel), false);
            await page.setViewportSize({width:1366,height:900});
            const minimumField = await checkLayout(page, 640, true);
            const wideField = await checkLayout(page, route === 'basket' ? 684 : 781, true, name + '-Desktop');
            assert.ok(wideField > minimumField, 'Input expands with the available column');
            await checkLayout(page, 564, false);
            await checkLayout(page, 365, false); // Narrow ShopBuilder column in a wide browser.
            await page.setViewportSize({width:390,height:844});
            await checkLayout(page, route === 'basket' ? 365 : 325, false, name + '-Mobil');
            await checkLayout(page, 295, false);
            if (route === 'basket') {
                await page.setViewportSize({width:1366,height:900});
                await page.locator('#coupon-example').evaluate(el => { el.style.width = '684px'; });
            }
            await summary.press('Enter');
            await summary.press('Space');
            assert.equal(await isOpen(panel), false);
            assert.ok(await summary.evaluate(el => {
                const style = getComputedStyle(el);
                return el.matches(':focus-visible') && style.outlineStyle === 'solid' &&
                    style.outlineColor === 'rgb(99, 121, 78)' && parseFloat(style.outlineWidth) >= 2;
            }), 'Keyboard focus uses the visible muted outline');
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
            console.log('PASS coupon ' + route + ': desktop, mobile, narrow desktop column, keyboard, native redeem/error/remove, reload, totals, shipping and savings');
        } finally { await page.close(); }
    }
    for (const lang of ['en','fr','it','es']) {
        for (const route of ['basket','checkout']) {
            const {page, errors} = await mount(route, basket(1,false), undefined, lang);
            try {
                await stylePreview(page);
                assert.equal((await page.locator('.o46-coupon summary').innerText()).trim(), headings[lang]);
                for (const width of [684, 678, 640, 564, 365, 325, 295]) {
                    const image = route === 'checkout' && width === 325 ? lang + '-Kasse-schmal' : undefined;
                    await checkLayout(page, width, width >= 640, image);
                }
                assert.deepEqual(errors, []);
            } finally { await page.close(); }
        }
    }
    console.log('PASS coupon placement, headings and wide/narrow layout for DE, EN, FR, IT, ES; unconfigured pages preserved');
};
