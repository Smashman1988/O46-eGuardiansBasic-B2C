// Focused, offline regression for the shipped image selector and native livesearch fallback.
// The real PDP/zoom transfer measurements use the separately recorded before/after photo samples.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { chromium, webkit } = require(process.env.O46_PLAYWRIGHT_MODULE || 'playwright');
const avif = Buffer.from('AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAGGbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAACxpbG9jAAAAAEQAAAIAAQAAAAEAAAHIAAAAMwACAAAAAQAAAa4AAAAaAAAAQmlpbmYAAAAAAAIAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAABppbmZlAgAAAAACAABhdjAxQWxwaGEAAAAAGmlyZWYAAAAAAAAADmF1eGwAAgABAAEAAADDaXBycAAAAJ1pcGNvAAAAFGlzcGUAAAAAAAAACAAAAAYAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAAA5waXhpAAAAAAEIAAAADGF2MUOBABwAAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAeaXBtYQAAAAAAAAACAAEEAQKDBAACBAEFhgcAAABVbWRhdBIACgUYCL1hUDIPE4AMMUBiCm7dw7U3khvgEgAKCBgIvWiAhoNCMiUUR4eGZQGGGH5VQAAISFoGPDdizET7/78D3/7E8CeHG1vbGk2g', 'base64');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAYAAAD+Bd/7AAAAIUlEQVR4nGP8//8/Q7Rm81IGHIAxSqMJpyQIMOGTpJMCAJtsBl05oUC0AAAAAElFTkSuQmCC', 'base64');
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAGAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAABf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJsAaGP/2Q==', 'base64');
const assets = path.resolve(__dirname, '../resources/js');

async function checkPreload(browser, mode, width = 370, dpr = 1, tier = 'middle', photo = [0, 0], frameHeight = width, saveData = false) {
    const views = path.join(assets, '../views');
    const template = fs.readFileSync(path.join(views, 'Item/SingleItem.twig'), 'utf8');
    const layout = fs.readFileSync(path.join(views, 'PageDesign/PageDesign.twig'), 'utf8');
    const script = layout.match(/<style data-eg-photo-baseline>[\s\S]*?<\/script>/)[0];
    const preload = template.match(/<link as="image" data-eg-photo-preload[^>]+>/)[0];
    const reads = [];
    const server = http.createServer((request, response) => {
        const base = 'http://' + request.headers.host;
        const original = base + '/middle.png';
        if (request.url === '/') {
            const head = preload.replace('{{ mainImg.urlMiddle }}', original)
                .replace(/{{ mainImg.url matches articlePhotoPattern [^}]*}}/, base + '/full.png');
            const mount = template.match(/<template data-eg-pdp-template[\s\S]*?<\/script>/)[0]
                .replace('{{ mainImg.width }}', String(photo[0])).replace('{{ mainImg.height }}', String(photo[1]))
                .replace(/{{[^}]*}}/g, '');
            response.writeHead(200, {'Content-Type': 'text/html'});
            return response.end('<!doctype html><head>' + head + script + '</head><body>' +
                '<div class="eg-gallery-frame" style="width:' + width + 'px;height:' + frameHeight + 'px">' + mount + '</div>');
        }
        if (!/^\/(?:middle|full)\.png(?:\.avif)?$/.test(request.url)) {
            response.writeHead(204);
            return response.end();
        }
        reads.push(request.url);
        const useModern = request.url.endsWith('.avif');
        response.writeHead(mode === 'broken-tier' && request.url.startsWith('/full') || mode === 'missing' && useModern ? 404 : 200, {
            'Content-Type': useModern ? 'image/avif' : 'image/png',
            'Cache-Control': 'public,max-age=3600'
        });
        if (useModern && mode === 'corrupt') return response.end('invalid AVIF');
        if (mode === 'broken-tier' && request.url.startsWith('/full') || useModern && mode === 'missing') return response.end();
        response.end(useModern ? avif : png);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const page = await browser.newPage({deviceScaleFactor: dpr});
    try {
        if (saveData) {
            const session = await page.context().newCDPSession(page);
            await session.send('Emulation.setDataSaverOverride', {dataSaverEnabled: true});
        }
        if (mode === 'disabled') {
            const session = await page.context().newCDPSession(page);
            await session.send('Emulation.setDisabledImageTypes', {imageTypes: ['avif']});
        }
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => {
            const img = document.querySelector('img');
            return img.naturalWidth === 8 && document.querySelector('link[rel=preload]')?.href === img.currentSrc;
        }, null, {timeout: 5000});
        const chosen = '/' + tier + '.png';
        const expected = mode === 'broken-tier' ? [chosen + '.avif', chosen, '/middle.png'] : mode === 'supported' ? [chosen + '.avif'] :
            mode === 'disabled' ? [chosen] : [chosen + '.avif', chosen];
        assert.deepEqual(reads, expected, mode);
    } finally {
        await page.close();
        await new Promise(resolve => server.close(resolve));
    }
}

