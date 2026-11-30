// Same-origin IO responses with real Ceres basket subscribers, Twig cards and theme click handlers.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');

async function checkLayout(page, offers) {
    const column = 'widget-inner col-xl-6 col-lg-6 col-md-6 col-sm-12 col-12';
    await page.setContent(`<body data-o46-basket-sync><main id="page-body">
        <div class="widget widget-code"><div class="widget-inner"><div style="padding-left:10px">Reservierungshinweis</div></div></div>
        <div class="widget widget-grid widget-two-col row o46-basket-layout">
            <div class="${column}"><div>Positionen</div></div>
            <div class="${column}"><div>Summe
                <div class="amazon-pay-button-wrapper"><div class="amazon-pay-button" style="position:relative;width:500px"></div></div>
                <div class="widget paypal-smart-button"><div class="paypalSmartButtons"><div class="paypal-buttons"
                    style="display:inline-block;width:100%;max-width:500px;height:40px"></div></div></div>
            </div></div>
        </div>${offers}</main></body>`);
    for (const asset of ['checkout', 'main']) await page.addStyleTag({path:'resources/css/'+asset+'.min.css'});
    const grid = page.locator('.o46-basket-layout');
    const offersGrid = page.locator('.o46-live-grid-four');
    await page.locator('.amazon-pay-button').evaluate(el => {
        el.attachShadow({mode:'open'}).innerHTML='<div id="gold" style="position:absolute;inset:0;width:100%;max-width:600px;height:32px"></div>';
    });
    const hintStart = () => page.getByText('Reservierungshinweis').evaluate(element => {
        const text = document.createRange();
        text.selectNodeContents(element);
        return text.getBoundingClientRect().left;
    });
    for (const width of [390,700,768,820,1246,1280,1440,1920,2560]) {
        await page.setViewportSize({width,height:850});
        const [left,right] = await grid.locator(':scope > .widget-inner > div').evaluateAll(
            elements=>elements.map(e=>e.getBoundingClientRect().toJSON()));
        assert.equal(left.width,right.width);
        assert.equal(left.left,width-right.right);
        assert.equal(left.width,width<768 ? width-10 : Math.min((width-46)/2,750));
        assert.equal(await hintStart(),left.left);
        if (width<768) assert.ok(right.top>=left.bottom);
        else {
            assert.equal(right.left,width/2+8);
            assert.equal(left.right,width/2-8);
        }
        const gold = await page.locator('#gold').boundingBox();
        assert.equal(gold.width,Math.min(right.width,600));
        assert.equal(gold.x + gold.width/2,right.left + right.width/2);
        const paypal = await page.locator('.paypal-buttons').boundingBox();
        assert.equal(paypal.width,Math.min(right.width,500));
        assert.equal(paypal.x + paypal.width/2,right.left + right.width/2);
        const capacity = width<768 ? 2 : 4;
        const layouts = await offersGrid.evaluate(element => {
            const all = [...element.children], layouts = [];
            for (let n=1; n<=all.length; n++) {
                element.replaceChildren(...all.slice(0,n));
                layouts.push([...element.children].map(card=>card.getBoundingClientRect().toJSON()));
            }
            return layouts;
        });
        assert.equal(layouts.length,4);
        for (const boxes of layouts) {
            assert.equal(boxes.filter(b=>b.top===boxes[0].top).length,Math.min(boxes.length,capacity));
            assert.ok(boxes.every(box=>Math.abs(box.width-width/capacity)<1));
            for (const top of new Set(boxes.map(b=>b.top))) {
                const row = boxes.filter(b=>b.top===top);
                assert.ok(Math.abs(row[0].left-(width-row.at(-1).right))<1);
            }
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    }
    await grid.evaluate(e=>e.classList.remove('o46-basket-layout'));
    assert.equal(await page.locator('.widget-grid > .widget-inner').last().locator(':scope > div').evaluate(e=>e.offsetWidth),600);
    assert.equal(await hintStart(),10);
}

module.exports = async function ({browser,views,fixture,snapshot,php,twig}) {
    const html = execFileSync(php,['tests/live_shopping_grid.php',twig,'--render-basket'],{encoding:'utf8'});
    const start = snapshot(1,1,40.34,[48,17]);
    const end = structuredClone(start);
    const offer = end.basketItems[1];
    offer.itemId = 10007;
    offer.variation.id = offer.variationId = 110007;
    start.basketItems.pop();
    Object.assign(start.basket,{itemQuantity:1,itemSum:48,shippingAmount:6.99,basketAmount:54.99});
    Object.assign(end.basket,{itemQuantity:2,itemSum:65,itemSumNet:54.62,shippingAmount:0,basketAmount:65});
    for (const item of end.basketItems) item.variation.data.prices.rrp = {currency:'EUR',isNet:false,unitPrice:{value:item.price+10}};
    start.basketItems[0].variation.data.prices = end.basketItems[0].variation.data.prices;

    const page = await browser.newPage();
    const calls = [], errors = [];
    page.on('pageerror', error=>errors.push(error.message));
    try {
        await page.route('**/*', async route=>{
            const req=route.request(), url=new URL(req.url());
            if (req.isNavigationRequest() && url.pathname==='/warenkorb/') return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
            if (req.resourceType()==='image') return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
            calls.push([req.method(),url.pathname]);
            if (url.searchParams.get('quickViewItem')==='true' && url.pathname==='/product-10007/') {
                return route.fulfill({contentType:'text/html',body:'<article data-item data-eg-active-variation="110007"><input data-item-quantity value="1"><button data-eg-event="click" data-eg-handler="addItemToBasket">In den Warenkorb</button></article>'});
            }
            if (url.pathname==='/rest/io/basket/items/' && req.method()==='POST') {
                const params=new URLSearchParams(req.postData());
                assert.deepEqual([params.get('variationId'),params.get('quantity')],['110007','1']);
                return route.fulfill({status:201,json:{data:true,events:{AfterBasketChanged:end,AfterBasketItemAdd:{basketItems:[offer]}}}});
            }
            return route.abort();
        });
        await checkLayout(page,html);
        await page.goto('https://storefront.test/warenkorb/');
        await fixture(browser,views,'de',true,start,{reload:{page,errors},allowBasketPost:true,
            visibleFields:['basketValueGross','shippingCostsGross','totalSumGross']});
        await page.evaluate(cards=>{
            document.body.id='isVueView';
            document.querySelector('#page-body').insertAdjacentHTML('beforeend',cards);
            document.body.insertAdjacentHTML('beforeend','<button id="totop">Top</button><header id="page-header"><span data-eg-basket-quantity></span></header><div class="modal modal-cross"><div class="modal-dialog"><div class="modal-body"></div></div></div>');
            window.MagicZoom={start(){},stop(){}};
            ceresRequire('./node_modules/bootstrap/dist/js/bootstrap.js');
        },html);
        await page.addScriptTag({path:'resources/js/core.min.js'});
        await page.addScriptTag({path:'resources/js/main.min.js'});
        await page.evaluate(()=>O46Core.basketHeader.start());
        await page.waitForFunction(()=>document.querySelector('[data-eg-basket-quantity]').textContent==='1');
        await page.locator('.o46-live-grid-four [data-eg-item="10007"] .linkabso').click();
        const buy=page.locator('.modal-cross.show [data-eg-handler="addItemToBasket"]');
        await buy.waitFor();
        // The production modal binds the freshly inserted button on the next scheduled turn.
        await page.waitForFunction(()=>window.jQuery._data(document.querySelector('.modal-cross button'),'events')?.click?.length);
        await buy.click();
        await page.waitForFunction(()=>document.querySelectorAll('.basket-list-item').length===2 &&
            document.querySelector('#o46-free-ship')?.classList.contains('o46-free-ship--done'));
        assert.deepEqual(await page.locator('.item-total-price').allTextContents().then(v=>v.map(Number)),[48,17]);
        assert.deepEqual(await page.locator('.cmp-totals dd').allTextContents().then(v=>v.map(Number)),[65,0,65]);
        assert.match(await page.locator('.o46-save__amount').innerText(),/20,00/);
        assert.equal(await page.locator('[data-eg-basket-quantity]').innerText(),'2');
        assert.deepEqual(await page.evaluate(()=>trace.reads),[]);
        assert.deepEqual(calls,[['GET','/product-10007/'],['POST','/rest/io/basket/items/']]);
        assert.equal(page.url(),'https://storefront.test/warenkorb/');
        assert.deepEqual(errors,[]);
        console.log('PASS equal basket columns, aligned notice and centred Express buttons at nine widths, 1/2/3/4 offers and unmarked grid. PASS LiveShopping Quickview GET, one add POST, two rows, totals, shipping, savings and header without reload or readback.');
    } finally { await page.close(); }
};
module.exports.checkLayout = checkLayout;
