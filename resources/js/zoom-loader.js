/* Gallery asset lifecycle shared by PDPs and Quickviews. Included in core.js by the build. */
O46Core.magicZoomUrl = O46Core.magicZoomUrl || (document.currentScript && document.currentScript.getAttribute('data-eg-magiczoom-src'));
// Plenty article URLs only. Signed URLs, attribute swatches and external images keep their source.
O46Core.articlePhoto = (function () {
    const article = /^https:\/\/(?:cdn02\.outlet46\.de|cdn02\.plentyone\.com\/gesikq7l45vs)\/item\/images\/\d+\/(?:preview|secondPreview|middle|full)\/[^?#]+\.(?:jpe?g|png)$/i;
    const failed = new Set();
    const originalTier = new Set();
    const decoded = new Set();
    let supportsAvif = true;

    function avif(original) {
        const candidate = typeof original === 'string' && article.test(original) ? original + '.avif' : '';
        return supportsAvif && window.o46SelectArticleAvif?.supported !== false && !failed.has(candidate) ? candidate : '';
    }

    function preferred(url) {
        if (typeof url !== 'string') return url;
        const original = url.endsWith('.avif') && article.test(url.slice(0, -5)) ? url.slice(0, -5) : url;
        const candidate = avif(original);
        return candidate && (!originalTier.has(candidate) || decoded.has(candidate)) ? candidate : original;
    }

    // A missing derivative can affect a whole gallery tier. Keep successfully decoded
    // AVIFs and use the originals for the remaining photos in that tier of this gallery.
    function fallbackTier(url) {
        const match = url.match(/^(.*\/item\/images\/\d+)\/(preview|secondPreview|middle|full)\/(.+)\.avif$/);
        if (!match) return;
        // The native dialog already loads every displayed thumbnail concurrently.
        if (match[2] === 'secondPreview' && document.querySelector('.mz-expand')) return;
        const rail = Array.from(document.querySelectorAll('.single-prev-images a')).find(link =>
            link.href.replace(/\/(?:preview|secondPreview|middle|full)\//, '/' + match[2] + '/') === url.slice(0, -5)
        )?.parentElement;
        if (!rail) return;
        rail.querySelectorAll('a').forEach(link => {
            const original = link.href.replace(/\/(?:preview|secondPreview|middle|full)\//, '/' + match[2] + '/');
            if (article.test(original)) originalTier.add(original + '.avif');
        });
    }

    document.addEventListener('load', function (event) {
        const img = event.target;
        if (img instanceof HTMLImageElement && article.test(img.currentSrc.replace(/\.avif$/, '')) &&
            img.closest('.eg-item-gallery, .magic-temporary-img, .mz-expand, .mz-zoom-window, #ItemImgZoom2')) decoded.add(img.currentSrc);
    }, true);

    function recover(img) {
        const url = img.currentSrc || img.src;
        if (!url.endsWith('.avif')) return false;
        const original = url.slice(0, -5);
        if (!article.test(original)) return false;
        const firstFailure = !failed.has(url);
        failed.add(url);
        if (firstFailure) fallbackTier(url);
        if (firstFailure && img.closest('.magic-temporary-img')) {
            const retry = O46Core.galleryDialog?.retryOpening(url);
            if (retry) return retry !== 'settle';
        }
        img.closest('picture')?.querySelector('source[type="image/avif"]')?.remove();
        if (img.dataset.src === url) img.dataset.src = original;
        img.srcset = original;
        img.src = original;
        if (img.closest('.magic-thumb')) O46Core.galleryDialog?.thumbnailFailed(url);
        return true;
    }

    document.addEventListener('error', function (event) {
        const img = event.target;
        if (img instanceof HTMLImageElement && img.closest('.eg-item-gallery, .single-prev-images, .magic-temporary-img, .mz-zoom-window, .mz-expand, #ItemImgZoom2') && recover(img)) {
            // Let the vendor finish this very load when the original has decoded.
            event.stopImmediatePropagation();
        }
    }, true);

    function displaySource(anchor, middle, full, width, height) {
        if (!anchor || anchor.id !== 'ItemImgZoom' || !article.test(full)) return middle;
        // A decoded Full for this photo also covers smaller slots after rotation or zoom.
        if (decoded.has(preferred(full))) return full;
        return window.o46LargePdpPhoto?.(anchor.closest('.eg-gallery-frame'), width, height) ? full : middle;
    }

    function prepareSelectors() {
        document.querySelectorAll('.eg-item-gallery .single-prev-images a, .eg-item-gallery a.eg-pdp-photo').forEach(anchor => {
            if (anchor.href) anchor.dataset.zoomImage = preferred(anchor.href);
            if (anchor.dataset.image) {
                const main = anchor.closest('.eg-item-gallery').querySelector('#ItemImgZoom');
                anchor.dataset.image = preferred(displaySource(main, anchor.dataset.middle || anchor.dataset.image,
                    anchor.href, anchor.dataset.photoWidth, anchor.dataset.photoHeight));
            }
            const img = anchor.querySelector('img[data-src]');
            if (img) img.dataset.src = preferred(img.dataset.src);
        });
    }

    const picture = document.querySelector('picture[data-o46-pdp-picture]');
    if (picture) {
        const img = picture.querySelector('img');
        const anchor = picture.parentElement;
        function useSelectedImage() {
            if (!picture.isConnected || !img.naturalWidth) return;
            const selected = img.currentSrc;
            const source = picture.querySelector('source');
            if (source && selected === img.src) supportsAvif = false;
            if (!source && selected === img.src) {
                failed.add(selected + '.avif');
                fallbackTier(selected + '.avif');
            } else if (selected.endsWith('.avif')) decoded.add(selected);
            // Hand the already decoded candidate to the vendor, which otherwise clones the fallback.
            img.src = selected;
            img.removeAttribute('onerror');
            anchor.querySelector('[data-eg-pdp-original]')?.remove();
            picture.replaceWith(img);
            prepareSelectors();
            anchor.dataset.image = selected;
            anchor.classList.add('MagicZoomPlus');
            if (window.MagicZoom && document.jAddEvent) document.jAddEvent('domready', function () {
                setTimeout(() => {
                    if (anchor.isConnected && !MagicZoom.running(anchor)) MagicZoom.start(anchor);
                }, 0);
            }, 100);
        }
        if (img.complete && img.naturalWidth) useSelectedImage();
        else {
            anchor.classList.remove('MagicZoomPlus');
            img.addEventListener('load', useSelectedImage, {once: true});
            prepareSelectors();
        }
    } else prepareSelectors();

    function searchImageFailed(url) {
        if (url && article.test(url.slice(0, -5))) failed.add(url);
    }

    function atSize(url, size) {
        return article.test(url) ? url.replace(/\/(?:preview|secondPreview|middle|full)\//, '/' + size + '/') : url;
    }

    return {avif, preferred, recover, searchImageFailed, atSize, displaySource};
})();

// MagicZoom 5 uses the same small-image slot for the closed photo and for expanded
// thumbnails. Reconfigure the existing instance at the dialog boundary, using its public API.
O46Core.galleryDialog = (function () {
    const sessions = new WeakMap();
    let callbacksBound = false;

    function select(anchor, link) {
        const photo = O46Core.articlePhoto;
        anchor.href = link.href;
        anchor.dataset.zoomImage = photo.preferred(link.dataset.zoomImage || link.href);
        anchor.dataset.image = photo.preferred(link.dataset.image);
        const img = anchor.querySelector('img');
        img.removeAttribute('srcset');
        img.src = anchor.dataset.image;
    }

    function cancel(anchor) {
        const state = sessions.get(anchor);
        if (!state) return;
        sessions.delete(anchor);
        clearTimeout(state.timer);
        state.observer?.disconnect();
        anchor.setAttribute('data-options', state.options);
        state.middle.forEach((url, link) => {
            const middle = link.dataset.middle;
            const source = middle ? O46Core.articlePhoto.displaySource(anchor, middle, link.href,
                link.dataset.photoWidth, link.dataset.photoHeight) : url;
            link.dataset.image = O46Core.articlePhoto.preferred(source);
        });
    }

    function restore(anchor, state) {
        if (sessions.get(anchor) !== state) return;
        const current = state.links.find(link => link.classList.contains('mz-thumb-selected')) || state.selected;
        cancel(anchor);
        if (!current.isConnected || !anchor.isConnected || anchor.closest('[aria-hidden="true"]')) return;
        MagicZoom.stop(anchor);
        select(anchor, current);
        MagicZoom.start(anchor);
    }

    function show(anchor, zoom) {
        const state = sessions.get(anchor);
        if (!state) return zoom.expand(anchor);
        if (state.opening) return;
        // A thumbnail fallback can finish while the native instance is starting.
        // Consume its updated URLs before MagicZoom snapshots the dialog thumbnails.
        const photo = O46Core.articlePhoto;
        if (state.links.some(link => photo.preferred(link.dataset.image) !== link.dataset.image ||
                photo.preferred(link.dataset.zoomImage) !== link.dataset.zoomImage)) {
            restart(anchor, state, state.selected);
            return;
        }
        state.opening = true;
        const figure = anchor.querySelector('.mz-figure');
        if (figure && !figure.classList.contains('mz-ready')) {
            state.observer = new MutationObserver(() => {
                if (!figure.classList.contains('mz-ready')) return;
                state.observer.disconnect();
                if (sessions.get(anchor) === state && !state.expanded) zoom.expand(anchor);
            });
            state.observer.observe(figure, {attributes: true, attributeFilter: ['class']});
        }
        zoom.expand(anchor);
    }

    function bind(zoom) {
        if (callbacksBound) return;
        callbacksBound = true;
        zoom.registerCallback('onZoomReady', function (id) {
            const anchor = document.getElementById(id);
            const state = sessions.get(anchor);
            if (state?.autoOpen) setTimeout(() => { if (sessions.get(anchor) === state) show(anchor, zoom); }, 0);
        });
        zoom.registerCallback('onExpandOpen', function (id) {
            const state = sessions.get(document.getElementById(id));
            if (!state) return;
            state.expanded = true;
            clearTimeout(state.timer);
            state.observer?.disconnect();
            // The vendor starts loading these img elements while detached. A fast error can
            // predate attachment, so also recover completed failures when it opens the dialog.
            document.querySelectorAll('.mz-expand .magic-thumb img').forEach(img => {
                if (img.complete && !img.naturalWidth) O46Core.articlePhoto.recover(img);
            });
        });
        zoom.registerCallback('onExpandClose', function (id) {
            const anchor = document.getElementById(id);
            const state = sessions.get(anchor);
            if (state?.expanded) {
                state.expanded = false;
                setTimeout(() => {
                    if (sessions.get(anchor) !== state) return;
                    if (!state.retry) return restore(anchor, state);
                    const selected = state.retry;
                    state.retry = null;
                    restart(anchor, state, selected);
                }, 0);
            }
        });
    }

    function prepare(anchor, zoom, links, selected, autoOpen) {
        bind(zoom);
        const middle = new Map(links.map(link => [link, link.dataset.image]));
        const state = {links, selected, middle, autoOpen, options: anchor.getAttribute('data-options') || ''};
        sessions.set(anchor, state);
        links.forEach(link => {
            link.dataset.zoomImage = O46Core.articlePhoto.preferred(link.dataset.zoomImage || link.href);
            const thumb = link.querySelector('img')?.dataset.src;
            if (thumb) link.dataset.image = O46Core.articlePhoto.preferred(thumb);
        });
        select(anchor, selected);
        anchor.setAttribute('data-options', state.options.replace(/\bexpand\s*:\s*off\b/i, 'expand: window'));
        state.timer = setTimeout(() => restore(anchor, state), 15000);
    }

    function linksFor(anchor) {
        return Array.from(anchor.closest('article')?.querySelectorAll('.single-prev-images a') || [])
            .filter(link => link.getAttribute('rel') === 'zoom-id:' + anchor.id && link.dataset.image);
    }

    function open(anchor, zoom) {
        if (sessions.has(anchor)) return true;
        const links = linksFor(anchor);
        if (!links.length) return false;
        const selected = links.find(link => link.classList.contains('mz-thumb-selected')) || links[0];
        zoom.stop(anchor);
        prepare(anchor, zoom, links, selected, true);
        zoom.start(anchor);
        return true;
    }

    // The full page also lets visitors tap or activate the main image directly.
    const main = document.querySelector('.eg-item-gallery a.eg-pdp-photo');
    if (main && linksFor(main).length) {
        const frame = main.closest('.eg-gallery-frame');
        if (frame && window.ResizeObserver && frame.querySelector('[data-o46-pdp-picture], noscript')) {
            // ResizeObserver handles constrained layouts. Browser zoom or a display
            // change can also change the device-pixel ratio at the same CSS width.
            function refreshResolution() {
                if (sessions.has(main) || !window.MagicZoom?.running?.(main)) return;
                const links = linksFor(main).filter(link => link.dataset.middle);
                const active = links.find(link => link.classList.contains('mz-thumb-selected')) || links[0];
                if (!active) return;
                let changed = false;
                for (const link of links) {
                    const chosen = O46Core.articlePhoto.preferred(O46Core.articlePhoto.displaySource(main,
                        link.dataset.middle, link.href, link.dataset.photoWidth, link.dataset.photoHeight));
                    if (chosen === link.dataset.image) continue;
                    link.dataset.image = chosen;
                    changed = true;
                }
                if (!changed) return;
                MagicZoom.stop(main);
                select(main, active);
                MagicZoom.start(main);
            }
            new ResizeObserver(refreshResolution).observe(frame);
            function watchDensity() {
                const density = matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
                density.addEventListener?.('change', function () {
                    refreshResolution();
                    watchDensity();
                }, {once: true});
            }
            watchDensity();
        }
        main.setAttribute('data-options', main.getAttribute('data-options') + '; expand: off;');
        // MagicZoom consumes touchend and suppresses the subsequent native click.
        // Leave swipes, pinches, scrolling and long presses to the browser/vendor.
        let tap;
        main.addEventListener('pointerdown', event => {
            tap = event.pointerType === 'touch' && event.isPrimary
                ? {id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp} : null;
        }, true);
        main.addEventListener('pointercancel', () => { tap = null; }, true);
        main.addEventListener('pointerup', event => {
            const start = tap;
            tap = null;
            if (start?.id === event.pointerId && event.timeStamp - start.time < 500 &&
                Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8 && window.MagicZoom) {
                setTimeout(() => { if (main.isConnected) open(main, window.MagicZoom); }, 0);
            }
        }, true);
        main.addEventListener('click', event => {
            if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !window.MagicZoom) return;
            if (open(main, window.MagicZoom)) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, true);
    }
    function restart(anchor, state, selected) {
        state.observer?.disconnect();
        state.opening = false;
        state.autoOpen = true;
        state.selected = selected;
        MagicZoom.stop(anchor);
        state.links.forEach(link => {
            link.dataset.image = O46Core.articlePhoto.preferred(link.dataset.image);
            link.dataset.zoomImage = O46Core.articlePhoto.preferred(link.dataset.zoomImage);
        });
        select(anchor, selected);
        MagicZoom.start(anchor);
    }

    function reopen(anchor, state, selected) {
        if (state.retry) return;
        state.retry = selected;
        // Closing during the native slide transition is ignored. Retry only while
        // this failed slide owns the dialog, then rebuild at the requested photo.
        const deadline = performance.now() + 2000;
        function closeFailedSlide() {
            if (sessions.get(anchor) !== state || !state.retry || !state.expanded) return;
            if (performance.now() > deadline) {
                state.retry = null;
                MagicZoom.update(anchor, O46Core.articlePhoto.preferred(selected.dataset.zoomImage), O46Core.articlePhoto.preferred(selected.dataset.image));
                return;
            }
            MagicZoom.close(anchor);
            if (state.expanded) state.timer = setTimeout(closeFailedSlide, 100);
        }
        setTimeout(closeFailedSlide, 0);
    }

    function thumbnailFailed(url) {
        for (const id of ['ItemImgZoom', 'ItemImgZoom2']) {
            const anchor = document.getElementById(id);
            const state = sessions.get(anchor);
            if (!state?.expanded || !state.links.some(link => link.dataset.image === url)) continue;
            const active = state.links.find(link => link.classList.contains('mz-thumb-selected')) || state.selected;
            reopen(anchor, state, active);
        }
    }

    function retryOpening(url) {
        for (const id of ['ItemImgZoom', 'ItemImgZoom2']) {
            const anchor = document.getElementById(id);
            const state = sessions.get(anchor);
            if (!state?.opening) continue;
            const selected = state.links.find(link => link.dataset.zoomImage === url);
            if (!selected) continue;
            // Do not let the instance copy an already failed Full URL into more images.
            // Inside an open dialog let the vendor settle the failed switch before closing.
            if (state.expanded) {
                reopen(anchor, state, selected);
                return 'settle';
            }
            setTimeout(() => { if (sessions.get(anchor) === state) restart(anchor, state, selected); }, 0);
            return true;
        }
        return false;
    }

    return {open, prepare, show, cancel, linksFor, retryOpening, thumbnailFailed};
})();

O46Core.ensureMagicZoom = function () {
    if (O46Core.zoomPromise) return O46Core.zoomPromise;
    if (window.MagicZoom) return new Promise(function (resolve) {
        if (document.jAddEvent) document.jAddEvent('domready', function () { setTimeout(function () { resolve(window.MagicZoom); }, 0); }, 100);
        else resolve(window.MagicZoom);
    });
    O46Core.zoomPromise = new Promise(function (resolve, reject) {
        var script = document.querySelector('script[data-eg-magiczoom]');
        var created = !script;
        if (!script) {
            script = document.createElement('script');
            script.setAttribute('data-eg-magiczoom', '');
            script.src = O46Core.magicZoomUrl;
        }
        var timer;
        function finish(error) {
            clearTimeout(timer);
            script.removeEventListener('load', loaded);
            script.removeEventListener('error', failed);
            if (error) {
                script.remove();
                reject(error);
            } else resolve(window.MagicZoom);
        }
        function loaded() {
            if (!window.MagicZoom || !document.jAddEvent) return finish(new Error('MagicZoom did not initialize'));
            // The shipped vendor schedules its own domready initialization even
            // when loaded after window.load. Its script load event is too early.
            document.jAddEvent('domready', function () {
                setTimeout(function () { finish(null); }, 0);
            }, 100);
        }
        function failed() { finish(new Error('MagicZoom could not be loaded')); }
        script.addEventListener('load', loaded);
        script.addEventListener('error', failed);
        timer = setTimeout(failed, 15000);
        if (created) {
            if (!O46Core.magicZoomUrl) failed();
            else document.head.appendChild(script);
        }
    }).catch(function (error) {
        O46Core.zoomPromise = null; // A later interaction may retry a failed download.
        throw error;
    });
    return O46Core.zoomPromise;
};

O46Core.startInitialGallery = function () {
    // Stored content can contain a gallery outside a PDP. Keep that extension
    // boundary working without downloading zoom on pages that have no gallery.
    if (document.querySelector('script[data-eg-magiczoom]') || !document.querySelector('.MagicZoom, .MagicZoomPlus')) return;
    O46Core.ensureMagicZoom().catch(function (error) {
        // The original image link remains usable if the optional asset fails.
        console.warn('Gallery zoom unavailable; image links remain available.', error);
    });
};

O46Core.openQuickview = function (trigger, bindDelay) {
    var view = O46Core.quickview;
    if (!view) {
        var modal = $('.modal-cross');
        var opener;
        view = O46Core.quickview = { phase: 'hidden', current: null, reads: Object.create(null) };
        view.apply = function () {
            // Bootstrap ignores show/hide during transitions. Reconcile only
            // after its public completion events, including backdrop cleanup.
            if (view.phase === 'opening' || view.phase === 'closing') return;
            var request = view.current;
            if (!request) {
                if (view.phase === 'shown') modal.modal('hide');
                return;
            }
            if (!request.html || request.rendered) return;
            request.rendered = true;
            opener = request.trigger;
            $('.modal-cross .modal-body').html(request.html);
            MagicZoom.start();
            modal.modal('show', opener);
            setTimeout(function () {
                if (view.current === request) eGuardians.events.bindEvents('.modal-cross [data-eg-event]');
            }, request.bindDelay);
        };
        function cancel() { view.current = null; }
        modal.on('show.bs.modal.o46Quickview', function () { view.phase = 'opening'; })
            .on('shown.bs.modal.o46Quickview', function () { view.phase = 'shown'; view.apply(); })
            .on('hide.bs.modal.o46Quickview', function () { view.phase = 'closing'; cancel(); })
            .on('hidden.bs.modal.o46Quickview', function () {
                view.phase = 'hidden';
                if (!view.current && opener && opener.isConnected &&
                    (document.activeElement === document.body || this.contains(document.activeElement))) {
                    opener.focus({ preventScroll: true });
                }
                opener = null;
                view.apply();
            })
            // A dismiss click during opening is ignored by Bootstrap too.
            // Remember it even when no hide event is emitted; shown will hide.
            .on('click.o46Quickview', '[data-dismiss="modal"]', cancel)
            .on('click.o46Quickview', function (event) {
                if (event.target === this && view.phase === 'opening') cancel();
            });
        $(document).on('keydown.o46Quickview', function (event) {
            if (event.which === 27 && (view.phase === 'opening' || view.phase === 'hidden')) cancel();
        });
    }
    var url = new URL($(trigger).data('href'), window.location.href);
    url.searchParams.set('quickViewItem', 'true');
    if (view.current && view.current.url === url.href) return false;
    var request = view.current = { url: url.href, bindDelay: bindDelay, trigger: trigger };
    // Share only in-flight reads, including a close/reopen before the response.
    // Completed HTML is not cached across openings or language changes.
    var html = view.reads[url.href];
    if (!html) {
        html = view.reads[url.href] = new Promise(function (resolve, reject) {
            // Backend-rendered HTML gets the same budget as the variation batch.
            // Ready assets must not leave a stalled read waiting indefinitely.
            eGuardians.apiservice.get(url.href, '', function (response) {
                if (typeof response === 'string' && response.trim()) resolve(response);
                else reject(new Error('Quickview response is empty or invalid'));
            }, 'html', 30000);
        });
        var forget = function () { delete view.reads[url.href]; };
        html.then(forget, forget);
    }
    Promise.all([html, O46Core.ensureMagicZoom(), window.o46SelectArticleAvif?.()]).then(function (results) {
        if (view.current !== request) return;
        request.html = results[0];
        view.apply();
    }).catch(function (error) {
        if (view.current !== request) return;
        view.current = null;
        console.warn('Quickview unavailable; opening the product page.', error);
        // Keep the product reachable after a failed asset or HTML request.
        url.searchParams.delete('quickViewItem');
        window.location.assign(url.href);
    });
    return false;
};

// Shared gallery update for the standard variation selector.
(function () {
  function pickImages(images) {
    if (!images) return [];

    var arr = (images.variation && images.variation.length)
      ? images.variation
      : (images.all && images.all.length ? images.all : []);

    if (!arr || !arr.length) return [];

    var out = [];
    var seen = new Set();

    for (var i = 0; i < arr.length; i++) {
      var im = arr[i];
      var full = im && (im.url || im.urlLarge || im.urlMiddle || im.urlPreview);
      if (!full || seen.has(full)) continue;
      seen.add(full);
      out.push({
        url: full,
        urlMiddle: im.urlMiddle || O46Core.articlePhoto.atSize(full, "middle"),
        width: im.width, height: im.height,
        urlPreview: im.urlPreview || im.urlMiddle || im.url || null,
        urlSecondPreview: im.urlSecondPreview || null,
        position: (typeof im.position === "number") ? im.position : 9999
      });
    }

    out.sort(function (a, b) {
      return a.position - b.position;
    });

    return out;
  }
  function escapeHtml(s) {
    s = (s == null) ? "" : String(s);

    return s.replace(/[&<>"']/g, function (ch) {
      return ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[ch];
    });
  }

  function getProductTitleForGallery(article) {
    var scope = article && article.closest("article");
    var h1 = (scope || document).querySelector("h1");
    var t2 = (h1 && h1.textContent) ? h1.textContent : document.title;
    return String(t2 || "").trim();
  }

  function normalizeThumbUrl(u) {
    u = (u == null) ? "" : String(u);

    if (u.indexOf("/preview/") > -1) {
      u = u.replace("/preview/", "/secondPreview/");
    }

    return u;
  }

  function ensureZoomAnchor(zoomId) {
    var a = document.getElementById(zoomId);
    if (!a) return null;

    if (!a.id) a.id = zoomId;

    if (a.classList && !a.classList.contains("MagicZoom")) {
      a.classList.add("MagicZoom");
    }

    return a;
  }

  function setMainImageNow(zoomId, full, middle, title) {
    var a = ensureZoomAnchor(zoomId);
    if (!a) return;

    a.setAttribute("href", full);
    a.setAttribute("title", title || "");
    a.setAttribute("data-image", O46Core.articlePhoto.preferred(middle));
    a.setAttribute("data-zoom-image", O46Core.articlePhoto.preferred(full));

    var img = a.querySelector("img");

    if (img) {
      const picture = img.closest("picture[data-o46-pdp-picture]");
      if (picture) picture.replaceWith(img);
      img.removeAttribute("srcset");
      img.setAttribute("src", O46Core.articlePhoto.preferred(middle));
      img.setAttribute("alt", title || "");
      img.setAttribute("title", title || "");
    }
  }

  function updateMagicZoomWithGallery(article, zoomId, images) {
    if (!zoomId || !images || !images.length) return;
    if (!document.getElementById(zoomId)) return;
    if (!window.MagicZoom) return;

    var a = ensureZoomAnchor(zoomId);
    if (!a) return;

    var first = images[0] || null;
    if (!first) return;

    var firstFull = first.url || first.urlLarge || first.urlMiddle || first.urlPreview || null;
    var firstMiddle = first.urlMiddle || first.url || first.urlLarge || first.urlPreview || null;

    if (!firstFull || !firstMiddle) return;
    firstMiddle = O46Core.articlePhoto.displaySource(a, firstMiddle, firstFull, first.width, first.height);

    var scope = article.closest("article") || document;
    var prev = scope.querySelector(".single-prev-images");
    var hidden = !!prev?.closest('[aria-hidden="true"]');

    // Dispose selector handlers before replacing their elements.
    O46Core.galleryDialog.cancel(a);
    MagicZoom.stop(zoomId);

    var ttl = getProductTitleForGallery(article);
    var ttlEsc = escapeHtml(ttl);

    if (prev) {
      var html = "";

      for (var i = 0; i < images.length; i++) {
        var im = images[i];
        if (!im) continue;

        var full = im.url || im.urlLarge || im.urlMiddle || im.urlPreview || null;
        var mid = im.urlMiddle || im.url || im.urlLarge || im.urlPreview || null;
        var th = im.urlSecondPreview || im.urlPreview || im.urlMiddle || im.url || im.urlLarge || null;

        if (!full || !mid || !th) continue;
        var display = O46Core.articlePhoto.displaySource(a, mid, full, im.width, im.height);

        th = normalizeThumbUrl(th);
        th = O46Core.articlePhoto.atSize(th, "secondPreview");

        var cls = "white-bg mz-thumb" + (i === 0 ? " mz-thumb-selected" : "");

        html += '<a href="' + escapeHtml(full) + '" data-zoom-image="' + escapeHtml(O46Core.articlePhoto.preferred(full)) + '" rel="zoom-id:' + escapeHtml(zoomId) + '" data-image="' + escapeHtml(O46Core.articlePhoto.preferred(display)) + '" data-middle="' + escapeHtml(mid) + '" data-photo-width="' + (Number(im.width) || 0) + '" data-photo-height="' + (Number(im.height) || 0) + '" title="' + ttlEsc + '" data-stepindex="' + String(i) + '" class="' + cls + '">'
          + '<img data-src="' + escapeHtml(O46Core.articlePhoto.preferred(th)) + '" alt="' + ttlEsc + '" title="' + ttlEsc + '" class="' + (hidden ? '' : 'lozad') + '" width="100%" height="100%" />'
          + "</a>";
      }

      if (html) {
        prev.innerHTML = html;
        if (!hidden) window.eGuardians?.events?.lazyObserver?.observe();
      }
      if (hidden) {
        prev.querySelectorAll("a").forEach(function (selector) { selector.tabIndex = -1; });
      }
    }

    var frame = a.closest(".eg-gallery-frame");
    if (frame) frame.dataset.egGalleryCount = String(images.length);
    setMainImageNow(zoomId, firstFull, firstMiddle, ttl);

    MagicZoom.start(zoomId);
  }
  O46Core.setVariationGallery = function (article, images) {
    var anchor = article.querySelector(".eg-gallery-frame .eg-pdp-photo, .eg-gallery-frame .MagicZoom, .eg-gallery-frame .MagicZoomPlus");
    if (anchor) updateMagicZoomWithGallery(article, anchor.id, pickImages(images));
  };
})();
