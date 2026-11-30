// Local Chromium regression. Pass a reference Ceres root and a Twig autoloader.
// O46_BASKET_SYNC_REFERENCE selects an earlier unminified Twig partial for a regression control.
// O46_BASKET_EXTRAS_REFERENCE / O46_BASKET_CASE=extras isolate the basket-extra DOM regression.
// Ceres runs its compiled Vue, Vuex, basket components, AJAX action and event handlers.
// Only the HTTP response bodies and their delivery order are controlled by the test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.O46_PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const ceres = path.resolve(process.argv[2] || path.join(root, '.cache/perf-audit426/ref-ceres'));
const twig = path.resolve(process.argv[3] || path.join(root, '.cache/contact-widget/autoload3.php'));
const php = process.env.O46_PHP || 'php';
const dist = path.join(ceres, 'resources/js/dist');
const base = fs.readFileSync(path.join(dist, 'ceres-base.js'), 'utf8');
// Keep webpack's original modules and loader. Select just the basket modules
// instead of mounting the whole store and starting unrelated shop components.
const bootstrap = 'return __webpack_require__(__webpack_require__.s = "./resources/js/src/base.js");';
assert.ok(base.includes(bootstrap), 'Unminified Ceres base bootstrap required');
const modules = base.replace(bootstrap, 'window.ceresRequire = __webpack_require__;');
const rowModule = './resources/js/src/app/components/basket/list/BasketListItem.vue';
const chunkDirectory = path.join(dist, 'chunks');
const chunks = fs.readdirSync(chunkDirectory).filter(name => /^ceres-\d+\.js$/.test(name))
    .map(name => fs.readFileSync(path.join(chunkDirectory, name), 'utf8')).join('\n');
assert.ok(chunks.includes('/***/ "' + rowModule + '":'), 'Compiled Ceres basket list item required');

