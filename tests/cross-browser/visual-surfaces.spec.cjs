const { test, expect } = require('./storefront.cjs');
const path = require('node:path');

test('Kassenlogos behalten Proportionen und Textflucht unabhängig von der Listenposition', async ({page}) => {
    const logo = (width, height) => 'data:image/svg+xml,' +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`);
    const row = (name, width, height) => `<li class="method-list-item">
        <label class="provider-select-label"><div class="icon">
            <img class="img-fluid" src="${logo(width,height)}" alt="">
        </div><div class="content">${name}</div></label></li>`;
    await page.setContent(`<div class="payment-method-select"><fieldset><div class="cmp-method-list list">
        <ul class="method-list">${row('Großes Logo',150,100)}${row('Kleines Logo',43,32)}</ul>
        </div></fieldset></div>`);
    for (const asset of ['checkout','main']) {
        await page.addStyleTag({path:path.join(__dirname,'../../resources/css',asset+'.min.css')});
    }
    for (const width of [320,754]) {
        await page.setViewportSize({width,height:800});
        const [large,small] = await page.locator('.provider-select-label').evaluateAll(labels =>
            labels.map(label => {
                const image = label.querySelector('img').getBoundingClientRect();
                const text = label.querySelector('.content').getBoundingClientRect();
                const box = label.getBoundingClientRect();
                return {width:image.width, height:image.height, right:image.right, text:text.left,
                    centered:Math.abs(image.top + image.height/2 - box.top - box.height/2) < 1};
            }));
        expect([large.width,large.height]).toEqual([60,40]);
        expect([small.width,small.height]).toEqual([43,32]);
        expect(large.text).toBe(small.text);
        for (const item of [large,small]) {
            expect(item.centered).toBe(true);
            expect(item.right).toBeLessThanOrEqual(item.text);
        }
    }
});

// Pixel references use Windows Chrome with fixed fonts and a fixed viewport.
// The other profiles exercise the same controls with their own rendering engine.
async function capture(page, target, name, info) {
    await expect(target).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await target.evaluate(async element => {
        const animations = element.getAnimations({subtree:true}).filter(a =>
            a.effect && a.effect.getTiming().iterations !== Infinity);
        await Promise.all(animations.map(a => a.finished.catch(() => {})));
    });
    if (process.platform === 'win32' && info.project.name === 'chrome') {
        await expect(target).toHaveScreenshot(name + '.png', {animations:'disabled', maxDiffPixels:0});
    } else {
        const box = await target.boundingBox();
        expect(box.width).toBeGreaterThan(20);
        expect(box.height).toBeGreaterThan(18);
    }
}

test('Produktkarte und geöffnete Schnellansicht', async ({shop, page}, info) => {
    await page.setViewportSize({width:1024, height:850});
    await shop.open('/alle-artikel/');
    const card = page.locator('.cat-item').first();
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator('picture img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await capture(page, card, 'produktkarte', info);
    await card.locator('.linkabso').click();
    const dialog = page.locator('.modal-cross .modal-content');
    await expect(dialog.locator('h1')).toContainText('10001');
    await capture(page, dialog, 'quickview', info);
});

for (const [name, label, id] of [['navigation','Menü öffnen','o46-menu'], ['filter','Filter öffnen','o46-filter']]) {
    test('Mobiler Bereich ' + name, async ({shop, page}, info) => {
        await page.setViewportSize({width:390, height:844});
        await shop.open('/category/');
        await page.getByRole('button', {name:label, exact:true}).click();
        const panel = page.locator('#' + id);
        await expect(panel.getByRole('button', {name:'Schließen'}).first()).toBeVisible();
        await capture(page, panel, name, info);
    });
}

for (const [name, attribute, content] of [['sprache','data-eg-language-switch','a'], ['waehrung','data-eg-currency','select']]) {
    test('Geöffneter Dialog ' + name, async ({shop, page}, info) => {
        await page.setViewportSize({width:390, height:844});
        await shop.open('/alle-artikel/');
        await page.locator('button[' + attribute + ']').click();
        const dialog = page.locator('.dynamicModal .modal-content');
        await expect(dialog.locator('.modal-body ' + content).first()).toBeVisible();
        if (name === 'waehrung') await expect(dialog.locator('option')).toHaveCount(13);
        else await expect(dialog.locator('.eg-language-choice')).toHaveCount(5);
        await capture(page, dialog, name, info);
    });
}

test('Galerie mit geladenem Hauptbild', async ({shop, page}, info) => {
    await page.setViewportSize({width:1024,height:850});
    await shop.open('/product-10001/');
    await expect(page.locator('#ItemImgZoom .mz-figure')).toBeVisible();
    await capture(page, page.locator('.eg-gallery-frame').first(), 'galerie', info);
});

test('Newsletter nach Erreichen der Scrollschwelle', async ({shop, page}, info) => {
    await page.setViewportSize({width:390,height:844});
    await shop.open('/alle-artikel/?long-page=1&newsletter=1');
    await page.evaluate(() => window.scrollTo(0, 2100));
    await capture(page, page.locator('#o46-newsletter'), 'newsletter', info);
});

