// Replay the B2C price response contract through the category filter UI.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright-core');

const category = 'https://fixture.test/alle-artikel/';
const markup = `<section data-eg-compact-facets data-eg-catid="60"><div class="rowFilter"></div>
    <script type="application/json" data-eg-facet-data>{"selected":[],"values":{},"texts":{"result":"{count} Produkte","error":"Fehler"}}</script>
    <input class="facet-input-price-min"><input class="facet-input-price-max">
    <button class="pricefilter">Anwenden</button><button data-eg-btnfilter></button>
    <button data-eg-facet-retry hidden>Erneut versuchen</button><p class="facet-status"></p>
    </section>`;
const oneSize = count => ({id: 1, name: 'Größe', values: [{id: 3118, name: 'OneSize', count}]});
const price = bounds => ({id: 8, type: 'price', name: 'Preis', values: [{id: 'price', ...bounds}]});
const scenarios = [
    {bounds: {priceMin: 3, priceMax: 20}, total: 2149, count: 859},
    {bounds: {priceMin: 3}, total: 2362, count: 917},
    {bounds: {priceMax: 20}, total: 2961, count: 1383},
    {bounds: {priceMin: 3, priceMax: 20}, total: 859, count: 859, selected: true},
    {bounds: {priceMin: 3}, invalid: price({priceMin: -1})},
    {bounds: {priceMax: 20}, invalid: {id: 1, name: 'Größe', values: [{id: 'price', name: 'OneSize', count: 1}]}},
    {bounds: {priceMax: 20}, invalid: {id: 8, type: 'price', name: 'Preis', values: [{id: 'price'}]}}
];

async function check(browser, asset, scenario) {
    const page = await browser.newPage();
    try {
        const requests = [];
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            assert.equal(url.origin, new URL(category).origin);
            if (url.pathname === '/alle-artikel/') return route.fulfill({contentType: 'text/html',
                body: url.searchParams.has('facets') ? markup.replace('"selected":[]', '"selected":[3118]') : markup});
            assert.equal(url.pathname, '/rest/io/facet/');
            requests.push(url.searchParams);
            const data = {itemList: {total: scenario.total ?? 1},
                facets: [oneSize(scenario.count ?? 1), scenario.invalid ?? price(scenario.bounds)]};
            return route.fulfill({json: {data}});
        });
        const start = scenario.selected ? category + '?facets=3118' : category;
        await page.goto(start);
        await page.addScriptTag({path: path.resolve('resources/js', asset)});
        for (const [key, value] of Object.entries(scenario.bounds)) {
            const selector = key === 'priceMin' ? '.facet-input-price-min' : '.facet-input-price-max';
            await page.locator(selector).fill(String(value));
        }
        // Wait beyond the client's 300 ms debounce to detect a search triggered by typing.
        await page.waitForTimeout(400);
        assert.equal(requests.length, 0);
        await page.getByText('Anwenden', {exact: true}).click();
        if (scenario.invalid) {
            await page.locator('[data-eg-facet-retry]').waitFor({state: 'visible'});
            assert.equal(await page.locator('[data-eg-btnfilter]').isDisabled(), true);
            assert.equal(page.url(), start);
        } else {
            const target = new URL(category);
            if (scenario.selected) target.searchParams.set('facets', '3118');
            for (const [key, value] of Object.entries(scenario.bounds)) target.searchParams.set(key, value);
            await page.waitForURL(target.href, {timeout: 3000});
        }
        assert.equal(requests.length, 1);
        assert.deepEqual(Object.fromEntries(requests[0]), {
            query: '', facets: scenario.selected ? '3118' : '', priceMin: String(scenario.bounds.priceMin ?? ''),
            priceMax: String(scenario.bounds.priceMax ?? ''), categoryId: '60', countsOnly: '1'
        });
    } finally { await page.close(); }
}

(async () => {
    const browser = await chromium.launch({executablePath: process.env.O46_BROWSER_EXECUTABLE});
    try {
        for (const file of ['facets.js', 'facets.min.js']) {
            for (const scenario of scenarios) await check(browser, file, scenario);
            console.log(file + ': ' + scenarios.length + ' price filter cases passed');
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