function renderTemplates() {
    const code = String.raw`
        require $argv[1];
        $templates = ['Ceres::PageDesign.Macros.LayoutContainer' => '{% macro show(name) %}{% endmacro %}'];
        $templates['GuardiansBasic::Basket.Components.Coupon'] = file_get_contents($argv[2].'/resources/views/Basket/Components/Coupon.twig');
        if (getenv('O46_BASKET_SYNC_REFERENCE')) $templates['Basket/Partials/QuantitySync.twig'] = file_get_contents(getenv('O46_BASKET_SYNC_REFERENCE'));
        if (getenv('O46_BASKET_EXTRAS_REFERENCE')) $templates['PageDesign/Components/dusparst.twig'] = file_get_contents(getenv('O46_BASKET_EXTRAS_REFERENCE'));
        $templates['GuardiansBasic::PageDesign.Components.shipping-free-meter'] = file_get_contents($argv[2].'/resources/views/PageDesign/Components/shipping-free-meter.twig');
        $testTemplates = new Twig\Loader\ArrayLoader($templates);
        $twig = new Twig\Environment(new Twig\Loader\ChainLoader([
            $testTemplates,
            new Twig\Loader\FilesystemLoader($argv[2].'/resources/views')
        ]));
        function basketTestTranslation($key) {
            if (str_starts_with($key, 'Ceres::Template.')) return substr($key, strlen('Ceres::Template.'));
            $name = str_replace('GuardiansBasic::Template.', '', $key);
            return $GLOBALS['labels'][$name] ?? throw new Exception('Missing translation '.$key);
        }
        $twig->addFunction(new Twig\TwigFunction('trans', 'basketTestTranslation'));
        $page = file_get_contents($argv[2].'/resources/views/PageDesign/PageDesign.twig');
        if (!preg_match('/({% set isBasketCategory = .*?%}\s*{% set isBasketPage = .*?%})/s', $page, $guard)) {
            throw new Exception('Missing shared basket route condition');
        }
        function basketTestConfig($key) {
            if ($key !== 'IO.routing.category_basket') throw new Exception('Unexpected configuration key');
            return $GLOBALS['linked'];
        }
        $twig->addFunction(new Twig\TwigFunction('config', 'basketTestConfig'));
        $route = $twig->createTemplate($guard[1].'{{ isBasketPage ? 1 : 0 }}');
        foreach ([['tpl.basket',null,0,1], ['tpl.category.content',5482,'5482',1],
                  ['tpl.category.content',321,321,1], ['tpl.category.content',5482,321,0],
                  ['tpl.category.content',null,0,0], ['tpl.category.item',321,321,0],
                  ['tpl.checkout',5484,5482,0], ['tpl.category.content',321,5482,1,['category-basket']],
                  ['tpl.category.content',5482,5482,0,['page-category','category-checkout']]] as $case) {
            [$template,$id,$linked,$expected] = $case;
            $context = ['currentTemplate'=>$template,'category'=>['id'=>$id]];
            if (isset($case[4])) $context['bodyClasses'] = $case[4];
            if ((int)$route->render($context) !== $expected)
                throw new Exception('Wrong basket route: '.$template.' / '.$id.' / '.$linked);
        }
        if (!preg_match('/({% set themePageScript = .*?{% endif %})/s', $page, $bundle)) throw new Exception('Missing bundle selector');
        $selectBundle = $twig->createTemplate($bundle[1].'{{ themePageScript }}:{{ themeNeedsJquery ? 1 : 0 }}');
        foreach ([true,false] as $isCart) {
            $choice = trim($selectBundle->render(['currentRequestUri'=>'/content/', 'category'=>['id'=>5497],
                'mainjs'=>[5497],'vuejs'=>[5482],'vuePages'=>[],'nojs'=>[],'isBasketCategory'=>$isCart]));
            if (!preg_match('/^main\.min\.js\?v=\d+:'.($isCart ? '0' : '1').'$/', $choice))
                throw new Exception('Merchant-linked cart bundle priority: '.$choice);
        }
        $views = [];
        if (!preg_match('/({% if hasCheckoutWidgets and isVueView %}.*?)<\/div>/s', $page, $layout)) {
            throw new Exception('Missing coupon placement');
        }
        $testTemplates->setTemplate('coupon-page', $layout[1]);
        $testTemplates->setTemplate('coupon-content', '{% extends "coupon-page" %}{% block PageBody %}{{ body|raw }}{% endblock %}');
        foreach (['de', 'en', 'fr', 'it', 'es'] as $lang) {
            $GLOBALS['labels'] = [];
            foreach (file($argv[2].'/resources/lang/'.$lang.'/Template.properties') as $line) {
                if (preg_match('/^([^#=\s]+)\s*=\s*(.*)$/u', trim($line), $m)) $GLOBALS['labels'][$m[1]] = trim($m[2], '"');
            }
            $localization = new class($lang) { function __construct(public $lang) {} function getLanguage() { return $this->lang; } };
            $basket = new class { function getBasketItemsForTemplate() { return [['price'=>10,'quantity'=>1,'variation'=>['data'=>['prices'=>['rrp'=>['unitPrice'=>['value'=>20]]]]]]]; } };
            $context = ['services'=>['checkout'=>['getCurrencyData'=>['name'=>'EUR','symbol'=>'€']],
                'basket'=>$basket, 'localizationRepository'=>$localization],
                'currentTemplate'=>'tpl.basket'];
            $views[$lang] = [];
            $totals = '<div class="widget widget-basket-totals"><basket-totals></basket-totals></div>';
            $coupon = '<div class="widget widget-coupon widget-primary mt-3"><coupon></coupon></div>';
            foreach (['basket' => $coupon.$totals, 'checkout' => $totals.$coupon, 'unconfigured' => $totals, 'other' => $coupon] as $name => $body) {
                $views[$lang]['couponLayouts'][$name] = $twig->render('coupon-content',
                    ['body' => $body, 'hasCheckoutWidgets' => $name !== 'other', 'isVueView' => true]);
            }
            foreach (['meter'=>'PageDesign/Components/shipping-free-meter.twig',
                      'savings'=>'PageDesign/Components/dusparst.twig', 'totals'=>'Basket/Components/BasketTotals.twig',
                      'widgets'=>'Basket/Partials/CheckoutWidgets.twig', 'sync'=>'Basket/Partials/QuantitySync.twig'] as $name=>$view) {
                $views[$lang][$name] = $twig->render($view, $context);
            }
        }
        echo json_encode($views, JSON_THROW_ON_ERROR);`;
    const flags = process.env.O46_PHP_EXT ? ['-d', 'extension_dir=' + process.env.O46_PHP_EXT, '-d', 'extension=mbstring'] : [];
    return JSON.parse(execFileSync(php, [...flags, '-d', 'display_errors=stderr', '-r', code, twig, root], { encoding: 'utf8', maxBuffer: 3000000 }));
}

function snapshot(a, b, itemSumNet, unitPrices, rebate = 0) {
    const items = [a, b].map((quantity, i) => ({
        itemType: 10, id: i + 1, itemId: i + 11, variationId: i + 101, variation: { id: i + 101, data: {
            prices: { default: {currency:'EUR'} }, properties: [], unit: { unitOfMeasurement:'C62',content:1 },
            variation: { minimumOrderQuantity:1, intervalOrderQuantity:1, maximumOrderQuantity:100 }
        } },
        quantity, price: unitPrices[i], basketItemOrderParams: []
    }));
    return { basket: { sessionId: 'local', shippingCountryId:1, itemSumNet, itemSum: +(itemSumNet * 1.19).toFixed(2),
        shippingProfileId:19, couponDiscount:0, shippingAmount:itemSumNet * 1.19 >= 54 ? 0 : 6.99,
        currency: 'EUR', itemQuantity: a + b, basketRebate: rebate, itemWishListIds: [] }, basketItems: items, showNetPrices: false };
}