// Count server responses, including identical URLs. Request interception would change cache behaviour.
async function checkPdpHandoff(browser, pdp) {
    const layout = fs.readFileSync(path.join(assets, '../views/PageDesign/PageDesign.twig'), 'utf8');
    const head = layout.match(/<style data-eg-photo-baseline>[\s\S]*?<\/script>/)[0];
    const core = fs.readFileSync(path.join(assets, 'core.min.js'));
    const scripts = {
        '/jquery.js': fs.readFileSync(path.join(assets, 'jquery-3.7.1.min.js')),
        '/core.js': core,
        '/zoom.js': fs.readFileSync(path.join(assets, 'magiczoom.min.js'))
    };
    for (const scenario of ['normal', 'blocked-core', 'blocked-core-and-avif']) {
        const coreAvailable = scenario === 'normal';
        const transfers = [];
        let zoomSource;
        const server = http.createServer((request, response) => {
            const origin = 'http://' + request.headers.host;
            const base = origin + '/item/images/2352009/';
            if (request.url === '/') {
                const photo = pdp.replace(/https:\/\/[^"]+?\/item\/images\//g, origin + '/item/images/');
                response.writeHead(200, {'Content-Type':'text/html', 'Cache-Control':'private,no-store'});
                return response.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
                    '<link as="image" data-eg-photo-preload data-original="'+base+'middle/kappa.jpg" data-full="'+base+'full/kappa.jpg">' +
                    head+'<article><div class="eg-item-gallery"><div class="single-prev-images" hidden>' +
                    '<a rel="zoom-id:ItemImgZoom" href="'+origin+zoomSource+'" data-image="'+origin+zoomSource+'">' +
                    '<img data-src="'+base+'secondPreview/kappa.jpg"></a></div><div class="eg-gallery-frame" style="width:95vw;height:105vw">' +
                    '<a id="ItemImgZoom" class="eg-pdp-photo MagicZoomPlus" data-options="lazyZoom:true;zoomMode:off" href="'+base+'full/kappa.jpg">' +
                    photo+'</a></div></div></article><script src="/jquery.js"></script><script src="/core.js"></script><script src="/zoom.js"></script>');
            }
            if (Object.hasOwn(scripts, request.url)) {
                const blocked = request.url === '/core.js' && !coreAvailable;
                response.writeHead(blocked ? 503 : 200, {'Content-Type':'text/javascript'});
                return response.end(blocked ? '' : scripts[request.url]);
            }
            if (request.url.startsWith('/item/images/')) {
                const modern = request.url.endsWith('.avif');
                const body = modern ? avif : jpeg;
                if (modern && scenario === 'blocked-core-and-avif') {
                    transfers.push({url:request.url, bytes:0});
                    response.writeHead(404, {'Cache-Control':'no-store'});
                    return response.end();
                }
                transfers.push({url:request.url, bytes:body.length});
                response.writeHead(200, {'Content-Type':modern?'image/avif':'image/jpeg', 'Cache-Control':coreAvailable?'public,max-age=600':'no-store'});
                return response.end(body);
            }
            response.writeHead(204);
            response.end();
        });
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        const page = await browser.newPage({viewport:{width:430,height:932}, isMobile:true, hasTouch:true, deviceScaleFactor:3});
        try {
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            const canDecode = await page.evaluate(async data => {
                const img = new Image();
                img.src = 'data:image/avif;base64,' + data;
                return img.decode().then(() => img.naturalWidth > 0, () => false);
            }, avif.toString('base64'));
            const original = '/item/images/2352009/full/kappa.jpg';
            const modern = canDecode && scenario !== 'blocked-core-and-avif';
            const expected = original + (modern ? '.avif' : '');
            zoomSource = expected;
            await page.goto('http://127.0.0.1:' + server.address().port);
            await page.waitForFunction(() => window.MagicZoom?.running?.(document.getElementById('ItemImgZoom')), null, {timeout:6000});
            for (const viewport of [{width:430,height:932},{width:932,height:430},{width:430,height:932}]) {
                await page.setViewportSize(viewport);
                await page.waitForFunction(url => Array.from(document.querySelectorAll('#ItemImgZoom img')).some(img =>
                    img.complete && img.naturalWidth > 0 && img.getClientRects().length && new URL(img.currentSrc).pathname === url &&
                    img.currentSrc === document.querySelector('[data-eg-photo-preload]').href), expected, {timeout:4000});
                await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            }
            if (coreAvailable) {
                await page.evaluate(() => O46Core.galleryDialog.open(document.getElementById('ItemImgZoom'), MagicZoom));
                await page.waitForFunction(url => Array.from(document.querySelectorAll('.mz-expand img')).some(img =>
                    img.complete && img.naturalWidth && img.currentSrc.endsWith(url)), expected, {timeout:6000});
            }
            assert.deepEqual(errors, []);
            assert.equal(await page.evaluate(() => !!window.O46Core?.articlePhoto), coreAvailable);
            const expectedTransfers = canDecode && !modern ? [{url:original+'.avif', bytes:0}] : [];
            expectedTransfers.push({url:expected, bytes:modern?avif.length:jpeg.length});
            assert.deepEqual(transfers.filter(t => !t.url.includes('/secondPreview/')), expectedTransfers, scenario);
        } finally {
            await page.close();
            await new Promise(resolve => server.close(resolve));
        }
    }
}

async function checkCardSlots(browser) {
    const layout = fs.readFileSync(path.join(assets, '../views/PageDesign/PageDesign.twig'), 'utf8');
    const script = layout.match(/<style data-eg-photo-baseline>[\s\S]*?<\/script>/)[0];
    const page = await browser.newPage({viewport: {width: 2560, height: 900}, deviceScaleFactor: 1});
    try {
        const reads = [];
        await page.route('https://photo.test/**', route => {
            const url = new URL(route.request().url());
            reads.push(url.pathname);
            return route.fulfill({contentType: 'image/avif', body: avif});
        });
        await page.setContent(script + '<div style="width:160px"><picture data-eg-card-photo style="display:block">' +
            '<source type="image/avif" data-srcset="https://photo.test/preview.avif 300w, https://photo.test/middle.avif 560w">' +
            '<img style="display:block;width:100%;height:230px;object-fit:contain" ' +
            'data-srcset="https://photo.test/preview.png 300w, https://photo.test/middle.png 560w" data-src="https://photo.test/preview.png"></picture></div>');
        await page.evaluate(() => window.o46ActivateCard(document.querySelector('picture')));
        await page.waitForFunction(() => document.querySelector('img')?.currentSrc.endsWith('/preview.avif'));
        await page.evaluate(() => { document.querySelector('div').style.width = '410px'; });
        await page.waitForFunction(() => document.querySelector('img')?.currentSrc.endsWith('/middle.avif') && document.querySelector('img').complete);
        assert.deepEqual(reads, ['/preview.avif', '/middle.avif']);
    } finally { await page.close(); }
}

// Verify native markup in browsers that can parse HTML but cannot run the image code.
async function checkNativeImages(browser, markup, script, core) {
    for (const entry of ['category', 'recommendation']) {
        for (const mode of ['off', 'policy', 'syntax', 'no-matchMedia', 'no-lazy', 'core-failed', 'late-core', 'cached-head', 'no-observer']) {
            const page = await browser.newPage({viewport:{width:430,height:932}, deviceScaleFactor:3, javaScriptEnabled:mode !== 'off'});
            const reads = [];
            try {
                if (mode === 'no-matchMedia') await page.addInitScript(() => { window.matchMedia = undefined; });
                if (mode === 'no-lazy') await page.addInitScript(() => { delete HTMLImageElement.prototype.loading; });
                const head = mode === 'cached-head'
                    ? '<script>window.o46ActivateCard=function(p){if(p.offsetWidth)p.querySelector("img").src=p.querySelector("img").dataset.src};window.o46MountPdpPhoto=function(){throw Error("old mount must remain idle")}</script>'
                    : mode === 'syntax' ? script.replace('(function () {', '(function ( { !') : script;
                const startLazy = mode === 'no-observer'
                    ? 'window.eGuardians={events:{}};O46Core.lazyImages.call(window);'
                    : 'if(window.O46Core){O46Core.lazyImages.call(window);lozad().observe();}';
                const origin = 'https://cdn02.plentyone.com/gesikq7l45vs/item/images/2352009/';
                await page.route('**/*', route => {
                    const url = new URL(route.request().url());
                    if (url.pathname === '/') {
                        const policy = mode === 'policy' ? {'Content-Security-Policy':"script-src 'none'"} : {};
                        return route.fulfill({headers:policy, contentType:'text/html', body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
                            '<link as="image" data-eg-photo-preload data-original="'+origin+'middle/kappa.jpg" data-full="'+origin+'full/kappa.jpg">'+head+
                            '<div class="eg-gallery-frame" style="width:410px;height:410px"><a id="ItemImgZoom">'+markup._pdp+'</a></div>'+
                            '<style>section{width:205px}section img{display:block;width:100%;height:230px;object-fit:contain}</style><section>'+markup.png[entry]+'</section><script src="/core.js"></script><script>'+startLazy+'</script>'});
                    }
                    if (url.pathname === '/core.js') return ['core-failed','late-core'].includes(mode) ? route.abort() : route.fulfill({contentType:'text/javascript',body:core});
                    if (!url.pathname.includes('/item/images/')) return route.abort();
                    reads.push(url.pathname);
                    return route.fulfill({contentType:url.pathname.endsWith('.avif')?'image/avif':'image/png',body:url.pathname.endsWith('.avif')?avif:png});
                });
                await page.goto('https://fixture.test/');
                for (const parent of ['#ItemImgZoom','section']) {
                    await page.locator(parent).scrollIntoViewIfNeeded();
                    await page.waitForFunction(sel => Array.from(document.querySelectorAll(sel+' img')).some(i =>
                        i.getClientRects().length && i.complete && i.naturalWidth > 0), parent, {timeout:4000});
                }
                if (mode === 'late-core') {
                    await page.addScriptTag({content:core});
                    await page.evaluate(() => { O46Core.lazyImages.call(window); lozad().observe(); });
                    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
                }
                assert.equal(reads.length, 2, entry+' / '+mode+' '+reads.join(', '));
                if (!['core-failed','late-core','no-observer'].includes(mode)) assert.ok(reads.every(url => !url.endsWith('.avif')), mode);
            } finally { await page.close(); }
        }
    }
}

// O46_TWIG_AUTOLOAD points to the same Twig 2/3 autoloader as card_image_loading.php.
function projectedMarkup() {
    const root = path.join(__dirname, '..');
    const autoload = process.env.O46_TWIG_AUTOLOAD || path.join(root, 'vendor/autoload.php');
    const fixture = require('node:child_process').execFileSync(process.env.O46_PHP || 'php',
        ['tests/card_image_loading.php', autoload, '--responsive-photos'], {cwd: root, encoding: 'utf8'});
    return JSON.parse(fixture);
}

async function checkProjectedCards(browser, pendingOnly = false) {
    const markup = projectedMarkup();
    const layout = fs.readFileSync(path.join(assets, '../views/PageDesign/PageDesign.twig'), 'utf8');
    const script = layout.match(/<style data-eg-photo-baseline>[\s\S]*?<\/script>/)[0];
    const core = fs.readFileSync(path.join(assets, 'core.min.js'), 'utf8');

    let checked = 0;
    async function check(entry, product, width, dpr, mode, tier, connection = 'fast') {
        const description = [entry, product, width, dpr, mode, tier, connection].join(' / ');
        const page = await browser.newPage({viewport: {width, height: 900}, deviceScaleFactor: dpr, javaScriptEnabled: mode !== 'noscript'});
        const reads = [];
        const imageBox = img => [img.offsetWidth, img.offsetHeight, getComputedStyle(img).visibility];
        let pendingBox, selectedBox;
        const previewImage = {kappa:'Kappa-Sport-Slip-5er-Mix-Deal.jpg', alias:'Kappa-Sport-Slip-5er-Mix-Deal.jpg',
            png:'LA-GEAR-Damen-Hose-Beige-Mahagoni-Rosa.png', previous:'-B--SOLAR-GARTENKERZE-Modell-1-Pink.jpg'}[product];
        const expected = '/' + tier + '/' + (product === 'alias' && tier === 'middle' ? 'projected-' : '') + previewImage;
        try {
            if (connection) {
                await page.addInitScript(flag => Object.defineProperty(navigator, 'connection', {value: {
                    effectiveType: flag === 'slow' ? '3g' : '4g', saveData: flag === 'save', downlink: flag === 'limited' ? 1.6 : flag === 'slow4g' ? 2.1 : 10
                }}), connection);
            }
            if (mode === 'disabled') {
                const session = await page.context().newCDPSession(page);
                await session.send('Emulation.setDisabledImageTypes', {imageTypes:['avif']});
            }
            const lazy = ['home','infinite','recommendation'].includes(entry);
            // The v427 raw picture lacked the responsive marker. Keep it as a regression for the delegated error handler.
            const archived = 'https://cdn02.plentyone.com/gesikq7l45vs/item/images/2352009/preview/' + previewImage;
            const html = entry === 'v427' ? '<div class="cat-item"><a class="product-list"><picture><source type="image/avif" srcset="' +
                archived + '.avif"><img decoding="async" src="' + archived + '" width="225px" height="300px"></picture></a></div>' : markup[product][entry];
            await page.route('**/*', async route => {
                const url = new URL(route.request().url());
                if (url.hostname === 'fixture.test' && url.pathname === '/') {
                    // The single slot uses the measured B2B grid geometry; other site elements are unnecessary.
                    const css = 'body{margin:0}.slot{width:calc(100vw / 6 - 21px)}@media(max-width:767px){.slot{width:calc(50vw - 10px)}}' +
                        '.slot picture,.slot img{display:block;width:100%}.slot img{height:calc(100vw / 6 - 61px);object-fit:contain}' +
                        '@media(max-width:767px){.slot img{height:205px}}';
                    return route.fulfill({contentType:'text/html', body:'<!doctype html><style>'+css+'</style>'+script+
                        '<body><div style="height:'+(lazy ? '2000px' : '0')+'"></div><div class="slot">'+
                        (entry === 'infinite' ? '' : html)+'</div><script src="/core.js"></script><script>window.O46Core.lazyImages.call(window); window.lozad().observe();</script></body>'});
                }
                if (url.pathname === '/core.js') return route.fulfill({contentType:'text/javascript',body:core});
                reads.push([route.request().method(), url.pathname]);
                if (!url.pathname.includes('/item/images/')) return route.abort();
                if (pendingBox && !selectedBox) {
                    selectedBox = await page.locator('.slot [data-eg-card-photo] img').evaluate(imageBox);
                }
                const modern = url.pathname.endsWith('.avif');
                const status = mode === 'both-missing' || mode === 'broken-tier' && !url.pathname.includes('/preview/') ? 404 : modern && ['404','500'].includes(mode) ? Number(mode) : 200;
                let body = modern ? avif : url.pathname.endsWith('.png') ? png : jpeg;
                if (status !== 200 || modern && mode === 'corrupt') body = Buffer.from('not an image');
                if (modern && mode === 'decode') body = avif.subarray(0, 40);
                return route.fulfill({status, contentType: modern ? 'image/avif' : url.pathname.endsWith('.png') ? 'image/png' : 'image/jpeg',
                    headers:{'Cache-Control':'no-store'}, body});
            });
            await page.goto('https://fixture.test/');
            if (entry === 'infinite') await page.locator('.slot').evaluate((e, source) => e.insertAdjacentHTML('beforeend', source), html);
            if (mode !== 'noscript') {
                await page.evaluate(() => window.lozad().observe());
            }
            if (lazy) {
                await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
                assert.deepEqual(reads, [], description + ' before intersection');
                if (mode !== 'noscript') {
                    const pending = page.locator('.slot [data-eg-card-photo] img');
                    pendingBox = await pending.evaluate(imageBox);
                    assert.ok(pendingBox[0] > 0 && pendingBox[1] > 0, description + ' reserves the photo slot');
                    assert.equal(pendingBox[2], 'hidden', description + ' hides the pending alt text before intersection');
                }
                await page.locator('.slot').scrollIntoViewIfNeeded();
            }
            const visible = mode === 'noscript' ? '.slot [data-eg-card-original] img' : '.slot picture:first-of-type img';
            await page.waitForFunction(({visible,mode}) => {
                const img = document.querySelector(visible);
                return img && img.complete && (mode === 'both-missing'
                    ? img.currentSrc && !img.currentSrc.endsWith('.avif') && !img.naturalWidth : img.naturalWidth > 0);
            }, {visible,mode}, {timeout: 4000});
            const rendered = await page.locator(visible).evaluate(imageBox);
            assert.equal(rendered[2], 'visible', description + ' reveals the selected image or final native error');
            if (pendingBox) assert.deepEqual(selectedBox, [pendingBox[0], pendingBox[1], 'visible'],
                description + ' preserves the slot when revealing the selected source before decoding');
            if (mode === 'both-missing') {
                // Re-observing the failed card must not restart either transfer.
                await page.evaluate(() => { window.lozad().observe(); });
                await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            }
            const current = await page.locator(visible).evaluate(img => img.currentSrc);
            const retryPreview = ['both-missing','broken-tier'].includes(mode) && tier !== 'preview';
            const suffix = retryPreview ? '/preview/' + previewImage : mode === 'supported' ? expected + '.avif' : expected;
            assert.ok(new URL(current).pathname.endsWith(suffix), description + ' ' + current);
            const expectedReads = ['supported','disabled','noscript'].includes(mode) ? [suffix] : [expected + '.avif', expected];
            if (retryPreview) expectedReads.push(suffix);
            assert.deepEqual(reads.map(([method,p]) => [method, p.split('/').slice(-2).join('/')]),
                expectedReads.map(p => ['GET',p.slice(1)]), description);
            checked++;
        } catch (error) {
            throw new Error(description + ': ' + error.message + ' requests=' + JSON.stringify(reads));
        } finally { await page.close(); }
    }
    if (pendingOnly) {
        for (const entry of ['home', 'infinite']) {
            await check(entry, 'kappa', 430, 2, 'supported', 'middle');
            await check(entry, 'png', 430, 2, '404', 'middle');
        }
        await check('category', 'png', 430, 2, 'noscript', 'middle');
        return checked;
    }
    for (const entry of Object.keys(markup.kappa)) {
        for (const [width,dpr,tier] of [[390,1,'preview'],[390,3,'middle'],[1440,1,'preview'],[1920,1,'preview'],
            [1920,2,'middle'],[2560,1,'middle'],[3840,1,'middle']]) {
            await check(entry, 'kappa', width, dpr, 'supported', tier);
        }
    }
    for (const entry of ['category','infinite']) {
        await check(entry, 'png', 2560, 3, 'supported', 'full');
        await check(entry, 'png', 2560, 3, 'supported', 'middle', 'slow');
        await check(entry, 'png', 2560, 3, 'supported', 'middle', 'limited');
        await check(entry, 'png', 2560, 3, 'supported', 'middle', 'slow4g');
        await check(entry, 'png', 2560, 3, 'supported', 'middle', 'save');
        await check(entry, 'png', 3840, 3, 'supported', 'full');
        await check(entry, 'png', 3840, 3, '404', 'full');
        for (const [width,tier] of [[1440,'preview'],[3840,'middle']]) {
            for (const product of ['kappa','png']) {
                for (const mode of ['disabled','404','500','corrupt','decode']) await check(entry, product, width, 1, mode, tier);
            }
        }
    }
    await check('search','alias',2560,1,'supported','middle');
    await check('home','previous',3840,1,'supported','middle');
    await check('v427','kappa',1440,1,'404','preview');
    await check('category','kappa',3840,1,'both-missing','middle');
    await check('infinite','png',3840,3,'broken-tier','full');
    await check('infinite','png',1440,1,'both-missing','preview');
    await check('category','png',3840,1,'noscript','middle');
    await checkNativeImages(browser, markup, script, core);
    await checkPdpHandoff(browser, markup._pdp);
    console.log('3 Chromium MagicZoom handoffs PASS (normal, Core blocked, Core and AVIF blocked)');
    console.log('18 native image scenarios PASS (card and PDP in each)');
    return checked;
}


(async () => {
    if (process.argv.includes('--webkit-handoff')) {
        const browser = await webkit.launch();
        try {
            await checkPdpHandoff(browser, projectedMarkup()._pdp);
            console.log('3 WebKit MagicZoom handoffs PASS (normal, Core blocked, Core and AVIF blocked)');
        } finally { await browser.close(); }
        return;
    }
    const browser = await chromium.launch({executablePath: process.env.O46_BROWSER_EXECUTABLE});
    try {
        if (process.argv.includes('--pending-cards')) {
            console.log(await checkProjectedCards(browser, true) + ' pending card cases PASS');
            return;
        }
        for (const host of ['cdn02.outlet46.de', 'cdn02.plentyone.com/gesikq7l45vs']) {
            for (const missing of [false, true]) {
                const page = await browser.newPage();
                const original = 'https://' + host + '/item/images/123/preview/Artikel.png';
                const modern = original.replace('/preview/', '/secondPreview/') + '.avif';
                const reads = [];
                await page.route('**/*', route => {
                    const url = route.request().url();
                    assert.equal(route.request().method(), 'GET');
                    if (![modern, original].includes(url)) return route.abort();
                    reads.push(url);
                    const useAvif = url === modern;
                    return route.fulfill({
                        status: missing && useAvif ? 404 : 200,
                        contentType: useAvif ? 'image/avif' : 'image/png',
                        body: missing && useAvif ? Buffer.alloc(0) : useAvif ? avif : png
                    });
                });
                await page.setContent('<div data-eg-search><form class="search-wrap"><input data-eg-livesearch></form></div>');
                await page.addScriptTag({path: path.join(assets, 'jquery-3.7.1.min.js')});
                await page.addScriptTag({path: path.join(assets, 'core.min.js')});
                const passthrough = await page.evaluate(original => {
                    window.activeLang = 'de';
                    window.messageServiceTranslations = {};
                    window.lookups = 0;
                    window.eGuardians = {
                        events: {}, helper: {autoCompleteReg: (_input, label) => label},
                        apiservice: {get: (_url, _params, done) => {
                            window.lookups++;
                            done({data: {suggestion: [], item: [{label: 'Artikel', url: '/artikel', image: original}]}}, 200);
                        }}
                    };
                    O46Core.initLiveSearch(document.querySelector('input'));
                    return [original + '?token=123', original.replace('cdn02.', 'extern.'), '/icons/heart.svg']
                        .every(url => O46Core.articlePhoto.preferred(url) === url);
                }, original);
                assert.ok(passthrough);
                await page.locator('input').fill('artikel');
                await page.waitForFunction(() => document.querySelector('.row-search-wrap img')?.naturalWidth === 8);
                assert.equal(await page.locator('.row-search-wrap img').evaluate(img => img.currentSrc), missing ? original : modern);
                assert.equal(await page.evaluate(() => window.lookups), 1);
                assert.deepEqual(reads, missing ? [modern, original] : [modern]);
                await page.close();
            }
        }
        for (const mode of ['supported', 'disabled', 'missing', 'corrupt']) await checkPreload(browser, mode);
        await checkPreload(browser, 'supported', 715, 1, 'full');
        await checkPreload(browser, 'supported', 545, 1, 'middle');
        await checkPreload(browser, 'supported', 545, 2, 'full');
        await checkPreload(browser, 'supported', 370, 3, 'full');
        await checkPreload(browser, 'supported', 410, 3, 'full');
        await checkPreload(browser, 'supported', 300, 2, 'middle');
        await checkPreload(browser, 'missing', 410, 3, 'full');
        await checkPreload(browser, 'broken-tier', 410, 3, 'full');
        await checkPreload(browser, 'supported', 410, 3, 'middle', [1800, 1600], 512, true);
        await checkPreload(browser, 'supported', 745, 2, 'full', [1800, 1600], 812, true);
        await checkPreload(browser, 'supported', 410, 3, 'middle', [320, 480]);
        await checkPreload(browser, 'supported', 800, 2, 'middle', [700, 1600], 240);
        await checkPreload(browser, 'missing', 1012, 1, 'full');
        await checkCardSlots(browser);
        const projected = await checkProjectedCards(browser);
        console.log(projected + ' projected storefront card cases PASS');
        console.log('22 article-image cases PASS (4 livesearch, 17 PDP and 1 container resize on a wide viewport)');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
