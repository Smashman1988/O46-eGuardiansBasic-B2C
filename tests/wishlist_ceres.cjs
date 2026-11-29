// node tests/wishlist_ceres.cjs <reference Ceres directory> <rendered PDP HTML>
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.O46_PLAYWRIGHT_MODULE || 'playwright');
const dist = path.join(process.argv[2], 'resources/js/dist');
const base = fs.readFileSync(path.join(dist,'ceres-base.js'),'utf8');
const startup = 'return __webpack_require__(__webpack_require__.s = "./resources/js/src/base.js");';
assert.ok(base.includes(startup));
const chunks = fs.readdirSync(path.join(dist,'chunks')).filter(name => /^ceres-\d+\.js$/.test(name))
    .map(name => fs.readFileSync(path.join(dist,'chunks',name),'utf8')).join('\n');
const template = fs.readFileSync('resources/views/WishList/Components/WishList.twig','utf8').split('{% verbatim %}')[1].split('{% endverbatim %}')[0];
const renderedPage = fs.readFileSync(process.argv[3],'utf8');
const controls = renderedPage.match(/<template id="eg-wish-control">[\s\S]*?<div id="eg-wish-picker"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/)[0];
const toastTemplate = renderedPage.match(/<template id="o46-basket-toast">[\s\S]*?<\/template>/)[0];
function row(id) {
    return {id,data:{variation:{id,intervalOrderQuantity:1,minimumOrderQuantity:1,maximumOrderQuantity:5,availability:{id:1,names:{name:'Available'}}},item:{id:45},properties:[],attributes:[],unit:{unitOfMeasurement:'C62',content:1},
        texts:{name1:'Fixture'},prices:{default:{currency:'EUR',isNet:false,unitPrice:{value:5}}},images:{},filter:{isSalable:true}}};
}
(async () => {
    const browser = await chromium.launch({executablePath:process.env.O46_BROWSER_EXECUTABLE});
    try {
        await checkMount(false);
        await checkMount(true);
        await checkMount(false, true);
        await checkMount(true, true);
        console.log('Ceres wishlist: confirmed purchases show the shared basket toast, pending and rejected purchases show none. Minimum quantities, both mount orders and existing wishlist checks passed.');
    } finally { await browser.close(); }

    async function checkMount(coreFirst, afterLogout = false) {
        const page = await browser.newPage({viewport:{width:coreFirst ? 390 : 1440,height:860}}), errors = [], writes = [];
        const listPaths = [], basketWrites = [];
        let releaseRejectedAdd;
        const rejectedAdd = new Promise(resolve=>{ releaseRejectedAdd = resolve; });
        page.setDefaultTimeout(6000);
        page.on('pageerror', e => errors.push(e.message));
        const ids = new Set(afterLogout ? [] : [101,102,103,106,999]);
        const recovery = [];
        const backupKey = 'o46-guest-wish-b2c-17-0';
        let accept = false, reads = 0, pruneOnRead = false, delayDelete;
        const basket = () => ({itemQuantity:0,itemSum:0,currency:'EUR',shippingCountryId:1,sessionId:'customer-session-fixture',customerId:afterLogout ? 0 : 17,
            itemWishListIds:[...ids],wishListOwner:{guest:afterLogout,shop:0,plenty:17,scope:afterLogout ? 'guest-scope' : 'customer-scope',
                ...(afterLogout ? {imported:[...ids],customerIds:[...ids]} : {})}});
        await page.route('**/*', async route => {
            const u = new URL(route.request().url());
            if (u.pathname.endsWith('/wishlist/guest')) {
                const data = route.request().postDataJSON();
                recovery.push(data.ids);
                assert.ok(afterLogout);
                assert.deepEqual(data.customerIds, [202,203]);
                assert.deepEqual(data.imported, data.customerIds);
                data.ids.forEach(id=>ids.add(id));
                return route.fulfill({json:{data:{available:[...ids]}}});
            }
            if (u.pathname === '/') return route.fulfill({contentType:'text/html',body:
                '<body id="isVueView" data-eg-wish-api="/rest/guardiansbasic/wishlist" data-eg-wish-shop="0"><header id="page-header" data-eg-basket-currency="EUR"><div class="basket-prev-small2"><div class="basket-prev-small-data"></div></div></header><main id="page-body" data-o46-wishlist><div id="app"><wish-list></wish-list></div></main>'+controls+toastTemplate+'</body>'});
            if (['/rest/io/itemWishList','/rest/guardiansbasic/wishlist/items'].includes(u.pathname)) {
                listPaths.push(u.pathname);
                reads++;
                const pruned = pruneOnRead && ids.delete(105);
                const documents = [...ids].filter(id=>id!==999).map(row);
                for (const item of documents) {
                    item.data.filter.isSalable = item.id !== 103;
                    item.data.stock = {net: item.id === 106 ? 0 : 2};
                    item.data.prices.rrp = {currency:'EUR',isNet:false,unitPrice:{value:20}};
                    if (item.id === 102) {
                        item.data.variation.minimumOrderQuantity = 2;
                        item.data.hasRequiredOrderProperty = false;
                        item.data.prices.default = {currency:'CHF',isNet:false,unitPrice:{value:5,formatted:'CHF 5.00'}};
                    }
                    if (item.id === 101) {
                        item.data.stock.net = 1;
                        item.data.variation.maximumOrderQuantity = 1;
                        item.data.prices.specialOffer = {...item.data.prices.default,unitPrice:{value:4}};
                    }
                }
                return route.fulfill({json:{data:{documents,inactiveVariationIds:ids.has(999)?[999]:[],wishListPruned:pruned}}});
            }
            if (u.pathname === '/rest/io/basket/items' && route.request().method()==='POST') {
                const fields = new URLSearchParams(route.request().postData());
                const variationId = Number(fields.get('variationId')), quantity = Number(fields.get('quantity'));
                basketWrites.push([variationId, quantity]);
                if (basketWrites.length === 1) {
                    await rejectedAdd;
                    return route.fulfill({status:400,json:{data:{exceptionCode:2,placeholder:{}}}});
                }
                return route.fulfill({status:201,json:{data:true}});
            }
            if (route.request().method()==='DELETE') {
                const id = Number(u.pathname.split('/').pop()); writes.push(id);
                if (delayDelete) await delayDelete;
                if (accept) ids.delete(id);
                return route.fulfill({status:accept?200:503,json:{data:accept,error:!accept}});
            }
            if (u.pathname==='/rest/guardiansbasic/wishlist/basket/') return route.fulfill({json:{data:basket()}});
            return route.fulfill({status:204});
        });
        await page.goto('https://fixture.test/');
        await page.addStyleTag({path:'resources/css/main.min.css'});
        if (afterLogout) await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
            scope:'a'.repeat(64), ids:[], imported:[], customerIds:[202,203], restoreAfterLogin:true
        })),backupKey);
        await page.addScriptTag({content:base.replace(startup,'window.ceresRequire = __webpack_require__;')});
        await page.addScriptTag({content:chunks});
        await page.evaluate(()=>{
            window.App={language:'de',templateType:'wish-list',config:{log:{data:[]},item:{requireOrderProperties:false}}};
            window.$=window.jQuery=ceresRequire('./node_modules/jquery/dist/jquery.js');
            ceresRequire('./node_modules/bootstrap/dist/js/bootstrap.js');
        });
        if (coreFirst) await page.addScriptTag({path:'resources/js/core.min.js'});
        await page.evaluate(({template,basket})=>{
            const Vue=ceresRequire('./node_modules/vue/dist/vue.js');
            const Vuex=ceresRequire('./node_modules/vuex/dist/vuex.esm.js').default;
            Vue.use(Vuex);
            Vue.config.errorHandler = error => { setTimeout(()=>{throw error;}); };
            Vue.prototype.$translate=(key,params)=>params?.price ? 'UVP '+params.price : key;
            Vue.prototype.$ceres={urls:{home:'/'},config:{global:{shippingCostsCategoryId:0}}};
            for(const [name,fn] of Object.entries({itemImages:()=>[],itemImage:()=>'',itemURL:()=>'/item/',itemName:()=>'Fixture',
                currency:String,numberFormat:String,hasItemDefaultPrice:()=>true})) Vue.filter(name,fn);
            Vue.component('loading-animation',{render:h=>h('span')});
            for (const [tag,file] of [['quantity-input','item/QuantityInput'],['add-to-basket','basket/AddToBasket'],['icon','pageDesign/Icon']]) {
                Vue.component(tag,ceresRequire('./resources/js/src/app/components/'+file+'.vue').default);
            }
            const mod=name=>ceresRequire('./resources/js/src/app/store/modules/'+name+'Module.js').default;
            window.ceresStore=new Vuex.Store({modules:{basket:mod('Basket'),wishList:mod('WishList'),items:{state:{}}},
                actions:{loadComponent(){}}, mutations:{setIsAddToBasketLoading(state,id){state.items.isAddToBasketLoading=id;}}});
            ceresStore.commit('setBasket',basket);
            ceresStore.commit('setIsBasketInitiallyLoaded');
            const WishList={...ceresRequire('./resources/js/src/app/components/wishList/WishList.vue').default,...Vue.compile(template)};
            new Vue({store:ceresStore,render:h=>h(WishList)}).$mount('#app');
        },{template,basket:basket()});
        if (!coreFirst) await page.addScriptTag({path:'resources/js/core.min.js'});
        await page.addScriptTag({path:'resources/js/main.min.js'});
        await page.evaluate(()=>O46Core.basketHeader.start());
        const control=id=>page.locator('[data-wish-entry="'+id+'"] .eg-wish-heart');
        if (afterLogout) {
            await control(202).waitFor();
            await control(203).waitFor();
            assert.equal(await control(202).getAttribute('aria-pressed'),'true');
            accept=true;
            await control(202).click();
            await control(202).waitFor({state:'detached'});
            await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.customerIds?.join(',')==='203',backupKey);
            assert.deepEqual([...ids],[203]);
            assert.deepEqual(await page.evaluate(()=>ceresStore.state.wishList.wishListIds),[203]);
            assert.deepEqual(writes,[202]);
            assert.deepEqual(recovery,[[202,203]]);
            assert.deepEqual(errors,[]);
            await page.close();
            return;
        }
        await control(101).waitFor();
        assert.equal(await control(103).count(),0);
        assert.equal(await control(106).count(),0);
        assert.equal(await control(999).count(),0);
        assert.equal(await control(101).getAttribute('aria-pressed'),'true');
        const first = page.locator('[data-wish-entry="101"]');
        assert.equal(await first.locator('.o46-wish-price').innerText(),'4*');
        assert.equal(await first.locator('del').innerText(),'UVP 20');
        assert.equal(await first.locator('.o46-wish-discount').innerText(),'−80%');
        assert.equal(await page.locator('[data-wish-entry="102"] .o46-wish-price').innerText(),'CHF 5.00*');
        assert.equal(await page.locator('[data-wish-entry="102"] del').count(),0);
        for (const rrp of [null, {currency:'EUR',isNet:true,unitPrice:{value:20}},
            {currency:'EUR',isNet:false,unitPrice:{value:4}}, {currency:'EUR',isNet:false,unitPrice:{value:null}}]) {
            await page.evaluate(rrp => { ceresStore.state.wishList.wishListItems[0].data.prices.rrp = rrp; }, rrp);
            assert.equal(await first.locator('del, .o46-wish-discount').count(),0);
        }
        assert.equal(await page.locator('.o46-wish-actions input, .o46-wish-actions .qty-btn').count(),0);
        const listUrl = page.url();
        const buy = id => page.locator('[data-wish-entry="'+id+'"] .o46-wish-buy button');
        const toast = page.locator('.basket-prev-small-data #wkb-toast.show');
        const basketPost = request => request.method()==='POST' && new URL(request.url()).pathname==='/rest/io/basket/items';
        await Promise.all([page.waitForRequest(basketPost), buy(101).click()]);
        assert.equal(await toast.count(),0);
        releaseRejectedAdd();
        await page.waitForFunction(()=>!ceresStore.state.items.isAddToBasketLoading);
        assert.equal(await toast.count(),0);
        async function checkDirectPurchase(id) {
            assert.equal(await buy(id).innerText(),'Ceres::Template.singleItemAddToBasket');
            const previous = await toast.elementHandles();
            await Promise.all([
                page.waitForResponse(response=>basketPost(response.request())),
                buy(id).click()
            ]);
            await page.waitForFunction(()=>!ceresStore.state.items.isAddToBasketLoading);
            assert.equal(await toast.count(),1,'Confirmed wishlist add should show one basket toast');
            assert.equal(await toast.isVisible(),true);
            assert.equal(await toast.evaluate(el=>el.isEqualNode(document.querySelector('#o46-basket-toast').content.firstElementChild)),true);
            if (previous.length) assert.equal(await previous[0].evaluate(el=>el.isConnected),false);
            assert.equal(page.url(),listUrl);
        }
        await checkDirectPurchase(101);
        await checkDirectPurchase(102);
        await page.evaluate(()=>{
            const variation = ceresStore.state.wishList.wishListItems.find(row=>row.id===102).data.variation;
            variation.minimumOrderQuantity = 0;
            variation.intervalOrderQuantity = 0.5;
        });
        await checkDirectPurchase(102);
        assert.deepEqual(basketWrites,[[101,1],[101,1],[102,2],[102,0.5]]);
        await page.evaluate(()=>{ ceresStore.state.wishList.wishListItems.find(row=>row.id===102).data.hasRequiredOrderProperty = true; });
        assert.equal(await buy(102).isDisabled(),true);
        await control(101).click();
        await page.waitForFunction(()=>document.querySelector('[data-wish-entry="101"] [role=status]').textContent.length>0);
        assert.deepEqual(await page.evaluate(()=>ceresStore.state.wishList.wishListItems.map(i=>i.id)),[101,102,103,106]);
        accept=true;
        await control(101).press('Space'); await control(101).waitFor({state:'detached'});
        assert.deepEqual(writes,[101,101]);
        assert.equal(reads,1);
        ids.delete(999); ids.delete(103); ids.delete(106); ids.add(104);
        await page.evaluate(()=>O46Core.basketHeader.refresh());
        await control(104).waitFor();
        assert.equal(reads,2);
        assert.deepEqual(await page.evaluate(()=>ceresStore.state.wishList.wishListIds),[102,104]);
        // A peer only signals the write. The recipient reads its own current IO session.
        ids.delete(102);
        await page.evaluate(() => {
            const key='o46-wish-change-b2c-0';
            const message={kind:'wish',nonce:'peer-wish-delete'};
            dispatchEvent(new StorageEvent('storage',{key,newValue:JSON.stringify(message)}));
        });
        await control(102).waitFor({state:'detached'});
        assert.equal(await page.evaluate(()=>window.egSessionData.basket.currency),'EUR');
        assert.equal(await control(104).getAttribute('aria-pressed'),'true');
        assert.equal(reads,2);
        pruneOnRead = true;
        ids.add(105);
        await page.evaluate(()=>O46Core.basketHeader.refresh());
        await page.waitForFunction(()=>ceresStore.state.wishList.wishListIds.join(',')==='104');
        assert.deepEqual([...ids],[104]);
        assert.equal(await control(105).count(),0);
        assert.equal(reads,3);
        await Promise.all([
            page.waitForResponse(response=>new URL(response.url()).pathname==='/rest/guardiansbasic/wishlist/items'),
            page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
        ]);
        assert.equal(reads,4);
        assert.deepEqual(errors,[]);
        assert.equal(listPaths[0],coreFirst ? '/rest/guardiansbasic/wishlist/items' : '/rest/io/itemWishList');
        assert.ok(listPaths.slice(1).every(path=>path==='/rest/guardiansbasic/wishlist/items'));
        // Switching back to this tab verifies the owner while the last DELETE is still in flight.
        let finishDelete;
        delayDelete = new Promise(resolve => { finishDelete = resolve; });
        await control(104).click();
        await page.waitForFunction(() => document.querySelector('[data-wish-entry="104"] button.eg-wish-heart')?.getAttribute('aria-busy') === 'true');
        await page.evaluate(() => O46Core.basketHeader.invalidate(false, false));
        finishDelete();
        await control(104).waitFor({state:'detached'});
        assert.deepEqual([...ids], []);
        assert.deepEqual(await page.evaluate(()=>ceresStore.state.wishList.wishListItems), []);
        await page.close();
    }
})().catch(error=>{console.error(error);process.exitCode=1;});