const initial = snapshot(1, 1, 18, [8, 12], 10);
const high = snapshot(40, 1, 199, [5.5, 12], 14.22);
const low = snapshot(1, 1, 17.75, [7.5, 12], 8.97);

async function fixture(browser, views, lang, initiallyLoaded, data = initial, options = {}) {
    const page = options.reload?.page || await browser.newPage();
    page.setDefaultTimeout(2500);
    const errors = options.reload?.errors || [];
    if (!options.reload) {
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => { errors.push('Unexpected network ' + route.request().url()); return route.abort(); });
    }
    const checkout = options.route === 'checkout';
    await page.setContent('<html lang="' + lang + '"><body '+(checkout ? '' : 'data-o46-basket-sync')+'><main id="page-body"><div id="vue-app"></div></main></body></html>');
    await page.addScriptTag({ content: modules });
    await page.addScriptTag({ content: chunks });
    await page.evaluate(({data,initiallyLoaded,testTranslations,allowBasketPost}) => {
        if (testTranslations) window.translations = {Ceres:{Template:testTranslations}};
        window.App = { templateType: document.body.hasAttribute('data-o46-basket-sync') ? 'basket' : 'checkout', language: document.documentElement.lang, config: { log: { data: [] } } };
        window.Vue = ceresRequire('./node_modules/vue/dist/vue.js');
        const Vuex = ceresRequire('./node_modules/vuex/dist/vuex.esm.js').default;
        Vue.use(Vuex);
        const load = name => ceresRequire('./resources/js/src/app/' + name + '.js');
        window.$ = window.jQuery = ceresRequire('./node_modules/jquery/dist/jquery.js');
        Vue.config.errorHandler = error => { setTimeout(() => { throw error; }); };
        Vue.prototype.$translate = key => key;
        Vue.filter('numberFormat', String);
        Vue.filter('currency', String);
        Vue.filter('itemImages', () => []);
        Vue.filter('itemImage', () => '');
        Vue.filter('itemURL', item => item.variation.itemId ? '/fixture/a-' + item.variation.itemId + '/' : '#');
        Vue.filter('itemName', () => 'Local item');
        Vue.component('quantity-input', ceresRequire('./resources/js/src/app/components/item/QuantityInput.vue').default);
        window.ceresStore = new Vuex.Store({ modules: { basket: load('store/modules/BasketModule').default,
            checkout: load('store/modules/CheckoutModule').default, wishList: load('store/modules/WishListModule').default } });
        load('services/ApiService').initListener();
        load('store/index').initClientListeners(ceresStore);
        ceresStore.commit('setBasket', data.basket);
        ceresStore.commit('setBasketItems', data.basketItems);
        ceresStore.commit('setShowNetPrices', false);
        if (initiallyLoaded) ceresStore.commit('setIsBasketInitiallyLoaded');
        window.trace = { writes: [], reads: [], mutations: [], published: [], saved: [], open: 0, peak: 0 };
        document.addEventListener('afterBasketItemQuantityUpdated', e => trace.saved.push([e.detail.id, e.detail.quantity]));
        const putReplies = [], getReplies = [];
        jQuery.ajaxTransport('+json', options => allowBasketPost && options.type === 'POST' ? undefined : ({
            send(_headers, complete) {
                if (options.type !== 'PUT') throw Error('Unexpected Ceres request ' + options.type + ' ' + options.url);
                const params = new URLSearchParams(options.data);
                trace.writes.push({ path: options.url, id: +params.get('id'), variationId: +params.get('variationId'), quantity: +params.get('quantity') });
                trace.peak = Math.max(trace.peak, ++trace.open);
                putReplies.push(complete);
            },
            abort() { throw Error('Quantity write was aborted'); }
        }));
        window.finishPut = (response, status = 200, omitEvents = false) => {
            const complete = putReplies.shift();
            if (!complete) throw Error('No pending PUT');
            trace.open--;
            const json = status === 200 ? {data: {}, events: omitEvents ? {} : {AfterBasketChanged: response}} :
                {data: { exceptionCode: 401, placeholder: {} }, error: {code: 401, message: 'Quantity rejected'}};
            complete(status, String(status), { text: JSON.stringify(json) });
        };
        window.fetch = (url, options = {}) => {
            trace.reads.push({url: String(url), cache: options.cache});
            return new Promise(resolve => getReplies.push(resolve));
        };
        window.finishGet = (data, status = 200) => {
            const resolve = getReplies.shift();
            if (!resolve) throw Error('No pending GET');
            resolve(new Response(JSON.stringify({ data }), {status, headers:{'Content-Type':'application/json'}}));
        };
        window.addEventListener('o46:basket-updated', event => {
            const data = event.detail.session?.data;
            if (data?.basket) trace.published.push(data.basket.itemSumNet);
        });
        ceresStore.subscribe((m, s) => trace.mutations.push({ type: m.type, net: s.basket.data.itemSumNet }));
    }, {data, initiallyLoaded, testTranslations:options.translations,allowBasketPost:options.allowBasketPost});
    const includes = name => !options.widget || options.widget === name;
    const meter = includes('meter') ? views[lang].meter : '';
    const savings = includes('savings') ? '<div class="o46-save" role="status" aria-live="polite"><span class="o46-save__badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7" cy="7" r="2.25"/><circle cx="17" cy="17" r="2.25"/><path d="M7 17L17 7"/></svg></span><span class="o46-save__label">Du sparst bei deinem Einkauf:</span><span class="o46-save__amount">'+views[lang].savings+'</span></div>' : '';
    const example = '<div id="widget-example">'+meter+savings+''+'</div>';
    for (const html of [example, views[lang].widgets, checkout ? '' : views[lang].sync]) {
        await page.evaluate(html => {
            const fragment = document.createElement('template');
            fragment.innerHTML = html;
            const scripts = Array.from(fragment.content.querySelectorAll('script'), s => { s.remove(); return s.textContent; });
            document.body.append(fragment.content);
            for (const content of scripts) {
                const script = document.createElement('script');
                script.textContent = content;
                document.body.appendChild(script);
            }
        }, html);
    }
    await page.evaluate(({ rowModule, totalsHtml, initial, visibleFields }) => {
        const BasketListItem = ceresRequire(rowModule).default;
        const template = new DOMParser().parseFromString(totalsHtml, 'text/html').querySelector('#vue-basket-totals');
        const BasketTotals = { ...ceresRequire('./resources/js/src/app/components/basket/BasketTotals.vue').default,
            ...Vue.compile(template.textContent, {delimiters:['${', '}']}) };
        window.vueApp = new Vue({store: ceresStore, render(h) { return h('section', {attrs:{id:'vue-app'}}, [
            ...this.$store.state.basket.items.map(item => h(BasketListItem, {key:item.id, props:{basketItem:item}})),
            h(BasketTotals, {props:{visibleFields}})
        ]); }}).$mount('#vue-app');
        window.rows = vueApp.$children;
        if (document.body.hasAttribute('data-o46-basket-sync')) window.dispatchEvent(new CustomEvent('o46:basket-updated', {detail:{items:initial.basketItems,session:{data:initial}}}));
    }, {rowModule, totalsHtml:views[lang].totals, initial:data, visibleFields:options.visibleFields || ['basketValueNet','rebate']});
    assert.deepEqual(errors, [], 'Basket scripts anchor and component startup');
    return {page, errors};
}

