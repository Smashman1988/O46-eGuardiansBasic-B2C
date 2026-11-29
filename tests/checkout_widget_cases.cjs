const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function checkoutWidgets(browser, views, fixture, snapshot, dealer) {
    const limit = dealer ? 199 : 54;
    const data = snapshot(1, 1, 30, [10, 10]);
    const [a, b] = data.basketItems;
    Object.assign(data.basket, {shippingCountryId:1, shippingProfileId:19, couponDiscount:0,
        itemSum:30, itemSumNet:30, shippingAmount:6.99, totalVats:[{vatValue:19}]});
    for (const [index,item] of data.basketItems.entries()) {
        item.itemId = 11;
        Object.assign(item.variation.data.variation, {id:item.variationId, itemId:11, weightG:index ? 125 : 1000});
    }
    const rrp = value => ({currency:'EUR', isNet:dealer, price:{value:1000}, unitPrice:{value}});
    const money = (value,lang,currency = 'EUR') => new Intl.NumberFormat(lang,{style:'currency',currency}).format(value);
    const view = async page => page.evaluate(() => {
        const visible = el => Boolean(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
        const meter = document.querySelector('.o46-free-ship');
        const box = document.querySelector('.o46-save');
        const weight = document.querySelector('[data-o46-total-weight]');
        return {saving:visible(box) && box.querySelector('.you-save-total').textContent, label:box?.querySelector('.o46-save__label').textContent,
            weight:visible(weight) && weight.textContent, remaining:visible(meter) && meter.querySelector('.o46-remaining').textContent,
            done:meter?.classList.contains('o46-free-ship--done'),
            rows:[...document.querySelectorAll('.basket-list-item')].map(row => [row.__vue__.basketItem.id,
                row.querySelector('.o46-rrp-line')?.textContent ?? null, row.querySelector('.o46-weight-line')?.textContent ?? null]),
            reads:trace.reads.length, writes:trace.writes.length};
    });
    async function update(page, basket, items) {
        await page.evaluate(async ({basket,items}) => {
            ceresStore.commit('setBasket', basket);
            ceresStore.commit('setBasketItems', items);
            await Promise.resolve();
            await Vue.nextTick();
            await Vue.nextTick();
        }, {basket,items});
    }
    for (const route of ['basket','checkout']) {
        for (const lang of ['de','en','fr','it','es']) {
            const {page,errors} = await fixture(browser,views,lang,true,structuredClone(data),{route});
            try {
                await page.setViewportSize(lang === 'de' ? {width:1366,height:900} : {width:390,height:844});
                await page.addStyleTag({path:path.resolve(__dirname,'../resources/css/checkout.min.css')});
                assert.equal((await view(page)).saving,false,'initial zero hides the entire badge');
                const one = structuredClone(a);
                one.variation.data.prices.rrp = rrp(15);
                const two = structuredClone(b);
                two.variation.data.prices.rrp = rrp(24);
                await update(page,data.basket,[two,one]);
                let v = await view(page);
                assert.equal(v.saving,money(19,lang));
                assert.deepEqual(v.rows.map(row => row.slice(0,2)),[[two.id,money(24,lang)],[one.id,money(15,lang)]]);
                if (lang !== 'de') assert.notEqual(v.label,'Du sparst bei deinem Einkauf:');
                if (dealer) {
                    const kg = grams => new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:3}).format(grams/1000)+' kg';
                    assert.equal(v.weight,kg(1125));
                    assert.ok(v.rows[0][2].endsWith(kg(125)));
                }
                const basket = structuredClone(data.basket);
                for (const amount of [limit-.01,limit,limit+.01]) {
                    Object.assign(basket,{itemSum:amount,itemSumNet:amount,shippingAmount:amount >= limit ? 0 : 6.99});
                    await update(page,basket,[one,two]);
                    v = await view(page);
                    assert.ok(v.remaining);
                    assert.equal(v.done,amount >= limit);
                    if (amount < limit) assert.ok(v.remaining.includes(money(.01,lang)));
                }
                if (process.env.O46_WIDGET_IMAGES && (lang === 'de' || lang === 'en')) {
                    await page.addStyleTag({content:'#widget-example {max-width: 440px; font-family: Arial, sans-serif;}'});
                    // Crop out the fixture's Ceres controls. These are the published widget CSS and wrappers.
                    await page.locator('#widget-example').screenshot({path:path.join(process.env.O46_WIDGET_IMAGES,
                        (dealer?'B2B':'B2C')+'-'+route+'-'+lang+'.png'),animations:'disabled'});
                }
                one.quantity = 3;
                one.price = 7.5;
                await update(page,basket,[one]);
                assert.equal((await view(page)).saving,money(22.5,lang),'confirmed tier price, quantity and removal');
                one.price = 0;
                await update(page,basket,[one]);
                assert.equal((await view(page)).saving,money(45,lang),'genuine zero price');
                one.price = null;
                await update(page,basket,[one]);
                assert.equal((await view(page)).saving,false,'missing price');
                one.price = 20;
                await update(page,basket,[one]);
                assert.equal((await view(page)).saving,false,'RRP below selling price');
                one.price = 10;
                one.variation.data.prices.rrp.isNet = !dealer;
                await update(page,basket,[one]);
                assert.equal((await view(page)).saving,false,'opposite tax basis');
                one.variation.data.prices.rrp = rrp(15);
                const bundle = structuredClone(one);
                Object.assign(bundle,{itemType:11,price:10,quantity:1});
                const child = structuredClone(two);
                Object.assign(child,{itemType:12,itemBundleRowId:bundle.id,quantity:2});
                await update(page,basket,[bundle,child]);
                v = await view(page);
                assert.equal(v.saving,money(5,lang),'bundle head counted once');
                assert.equal(v.rows.find(row=>row[0]===child.id)[1],null);
                if (dealer) assert.ok(v.weight.startsWith('1'));
                if (dealer) {
                    delete one.variation.data.variation.weightG;
                    await update(page,basket,[one,two]);
                    v = await view(page);
                    assert.equal(v.weight,false,'partial weights suppress the entire total');
                    assert.ok(v.rows[1][2]);
                    one.variation.data.variation.weightG = 0;
                    await update(page,basket,[one]);
                    assert.ok((await view(page)).weight.startsWith('0'));
                }
                await update(page,{...basket,itemSum:55,itemSumNet:199,shippingAmount:6.99,basketAmount:56.99,
                    couponCode:'LOCAL',couponCampaignType:'promotion',couponDiscount:-5},[two]);
                v = await view(page);
                if (dealer) assert.equal(v.remaining,false,'coupon basis not confirmed for webshop minimum');
                else assert.ok(v.remaining.includes(money(4,lang)));
                assert.equal(v.saving,money(14,lang),'cart coupon excluded from merchandise RRP saving');
                await update(page,{...basket,shippingCountryId:4},[two]);
                assert.equal(Boolean((await view(page)).remaining),dealer);
                await update(page,{...basket,currency:'CHF'},[two]);
                v = await view(page);
                assert.equal(v.remaining,false);
                assert.equal(v.saving,false,'EUR reference cannot be shown as CHF');
                two.variation.data.prices.rrp.currency = 'CHF';
                await update(page,{...basket,currency:'CHF'},[two]);
                assert.equal((await view(page)).saving,money(14,lang,'CHF'));
                if (!dealer) {
                    await update(page,{...basket,shippingAmount:6.99},[one]);
                    assert.equal((await view(page)).remaining,false,'paid shipping overrides reached threshold');
                    await update(page,{...basket,shippingProfileId:99,itemSum:40,shippingAmount:6.99},[one]);
                    assert.equal((await view(page)).remaining,false,'unknown profile under limit');
                }
                await page.evaluate(() => {
                    ceresStore.commit('setIsBasketLoading',true);
                    ceresStore.commit('setIsBasketLoading',false);
                });
                v = await view(page);
                assert.equal(v.remaining,false);
                assert.equal(v.saving,false,'failed mutation without confirming IO response');
                await update(page,basket,[]);
                v = await view(page);
                assert.deepEqual([v.saving,v.weight,v.remaining,v.rows.length,v.reads,v.writes],[false,false,false,0,0,0]);
                assert.deepEqual(errors,[]);
                console.log('PASS widgets',route,lang);
            } finally { await page.close(); }
        }
    }
    for (const widget of dealer ? ['meter','savings','weight'] : ['meter','savings']) {
        const single = structuredClone(data);
        single.basketItems = [structuredClone(a)];
        single.basketItems[0].variation.data.prices.rrp = rrp(15);
        const {page,errors} = await fixture(browser, views,'de',true,single,{route:'checkout',widget});
        try {
            await page.addStyleTag({path:path.resolve(__dirname,'../resources/css/checkout.min.css')});
            const v = await view(page);
            assert.deepEqual([!!v.remaining,!!v.saving,!!v.weight],[widget==='meter',widget==='savings',widget==='weight']);
            assert.equal(v.rows[0][1],money(15,'de'));
            assert.deepEqual([v.reads,v.writes,errors],[0,0,[]]);
            console.log('PASS standalone',widget);
        } finally { await page.close(); }
    }
};
