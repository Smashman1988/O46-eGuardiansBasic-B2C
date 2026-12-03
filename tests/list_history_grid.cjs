const assert = require('node:assert/strict');
const {devices} = require('playwright');

// Use the full and fragment wrappers from Twig and a real rendered theme card.
// The only grid overrides are explicit stress cases for one column and wider gutters.
module.exports = async function checkGrid(browser, origin, requests, cold, name) {
    const cases = [
        [430, 2, '/alle-artikel/'], [320, 1, '/kategorie/', 'one'],
        [360, 3, '/search/?query=kappa'], [375, 4, '/alle-artikel/', 'gutter'],
        [390, 2, '/kategorie/?facets=155&sorting=sorting.price.avg_asc'],
        [414, 5, '/alle-artikel/'], [440, 2, '/search/?query=kappa', 'rotate'],
        [768, 3, '/kategorie/'], [1024, 4, '/alle-artikel/'], [1440, 6, '/alle-artikel/'],
        [430, 3, '/alle-artikel/', 'edge'], [430, 3, '/alle-artikel/', 'layout'],
        [430, 3, '/alle-artikel/', 'missing'],
        [430, 2, '/alle-artikel/', 'repaint'], [430, 2, '/alle-artikel/', 'control'],
        [1440, 6, '/alle-artikel/', 'repaint'], [1440, 6, '/alle-artikel/', 'control']
    ];
    const results = [];
    for (const [width, pageNumber, route, variant = 'standard'] of cases) {
        const mobile = width < 768;
        const viewport = {width, height: mobile ? 739 : 900};
        const context = await browser.newContext({...mobile && devices['iPhone 15 Pro Max'], viewport});
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        const label = [name, width, pageNumber, variant, route].join(' ');
        try {
            if (process.env.O46_HISTORY_TRACE) console.log(label);
            await context.addInitScript(variant => {
                if (variant === 'one' || variant === 'gutter') document.addEventListener('DOMContentLoaded', () => {
                    const style = document.createElement('style');
                    style.textContent = variant === 'one' ? '.category-product-list.row{display:grid!important;grid-template-columns:minmax(0,1fr)!important}.category-product-list>.post{width:100%;max-width:100%}' :
                        '.category-product-list.row{--cat-cell-padding:13px;column-gap:13px}';
                    document.head.append(style);
                });
                addEventListener('pageshow', event => {window.gridShow = event.persisted; window.pulses = [];});
                window.gridFetches = [];
                addEventListener('pagehide', () => { window.gridFetches = []; });
                const fetchOriginal = window.fetch;
                window.fetch = function(input, options) {
                    const url=new URL(input instanceof Request ? input.url : input, location.href);
                    if(url.searchParams.get('quickViewItem')==='true') window.gridFetches.push(url.pathname+url.search);
                    return fetchOriginal.call(this,input,options);
                };
                const by = window.scrollBy, to = window.scrollTo;
                window.scrollTo = function(...args) {
                    const result = to.apply(this,args);
                    const last = window.pulses?.at(-1);
                    if (last && last.end === undefined && scrollY === last.y) last.end = performance.now();
                    return result;
                };
                window.scrollBy = function(...args) {
                    const dy = typeof args[0] === 'object' ? args[0].top : args[1];
                    const y = scrollY;
                    // Matched network control: same navigation/frames, without the
                    // one-pixel movement. Each fixture product has its own image URL.
                    const result = variant === 'control' && Math.abs(dy) === 1 ? undefined : by.apply(this, args);
                    if (Math.abs(dy) === 1) window.pulses.push({y, start:performance.now(), moved: scrollY - y,
                        loading: Boolean(window.InfiniteScroll?.data(document.querySelector('.category-product-list'))?.isLoading)});
                    return result;
                };
            }, variant);
            await page.goto(origin + route);
            // A direct visit to a paginated URL must not repaint either.
            const paired = variant==='repaint' || variant==='control';
            if (variant === 'missing' || paired) {
                const deep = new URL(route, origin);
                deep.searchParams.set('page', pageNumber);
                await page.goto(deep.href);
                await page.waitForTimeout(200);
                assert.equal(await page.evaluate(() => window.pulses.length), 0);
                if (!paired) {
                    await page.reload();
                    await page.waitForTimeout(200);
                    assert.equal(await page.evaluate(() => window.pulses.length), 0);
                }
            }
            const group = route.startsWith('/search/') ? 20000 : route.includes('facets=') ? 10000 : 0;
            const slot = variant === 'edge' ? 0 : 4;
            const id = group + (pageNumber-1)*12 + (route.includes('sorting=') ? 12-slot : slot+1);
            const selector = '.cat-item[data-eg-item="' + id + '"]';
            const card = page.locator(selector);
            for(let attempt=0;!await card.count();attempt++) {
                assert.ok(attempt < pageNumber + 1, label + ' requested card could not be reached');
                const old = await page.locator('.post').count();
                await page.locator('.view-more-button').evaluate(button => button.click());
                await page.waitForFunction(n => document.querySelectorAll('.post').length > n, old);
            }
            await card.evaluate((card, variant) => {
                const box = card.getBoundingClientRect();
                window.scrollTo(0, scrollY + box.top - (variant === 'edge' ? innerHeight * .65 : Math.min(175,box.height/2)));
            },variant);
            await page.waitForTimeout(400);
            await page.waitForFunction(()=>!InfiniteScroll.data(document.querySelector('.category-product-list'))?.isLoading);
            if (paired) await page.waitForLoadState('networkidle');
            const geometry = await card.evaluate((card, group) => {
                const box=card.getBoundingClientRect();
                const cards = [...document.querySelectorAll('.category-product-list .cat-item')];
                const headerBottom=document.querySelector('header.main-header').getBoundingClientRect().bottom;
                const visible = cards.filter(el => {
                    const r = el.getBoundingClientRect();return r.width && r.bottom > headerBottom && r.top < innerHeight;
                });
                const first = visible[0];
                const pageOf = el => Math.ceil((Number(el.dataset.egItem)-group)/12);
                const rect=first.getBoundingClientRect(), list=document.querySelector('.category-product-list').getBoundingClientRect();
                return {id:first.dataset.egItem,top:rect.top,cardTop:card.getBoundingClientRect().top,
                    page:pageOf(first),following:pageOf(visible.at(-1))-pageOf(first),
                    columns:cards.filter(el => Math.abs(el.getBoundingClientRect().top-cards[0].getBoundingClientRect().top)<1).length,
                    width:box.width,midpointHitsPost:document.elementsFromPoint(list.left+list.width/2,Math.max(1,list.top+1)).some(el=>el.closest('.post'))};
            }, group);
            if (width === 430 && variant === 'standard') {
                assert.equal(geometry.columns,2);
                assert.equal(geometry.midpointHitsPost,false,'The live central gutter must be reproduced');
            }
            if (variant==='one') assert.equal(geometry.columns,1);
            const listURL = new URL(route, origin);
            if (geometry.page > 1) listURL.searchParams.set('page', geometry.page);
            let departurePage = geometry.page, lastCardTop = geometry.cardTop;
            await card.locator('a').first().evaluate(a => a.click());
            await page.waitForURL('**/pdp/**');
            if (variant === 'rotate') await page.setViewportSize({width: 932,height:430});
            for(let visit=0;visit<2;visit++) {
                if (variant === 'missing') await page.evaluate(() => {
                    const data = JSON.parse(sessionStorage.getItem('o46:list-positions'));
                    for (const a of Object.values(data)) a.item = '99999999';
                    sessionStorage.setItem('o46:list-positions',JSON.stringify(data));
                });
                const start=requests.length;
                await page.goBack({waitUntil:'commit'});
                await page.waitForFunction(()=>window.gridShow!==undefined && document.querySelector('.category-product-list'));
                await page.waitForTimeout(240);
                await page.waitForFunction(()=>!InfiniteScroll.data(document.querySelector('.category-product-list'))?.isLoading);
                const resumed = await page.evaluate(()=>window.gridShow);
                const expected=departurePage>=2 && (variant!=='missing'||resumed) ? 1:0;
                if(expected) await page.waitForFunction(()=>window.pulses.some(p=>p.end!==undefined));
                await page.waitForTimeout(230); // A pending vendor threshold/history event must also have settled.
                if (paired) await page.waitForLoadState('networkidle');
                const state = await page.evaluate(({geometry,id}) => {
                    const top=id=>document.querySelector('.cat-item[data-eg-item="'+id+'"]')?.getBoundingClientRect().top;
                    return {persisted:window.gridShow,pulses:window.pulses,anchor:history.state?.egListAnchor,
                        pulseRequests:performance.getEntriesByType('resource').filter(r=>window.pulses.some(p=>r.startTime>=p.start && r.startTime<=p.end)).map(r=>r.name),
                        fetches:window.gridFetches,saved:(JSON.parse(sessionStorage.getItem('o46:list-positions'))||{})[history.state.egListEntry]||history.state.egListAnchor,
                        card:top(id),top:top(geometry.id),y:scrollY,page:new URL(location.href).searchParams.get('page')||'1'};
                },{geometry,id});
                const traffic=requests.slice(start),parts=traffic.filter(u=>u.includes('quickViewItem'));
                assert.equal(traffic.filter(u=>u.startsWith('/rest/')||u.includes('search-service')).length,0);
                if(cold) assert.equal(state.persisted,false);
                if(variant!=='missing'||state.persisted){
                    const drift= Math.abs(state.top-geometry.top);
                    if (variant!=='missing' && visit===0) {
                        assert.ok([String(id),geometry.id].includes(state.saved?.item),label+' visible identity');
                        assert.equal(state.saved.page,geometry.page,label+' source page');
                        assert.equal(state.saved.following,geometry.following,label+' visible neighbouring pages');
                    }
                    if(variant!=='rotate') assert.ok(drift<=1,label+' anchor drift '+drift);
                    if(variant!=='rotate') assert.ok(Math.abs(state.card-geometry.cardTop)<=1,label+' selected card drift');
                    else {
                        assert.ok(state.card < 430 && state.card > -350,label+' rotation left the product outside the viewport '+JSON.stringify(state));
                        if (!state.persisted) assert.ok(Math.abs(state.card-lastCardTop)<=1,label+' rotation '+JSON.stringify({visit,lastCardTop,state}));
                    }
                    if (variant !== 'rotate' || !state.persisted) assert.equal(page.url(),listURL.href);
                }
                assert.ok(parts.length <= (state.persisted || variant==='missing' ? 0 : geometry.following),label+' unexpected fragments '+parts);
                assert.ok(state.fetches.length <= (state.persisted || variant==='missing' ? 0 : geometry.following),label+' extra feed request '+JSON.stringify(state));
                state.fetches.forEach((url,i)=>assert.equal(Number(new URL(url,origin).searchParams.get('page')),geometry.page+1+i,label+' fragment order '+JSON.stringify(state)));
                assert.ok(parts.every(url=>state.fetches.includes(url)),label+' unexpected network transfer '+parts);
                if (variant==='edge') assert.equal(geometry.following,1,'Must straddle two source pages');
                assert.equal(new Set(parts).size,parts.length);
                if (state.persisted) assert.equal(traffic.filter(u=>u.startsWith(route.split('?')[0])).length,0);
                assert.equal(state.pulses.length,expected,label+' repaint count');
                if(expected){
                    assert.equal(Math.abs(state.pulses[0].moved),variant==='control' ? 0 : 1);
                    assert.equal(state.pulses[0].loading,false);
                    assert.ok(state.pulses[0].end>=state.pulses[0].start);
                    assert.equal(state.y,state.pulses[0].y,label+' net scroll');
                    assert.deepEqual(state.pulseRequests.filter(url=>!new URL(url).pathname.endsWith('/photo.svg')),[],label+' extra resource during repaint');
                }
                if(variant==='layout' && !state.persisted){
                    await page.locator('[data-list-controls]').evaluate(el=>el.style.height=(el.offsetHeight+39)+'px');
                    await page.waitForTimeout(120);
                    const top=await page.locator('[data-eg-item="'+geometry.id+'"]').evaluate(el=>el.getBoundingClientRect().top);
                    assert.ok(Math.abs(top-geometry.top)<=1,label+' late layout shift');
                }
                results.push({label,variant,width,visit,geometry,state,fragments:parts,images:traffic.filter(u=>u.startsWith('/photo.svg')).sort()});
                if(!visit){
                    lastCardTop=state.card;
                    departurePage=await page.evaluate(group=>{
                        const header=document.querySelector('header.main-header').getBoundingClientRect().bottom;
                        const first=[...document.querySelectorAll('.post .cat-item')].find(el=>{
                            const rect=el.getBoundingClientRect();return rect.height && rect.bottom>header && rect.top<innerHeight;
                        });
                        return first ? Math.ceil((Number(first.dataset.egItem)-group)/12) : Number(new URL(location.href).searchParams.get('page')||1);
                    },group);
                    await page.goForward({waitUntil:'commit'});
                    await page.waitForURL('**/pdp/**',{waitUntil:'commit'});
                }
            }
        } catch(e) {e.message=label+' · '+page.url()+' · '+e.message; throw e;}
        finally {await context.close();}
    }
    for (const control of results.filter(r=>r.variant==='control')) {
        const original=results.find(r=>r.variant==='repaint' && r.width===control.width && r.visit===control.visit);
        assert.deepEqual(original.images,control.images,control.label+' image requests with and without repaint');
        assert.deepEqual(original.fragments,control.fragments,control.label+' pagination with and without repaint');
    }
    return results;
};