async function status(page) {
    return page.evaluate(() => {
        const msg = document.querySelector('[data-o46-basket-status]');
        return {text:msg.textContent, loading:msg.dataset.loading, error:msg.dataset.error, hidden:msg.hidden,
            busy: document.querySelector('.cmp-totals').getAttribute('aria-busy'),
            hiddenPrices: ['.cmp-totals dl','.item-total-price','#o46-free-ship'].every(
                selector => getComputedStyle(document.querySelector(selector)).visibility === 'hidden')};
    });
}

async function normal(page, lang) {
    await checkView(page, initial, lang);
    await intent(page, 0, 40);
    await writes(page, 1);
    let s = await status(page);
    assert.ok(s.hiddenPrices && !s.hidden && s.text === s.loading && s.loading && s.busy === 'true', 'Pending feedback and stale prices hidden');
    await page.evaluate(data => finishPut(data), high);
    await published(page, high.basket.itemSumNet);
    await checkView(page, high, lang);
    await intent(page, 0, 1);
    await writes(page, 2);
    await page.evaluate(data => finishPut(data), low);
    await published(page, low.basket.itemSumNet);
    await checkView(page, low, lang);
    const tr = await page.evaluate(() => trace);
    assert.deepEqual(tr.writes, [40, 1].map(quantity => ({path:'/rest/io/basket/items/1',id:1,variationId:101,quantity})));
    assert.equal(tr.peak, 1);
    assert.equal(tr.reads.length, 0);
    s = await status(page);
    assert.ok(s.hidden && !s.hiddenPrices && s.busy === 'false');
}

async function queued(page) {
    await intent(page, 0, 40);
    await writes(page, 1);
    await intent(page, 0, 3);
    await intent(page, 0, 1);
    await intent(page, 1, 5);
    await intent(page, 1, 3);
    assert.equal(await page.evaluate(() => trace.writes.length), 1);
    await page.evaluate(data => finishPut(data), high);
    await writes(page, 2);
    await page.evaluate(data => finishPut(data), low);
    await writes(page, 3);
    const final = snapshot(1, 3, 34.12, [7.5, 10.5], 12.51);
    await page.evaluate(data => finishPut(data), final);
    await published(page, final.basket.itemSumNet);
    await checkView(page, final, 'de');
    const tr = await page.evaluate(() => trace);
    assert.deepEqual(tr.writes.map(w => [w.id,w.quantity]), [[1,40],[1,1],[2,3]]);
    assert.equal(tr.peak, 1);
    assert.deepEqual(tr.published, [initial.basket.itemSumNet, final.basket.itemSumNet]);
    assert.equal(tr.reads.length, 0);
}

async function rapidEdits(page, viaDom) {
    await page.clock.install();
    await page.evaluate(viaDom => {
        if (viaDom) {
            // Native change handlers run before the 500 ms debounce. All three
            // fields/edits are still enabled at this point.
            const inputs = [...document.querySelectorAll('.basket-list-item input.qty-input')];
            for (const [index, quantity] of [[0,3],[1,2],[0,4]]) {
                if (inputs[index].disabled) throw Error('Unexpected input lock before debounce');
                inputs[index].value = String(quantity);
                inputs[index].dispatchEvent(new Event('change', {bubbles:true}));
            }
        } else {
            // Exact native overlay sequence. An optimistic prop update used to emit
            // A3 after 500 ms and replace the already queued A4 while PUT A3 was open.
            rows[0].updateQuantity(3);
            rows[1].updateQuantity(2);
            rows[0].updateQuantity(4);
        }
    }, viaDom);
    await page.clock.runFor(550);
    const expectedWrites = viaDom ? [[1,4],[2,2]] : [[1,3],[2,2],[1,4]];
    // For the pure DOM case, timers with the same expiry may run in either row order.
    const quantities = [1,1];
    for (let i = 0; i < expectedWrites.length; i++) {
        await page.clock.runFor(750);
        const wrote = await page.evaluate(() => trace.writes.map(w => [w.id,w.quantity]));
        assert.equal(wrote.length, i+1, 'PUT sequence after delayed prop feedback: ' + JSON.stringify(wrote));
        const [id,quantity] = wrote[i];
        if (!viaDom) assert.deepEqual(wrote[i], expectedWrites[i]);
        quantities[id - 1] = quantity;
        const confirmed = snapshot(quantities[0], quantities[1], quantities[0] * 7 + quantities[1] * 9, [8,12], 12.5);
        await page.evaluate(data => finishPut(data), confirmed);
    }
    await page.clock.runFor(750);
    const tr = await page.evaluate(() => trace);
    if (viaDom) assert.deepEqual(tr.writes.map(w => [w.id,w.quantity]).sort((a,b) => a[0]-b[0]), expectedWrites);
    else assert.deepEqual(tr.writes.map(w => [w.id,w.quantity]), expectedWrites);
    assert.equal(tr.peak, 1);
    assert.equal(tr.reads.length, 0);
    assert.deepEqual(quantities, [4,2]);
    assert.equal(tr.published.at(-1), 46);
    await checkView(page, snapshot(4,2,46,[8,12],12.5), 'de');
}

async function recover(page, mode) {
    await intent(page, 0, 40);
    await writes(page, 1);
    await page.evaluate(fail => finishPut(null, fail ? 409 : 200, true), mode === 'failedWrite' || mode === 'bothFailed');
    await reads(page, 1);
    const tr = await page.evaluate(() => trace);
    assert.deepEqual(tr.reads, [{url:'/rest/io/session?templateType=basket&template=Ceres%3A%3ABasket.Basket',cache:'no-store'}]);
    assert.ok((await status(page)).hiddenPrices);
    if (mode === 'newIntent') {
        await intent(page, 0, 1);
        assert.equal(await page.evaluate(() => trace.writes.length), 1, 'No second write before readback');
        await page.evaluate(data => finishGet(data), high);
        await writes(page, 2);
        await page.evaluate(data => finishPut(data), low);
        await published(page, low.basket.itemSumNet);
        await checkView(page, low, 'de');
        assert.deepEqual(await page.evaluate(() => trace.published), [initial.basket.itemSumNet, low.basket.itemSumNet]);
    } else if (mode === 'newSnapshot' || mode === 'newSnapshotReadError') {
        const newer = snapshot(40, 2, 206.40, [5.15, 10.5], 9.07);
        await page.evaluate(data => {
            ceresRequire('./resources/js/src/app/services/ApiService.js').triggerEvent('AfterBasketChanged', data);
        }, newer);
        await page.evaluate(([older,fail]) => finishGet(older, fail ? 503 : 200), [high, mode === 'newSnapshotReadError']);
        await published(page, newer.basket.itemSumNet);
        await checkView(page, newer, 'de');
        assert.equal(await page.evaluate(net => trace.mutations.some(m => m.type === 'setBasket' && m.net === net),high.basket.itemSumNet),
            false,'Stale GET must never commit, even transiently');
    } else if (mode === 'bothFailed') {
        await page.evaluate(() => finishGet({}, 503));
        await page.waitForFunction(() => document.documentElement.classList.contains('o46-basket-unconfirmed'));
        const s = await status(page);
        assert.ok(s.hiddenPrices && !s.hidden && s.text === s.error && s.error && s.busy === 'false');
        assert.deepEqual(await page.evaluate(() => trace.published), [initial.basket.itemSumNet]);
        assert.equal(await page.locator('input.qty-input').first().inputValue(), '1');
        // A new, confirmed edit after this double failure must recover the UI.
        await intent(page, 0, 40);
        await writes(page, 2);
        await page.evaluate(data => finishPut(data), high);
        await published(page, high.basket.itemSumNet);
        await checkView(page, high, 'de');
        assert.ok((await status(page)).hidden);
    } else {
        const expected = mode === 'failedWrite' ? low : high;
        await page.evaluate(data => finishGet(data), expected);
        await published(page, expected.basket.itemSumNet);
        await checkView(page, expected, 'de');
        const s = await status(page);
        assert.ok(!s.hiddenPrices && (mode === 'failedWrite' ? !s.hidden && s.text === s.error && s.error : s.hidden));
    }
    assert.equal(await page.evaluate(() => trace.peak), 1);
    assert.equal(await page.evaluate(() => trace.reads.length), 1, 'At most one recovery request');
}

async function invalidation(page, mode) {
    const signal = () => page.evaluate(() => window.dispatchEvent(new Event('o46:basket-invalidated')));
    if (mode === 'afterWrite') {
        await intent(page, 0, 40);
        await writes(page, 1);
    }
    await signal();
    if (mode === 'beforeInit') {
        assert.equal(await page.evaluate(() => trace.reads.length), 0);
        await page.evaluate(() => ceresStore.commit('setIsBasketInitiallyLoaded'));
    }
    if (mode === 'afterWrite') {
        assert.equal(await page.evaluate(() => trace.reads.length), 0);
        await page.evaluate(data => finishPut(data), high);
    }
    await reads(page, 1);
    const latest = snapshot(40, 2, 205.75, [5.25, 10.5], 10.93);
    if (mode === 'coalesced') {
        await signal();
        await signal();
        assert.equal(await page.evaluate(() => trace.reads.length), 1);
        await page.evaluate(data => finishGet(data), high);
        await reads(page, 2);
        assert.equal(await page.evaluate(net => trace.mutations.some(m => m.type === 'setBasket' && m.net === net), high.basket.itemSumNet), false);
    }
    if (mode === 'oldReadError') {
        await page.evaluate(data => {
            ceresRequire('./resources/js/src/app/services/ApiService.js').triggerEvent('AfterBasketChanged', data);
            finishGet(null, 503);
        }, latest);
    } else {
        await page.evaluate(data => finishGet(data), latest);
    }
    await published(page, latest.basket.itemSumNet);
    await checkView(page, latest, 'de');
    const tr = await page.evaluate(() => trace);
    assert.deepEqual(tr.published, [initial.basket.itemSumNet, latest.basket.itemSumNet]);
    assert.equal(tr.reads.length, mode === 'coalesced' ? 2 : 1);
    assert.equal(tr.writes.length, mode === 'afterWrite' ? 1 : 0);
    assert.deepEqual(tr.saved, mode === 'afterWrite' ? [[1,40]] : []);
    const s = await status(page);
    assert.ok(s.hidden && !s.hiddenPrices && s.busy === 'false');
}

async function main() {
    const pageDesign = fs.readFileSync(path.join(root, 'resources/views/PageDesign/PageDesign.twig'), 'utf8');
    assert.match(pageDesign, /if isBasketPage %} data-o46-basket-sync/);
    assert.match(pageDesign, /if isBasketPage %}\s*{% include "GuardiansBasic::Basket.Partials.QuantitySync" %}[\s\S]*?window\.createApp\(/);
    const views = renderTemplates();
    const browser = await chromium.launch({ executablePath: process.env.O46_BROWSER_EXECUTABLE });
    try {
        const cases = [['de','coupon'],['de','widgets'],['de','extras'],['de','live-shopping'],['de','rapid-components'],['de','rapid-inputs'], ...Object.keys(views).map(lang => [lang, 'normal']),
            ...['queued','missingEvent','failedWrite','bothFailed','newIntent','newSnapshot','newSnapshotReadError',
                'tab:beforeInit','tab:coalesced','tab:afterWrite','tab:oldReadError'].map(mode => ['de',mode])];
        const selected = process.env.O46_BASKET_CASE ? cases.filter(([,mode]) => mode === process.env.O46_BASKET_CASE) : cases;
        assert.ok(selected.length, 'Requested basket case exists');
        for (const [lang, mode] of selected) {
            if (mode === 'live-shopping') {
                await require('./basket_live_shopping.cjs')({browser,views,fixture,snapshot,php,twig});
                continue;
            }
            if (mode === 'coupon') {
                await require('./coupon_disclosure.cjs')({browser, views, fixture, snapshot, pageDesign, ceres, intent});
                continue;
            }
            if (mode === 'widgets') { await require('./checkout_widget_cases.cjs')(browser,views,fixture,snapshot,false); continue; }
            if (mode === 'extras') { await extras(browser, views); console.log('PASS', lang, mode); continue; }
            const {page,errors} = await fixture(browser,views,lang,mode !== 'tab:beforeInit');
            try {
                if (mode === 'normal') await normal(page, lang);
                else if (mode === 'queued') await queued(page);
                else if (mode.startsWith('rapid-')) await rapidEdits(page, mode === 'rapid-inputs');
                else if (mode.startsWith('tab:')) await invalidation(page, mode.slice(4));
                else await recover(page, mode);
                assert.deepEqual(errors, []);
                console.log('PASS', lang, mode);
            } finally { await page.close(); }
        }
        console.log(selected.length + ' local basket browser scenarios passed.');
    } finally { await browser.close(); }
}

async function extras(browser, views) {
    const data = snapshot(1, 1, 200, [10, 10]);
    data.basket.itemQuantity = 20;
    data.basketItems = Array.from({length:20}, (_,i) => {
        const item = structuredClone(data.basketItems[0]);
        Object.assign(item, {id:i+1, itemId:i < 19 ? 11 : 12, variationId:i+101});
        item.variation.id = item.variationId;
        Object.assign(item.variation.data.variation, {itemId:item.itemId, weightG:1000});
        item.variation.data.prices.rrp = {unitPrice:{value:20}, currency:'EUR', isNet:false};
        return item;
    });
    const {page,errors} = await fixture(browser, views, 'de', true, data);
    async function settle() {
        await page.evaluate(async () => {
            await Vue.nextTick();
            await new Promise(requestAnimationFrame);
            await new Promise(resolve => requestIdleCallback(resolve, {timeout:1000}));
        });
    }
    async function publish(items) {
        await page.evaluate(items => window.dispatchEvent(new CustomEvent('o46:basket-updated', {detail:{items,session:{data:{basket:ceresStore.state.basket.data}}}})), items);
        await settle();
    }
    try {
        await page.waitForFunction(() => document.querySelectorAll('.o46-rrp-line').length === 20);
        await settle();
        await page.evaluate(() => {
            window.extraNodes = [...document.querySelectorAll('.o46-rrp-line')];
            window.extraMutations = {added:0, removed:0};
            new MutationObserver(records => {
                for (const record of records) for (const [field,key] of [['addedNodes','added'],['removedNodes','removed']]) {
                    for (const node of record[field]) if (node.nodeType === 1 && node.matches('.o46-rrp-line')) extraMutations[key]++;
                }
            }).observe(document.querySelector('#vue-app'), {childList:true, subtree:true});
        });
        await publish(data.basketItems);
        assert.deepEqual(await page.evaluate(() => extraMutations), {added:0,removed:0}, 'Identical basket must preserve all 20 RRP elements');
        assert.ok(await page.evaluate(() => extraNodes.every(node => node.isConnected)), 'Existing extra nodes retained');

        const changed = structuredClone(data);
        changed.basketItems[0].quantity = 2;
        Object.assign(changed.basket, {itemQuantity:21,itemSumNet:210,itemSum:249.9});
        await intent(page, 0, 2);
        await writes(page, 1);
        await page.evaluate(value => finishPut(value), changed);
        await published(page, changed.basket.itemSumNet);
        await settle();
        const result = await page.evaluate(() => ({mutations:extraMutations, retained:extraNodes.every(node => node.isConnected),
            rrp:[...document.querySelectorAll('.o46-rrp-line')].map(node => node.textContent), reads:trace.reads.length,
            prices:[...document.querySelectorAll('.item-total-price')].map(node => Number(node.textContent))}));
        assert.deepEqual(result.mutations, {added:0,removed:0}, 'One quantity update must not recreate 20 RRP elements');
        assert.ok(result.retained);
        const eur = value => new Intl.NumberFormat('de', {style:'currency',currency:'EUR'}).format(value);
        assert.deepEqual(result.rrp, [eur(40), ...Array(19).fill(eur(20))]);
        assert.deepEqual(result.prices, [20,...Array(19).fill(10)], 'Ceres-confirmed prices unchanged');
        assert.equal(result.reads, 0);

        await page.evaluate(() => {
            const row = document.querySelector('.basket-list-item');
            row.append(row.querySelector('.o46-rrp-line').cloneNode(true));
            row.append(row.querySelector('.o46-rrp-line'));
        });
        await publish(changed.basketItems);
        assert.deepEqual(await page.evaluate(() => {
            const row = document.querySelector('.basket-list-item');
            return {rrp:row.querySelectorAll('.o46-rrp-line').length,
                anchor:row.querySelector('.o46-rrp-line').previousElementSibling.matches('.item-total-price')};
        }), {rrp:1,anchor:true}, 'Duplicate and displaced extras reconciled');

        await page.evaluate(() => {
            const row = document.querySelector('.basket-list-item');
            const anchor = row.querySelector('.item-total-price');
            window.extraBeforeAnchorReplacement = row.querySelector('.o46-rrp-line');
            anchor.replaceWith(anchor.cloneNode(true));
        });
        await publish(changed.basketItems);
        assert.ok(await page.evaluate(() => extraBeforeAnchorReplacement.isConnected &&
            extraBeforeAnchorReplacement.previousElementSibling.matches('.item-total-price')), 'Replaced price anchor retains its extra node');

        const missing = structuredClone(changed.basketItems);
        delete missing[0].variation.data.prices.rrp;
        await publish(missing);
        assert.equal(await page.locator('.basket-list-item').first().locator('.o46-rrp-line').count(), 0, 'Missing RRP removes stale extras');
        await publish([]);
        assert.equal(await page.locator('.o46-rrp-line').count(), 0, 'Unmatched rows retain no stale extras');
        assert.deepEqual(errors, []);
    } finally { await page.close(); }
}

async function intent(page, row, quantity) {
    const input = page.locator('input.qty-input').nth(row);
    if (await input.isEnabled()) {
        await page.evaluate(row => {
            const field = rows[row].$children.find(child => child.$options.name === 'quantity-input');
            window.inputDelivered = false;
            field.$once('quantity-change', () => { window.inputDelivered = true; });
        }, row);
        await input.fill(String(quantity));
        await input.press('Tab');
        await page.waitForFunction(() => window.inputDelivered);
    } else {
        // Ceres locks inputs during its PUT. Reproduce a debounced quantity-change
        // dispatched after a second row started a PUT, via Ceres' original listener.
        await page.evaluate(([row,qty]) => rows[row].$children.find(child => child.$options.name === 'quantity-input')
            .$emit('quantity-change', qty), [row,quantity]);
    }
}

async function writes(page, count) {
    await page.waitForFunction(count => trace.writes.length >= count, count);
}

async function reads(page, count) {
    await page.waitForFunction(count => trace.reads.length >= count, count);
}

async function published(page, expected) {
    await page.waitForFunction(expected => trace.published.includes(expected), expected);
}

async function checkView(page, data, lang) {
    const view = await page.evaluate(() => {
        const meter = document.querySelector('#o46-free-ship');
        const amounts = [...document.querySelectorAll('.cmp-totals dt')].map(label =>
            [label.textContent.trim(), +label.nextElementSibling.textContent.trim()]);
        return { quant: Array.from(document.querySelectorAll('input.qty-input'), x => +x.value),
            line: Array.from(document.querySelectorAll('.item-total-price'), x => +x.textContent),
            amounts: Object.fromEntries(amounts), net: ceresStore.state.basket.data.itemSumNet,
            gross: ceresStore.state.basket.data.itemSum, rebate: ceresStore.state.basket.data.basketRebate,
            limit: +meter.dataset.limit, done: meter.classList.contains('o46-free-ship--done'), hidden: meter.classList.contains('is-hidden'),
            pct: +meter.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), text: meter.querySelector('.o46-remaining').textContent };
    });
    assert.deepEqual(view.quant, data.basketItems.map(item => item.quantity));
    assert.deepEqual(view.line, data.basketItems.map(item => item.price * item.quantity));
    assert.equal(view.amounts['basketSubTotal (basketNet)'], data.basket.itemSumNet);
    assert.equal(view.amounts['basketSubTotal (basketGross)'], data.basket.itemSum);
    const baseValue = data.basket.itemSum * 100 / (100 - data.basket.basketRebate);
    assert.ok(Math.abs(view.amounts.basketRebate - (baseValue - data.basket.itemSum)) < 0.005, 'Rendered rebate');
    assert.equal(view.net, data.basket.itemSumNet);
    assert.equal(view.gross, data.basket.itemSum);
    assert.equal(view.rebate, data.basket.basketRebate);
    const itemSum = data.basket.itemSum;
    assert.equal(view.limit, 54);
    assert.equal(view.hidden, false);
    assert.equal(view.done, itemSum >= 54);
    assert.equal(view.pct, Math.min(100, Math.round(100 * itemSum / 54)));
    assert.ok(view.text.trim(), 'Localized 54 EUR message');
    if (!view.done) assert.ok(view.text.includes(new Intl.NumberFormat(lang, {style:'currency',currency:'EUR'}).format(54 - itemSum)), view.text);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
