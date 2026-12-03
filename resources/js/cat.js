var tseElem =  document.getElementById('isVueView');

O46Core.vendors.call(window);
var eGuardians = (function(eGuardians) {

  // Constructor
  function eGuardians() {
    this.initialize();
  }
eGuardians.initialize = function () {
    // 🛡 quickViewItem-Fallback für kaputte URLs
    try {
        if (typeof URLSearchParams !== 'undefined' && typeof URL !== 'undefined') {
            const url = new URL(window.location.href);
            const params = url.searchParams;
            const isQuickView = params.get('quickViewItem') === 'true';
            const isExpectedContext = document.querySelector('.category-product-list');

            if (isQuickView && !isExpectedContext) {
                params.delete('quickViewItem');
                const cleanUrl = url.origin + url.pathname + (params.toString() ? '?' + params.toString() : '');
                window.location.replace(cleanUrl);
                return; // Kein weiterer Init!
            }
        }
    } catch (err) {
        console.warn('[Failsafe] quickViewItem-Check fehlgeschlagen:', err);
    }

    // 🔁 Event-Bindings aktivieren
    this.events.bindEvents();
};

  eGuardians.events = new function() {
        this.observeLazyImages = function (items) {
            if (!items || !this.lazyObserver) {
                if (this.lazyObserver?.observer) this.lazyObserver.observer.disconnect();
                this.lazyObserver = lozad();
                this.lazyObserver.observe();
                return;
            }
            const lazy = this.lazyObserver;
            function observe(element) {
                const placeholder = element.getAttribute('data-placeholder-background');
                if (placeholder) element.style.background = placeholder;
                if (element.getAttribute('data-loaded') === 'true') return;
                if (lazy.observer) lazy.observer.observe(element);
                else lazy.triggerLoad(element);
            }
            for (const item of items) {
                if (item.matches('.lozad')) observe(item);
                item.querySelectorAll('.lozad').forEach(observe);
            }
        };
        this.bindEvents = function(bindWrapper){
           
            bindWrapper = bindWrapper || '[data-eg-event]';
            eGuardians.events.observeLazyImages();
            
            $(bindWrapper).each(function(){
                var target = this;
                if($(this).attr('data-eg-target')){
                    target = $(this).data('eg-target');
                }
                $(target).unbind($(this).data('eg-event'));
                  if($(this).data('eg-event')=="load"){
                      var extecuteFunction = eGuardians.events[$(this).data('eg-handler')];
                      if (!!extecuteFunction && typeof extecuteFunction == "function" ){
                          extecuteFunction(this);
                      }else{
                          console.error("Undefined function "+$(this).data('eg-handler'))
                      }
                  }else{
              
                      $(target).on($(this).data('eg-event'), function(event){
                          event.stopPropagation();
                          event.preventDefault();
                          var extecuteFunction = eGuardians.events[$(this).data('eg-handler')];

                          if (!!extecuteFunction && typeof extecuteFunction == "function" ){
                              extecuteFunction(this);
                          }else{
                              console.error("Undefined function "+$(this).data('eg-handler'))
                          }
                      });
                  }
            });
           
        }
this.addItemToBasket = function (_this) {
    const $btn = $(_this);

    if ($btn.hasClass('inBasketBtnDisabled')) {
        $('.attribute-box').each(function () {
            if ($(this).find('li[data-selected]').length === 0) {
                $(this).addClass('errorVariationSelect');
            }
        });
        return;
    }

    const $item = $btn.closest('[data-item]');
    const variationId = $item.attr('data-eg-active-variation');
    const $qtyInput = $item.find('[data-item-quantity]');
    const quantity = parseInt($qtyInput.val(), 10);

    eGuardians.helper.btnShowLoader(_this);

    const opening = O46Core.quickview?.current;
    eGuardians.basket.addItem(variationId, quantity, function (response, errorCode) {
        if (errorCode != null) {
            eGuardians.ui.message.error.show({
                message: messageServiceTranslations[errorCode] || messageServiceTranslations[0],
                insertElement: '.item-actions-wrap'
            });
            eGuardians.helper.btnHideLoader(_this);
            return;
        }

        O46Core.confirmBasketAdd(_this, opening);

        eGuardians.helper.btnHideLoader(_this);
    });
};


        this.initVariation = function(_this){
            eGuardians.item.variations.init(_this);

        };
        this.openBasket = function(){
            console.log('open wh')
        };
        this.tgClass = O46Core.mobilePanels.toggle;
        this.closeBackdrop = O46Core.mobilePanels.closeBackdrop;
        this.ddownOpen = function(_this){
            $(_this).closest('.eg-ddown').addClass('ddown-open')
        };
        this.ddownBack = function(_this){
            $(_this).closest('.eg-ddown').removeClass('ddown-open')
        };
        this.modalContent = function(_this){
            eGuardians.ui.modal.modalRestContent($(_this).data('eg-href'),$(_this).data('eg-params'),$(_this).data('eg-title'),$(_this).data('eg-type'),
                _this.hasAttribute('data-eg-language-switch') ? _this.getAttribute('data-eg-language-unavailable') : undefined);
        };
        this.openBasketPreview = function(_this){
            eGuardians.basket.openBasketPreview()
        };
        this.initBasketPreview = function() {}; // Legacy header binding.
        this.closeBasketPreview = function(_this){
      
            eGuardians.basket.closeBasketPreview();

        }
this.initShopData = function () { return O46Core.basketHeader.start(); };
        this.initCustomerLoggedStatus = function(){
            eGuardians.apiservice.get('/rest/io/customer/', '', function(response){
                if(response.data!="null" && response.data!=null){
                   $('.btn-login-open').addClass('isLoggedIn')
                   $('.loggedInName').html(response.data.firstName);
                }
                
            });
            
        }
// Globale Initialisierung
let lastFacetParams = '';
const facetDebounceDelay = 300;
let currentFacetRequest = null;
let isFacetLoading = false;
let facetRequestToken = 0;
let pendingFacetTimeout = null;

const lang = $('html').attr('lang') || 'de';
const facetTexts = {
  de: {
    loading: 'Produkte werden geladen…',
    result: count => `${count} Produkte anzeigen`
  },
  en: {
    loading: 'Loading products…',
    result: count => `Show ${count} products`
  },
  fr: {
    loading: 'Chargement des produits…',
    result: count => `Afficher ${count} produits`
  },
  it: {
    loading: 'Caricamento dei prodotti…',
    result: count => `Mostra ${count} prodotti`
  },
  es: {
    loading: 'Cargando productos…',
    result: count => `Mostrar ${count} productos`
  }
};


function setButtonLoading($btn, token) {
  if ($btn.length) {
    $btn.removeClass('display-none').css('display', 'inline-block');
    $btn
      .addClass('btn-load')
      .prop('disabled', true)
      .data('eg-targeturl', null)
      .attr('data-token', token)
      .html('<span data-state="loading">' + (facetTexts[lang]?.loading || facetTexts.de.loading) + '</span>');
  }
}

function setButtonDone($btn, token, count) {
  if ($btn.length && $btn.attr('data-token') == token) {
    $btn.removeClass('display-none').css('display', 'inline-block');
    $btn
      .removeClass('btn-load')
      .prop('disabled', !$btn.data('eg-targeturl'))
      .html('<span>' + (facetTexts[lang]?.result(count) || facetTexts.de.result(count)) + '</span>');
  }
}

$(document).off('click', '[data-eg-btnfilter]').on('click', '[data-eg-btnfilter]', function () {
  if (!window.isFacetLoading) {
    const target = $(this).data('eg-targeturl');
    if (target) document.location.href = target;
  }
});

const debounce = (func, delay) => {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      pendingFacetTimeout = null;
      func.apply(this, args);
    }, delay);
    pendingFacetTimeout = timer;
  };
};

this.facetFilter = debounce(function (_this) {
  const $facetsContainer = $('[data-eg-facets]');
  const $checkedInputs = $facetsContainer.find('input:checked');
  let facetIdParams = $checkedInputs.map(function () {
    return $(this).data('eg-facetvalueid');
  }).get().join(',');

  let priceMin = isNaN($('.facet-input-price-min').val()) ? 0 : $('.facet-input-price-min').val();
  let priceMax = isNaN($('.facet-input-price-max').val()) ? 0 : $('.facet-input-price-max').val();

  if ($(_this).hasClass('facet-remove-price')) {
    priceMin = 0;
    priceMax = 0;
    $('.facet-input-price-min, .facet-input-price-max').val('');
  }

  const searchText = $facetsContainer.attr('data-eg-searchstring') ?? '';
  const searchParams = {
    query: searchText,
    facets: facetIdParams,
    priceMin: priceMin,
    priceMax: priceMax,
    categoryId: $facetsContainer.data('eg-catid')
  };

  const currentParams = JSON.stringify(searchParams);
  if (currentParams === lastFacetParams && isFacetLoading) return;
  lastFacetParams = currentParams;

  facetRequestToken++;
  const myToken = facetRequestToken;
  isFacetLoading = true;

  const $btnTop = $('.btnfilter-mobile-top');
  const $btnBottom = $('.btnfilter-mobile-bottom');
  const $btnDesktop = $('.btnfilter-desktop');

  setButtonLoading($btnTop, myToken);
  setButtonLoading($btnBottom, myToken);
  setButtonLoading($btnDesktop, myToken);

  $(_this).closest('.eg-dropdown-content').addClass('isLoading');
  $('.forRemove').remove();

  if (currentFacetRequest && currentFacetRequest.readyState !== 4) {
    currentFacetRequest.abort();
  }

  currentFacetRequest = $.ajax({
    url: '/rest/io/facet/',
    method: 'GET',
    data: searchParams,
    dataType: 'json',
    success: function (response) {
      if (myToken !== facetRequestToken) return;

      $('.ffix li').attr('data-eg-facet-itemcount', 0);
      $('.ffix .chk-count').html(0);

      response.data.facets.forEach(facetGroup => {
        facetGroup.values.forEach(facetValue => {
          const $facetLi = $('#facet-item-' + facetValue.id).closest('li');
          $facetLi.attr('data-eg-facet-itemcount', facetValue.count);
          $facetLi.find('.chk-count').html(facetValue.count);
        });
      });

      const productCount = response.data.itemList.total;
      const urlParam = {};
      if (priceMin > 0 || priceMax > 0) {
        urlParam["priceMin"] = priceMin;
        urlParam["priceMax"] = priceMax;
      }

      const queryString = searchText.trim();
      if (queryString) {
        urlParam["query"] = queryString;
      }

      if ($checkedInputs.length > 0) {
        urlParam["facets"] = facetIdParams;
      }

      const $sort = $('.eg-dropdown-sort');
      if ($sort.data('eg-activesorting') !== $sort.data('eg-defaultsorting')) {
        urlParam["sorting"] = $sort.data('eg-activesorting');
      }

      const targetSearchUrl = $.param(urlParam) !== "" ? window.location.pathname + '?' + $.param(urlParam) : window.location.pathname;

      $btnTop.data('eg-targeturl', targetSearchUrl);
      $btnBottom.data('eg-targeturl', targetSearchUrl);
      $btnDesktop.data('eg-targeturl', targetSearchUrl);

      currentFacetRequest = null;
      isFacetLoading = false;

      if (myToken === facetRequestToken && pendingFacetTimeout === null) {
        setButtonDone($btnTop, myToken, productCount);
        setButtonDone($btnBottom, myToken, productCount);
        setButtonDone($btnDesktop, myToken, productCount);
      }

      $(_this).closest('.eg-dropdown-content').removeClass('isLoading');

      if ($(_this).hasClass('pricefilter')) {
        document.location.href = targetSearchUrl;
      }
    },
    error: function () {
      if (myToken !== facetRequestToken) return;

      currentFacetRequest = null;
      isFacetLoading = false;

      setButtonDone($('.btnfilter-mobile-top'), myToken, 0);
      setButtonDone($('.btnfilter-mobile-bottom'), myToken, 0);
      setButtonDone($('.btnfilter-desktop'), myToken, 0);

      $(_this).closest('.eg-dropdown-content').removeClass('isLoading');
    }
  });
}, facetDebounceDelay);

        this.loginUser = function(button) { return eGuardians.user.loginUser(button); }
        this.logoutUser = function(button) { return eGuardians.user.logoutUser(button); }
        this.pwdResetUser = function(_this){
            var searchParams = {
                email: $('#pwd-reset-mail').val()
            }
            
            if(eGuardians.validator.checkInputs($('.pwdreset-form input'))){
                eGuardians.helper.btnShowLoader(_this);
                eGuardians.apiservice.post('/rest/io/customer/password_reset/', searchParams, function(response){
                    eGuardians.helper.btnHideLoader(_this);
                    if(response.data==true){
                      eGuardians.ui.message.success.show({
                        'message'        : messageServiceTranslations["successpwdreset"],
                        'insertElement'  : '.pwd-reset-action',
                        'customClass'    : 'alert-login'
                      })  
                    }else{
                        eGuardians.ui.message.error.show({
                            'message'        : messageServiceTranslations["failedpwdreset"],
                            'insertElement'  : '.pwd-reset-action',
                            'customClass'    : 'alert-login'
                        })
                    }
              
                });
            }
        }
        this.openDropDown = function(_this){
            $('.eg-dropdown.isOpen').not($(_this).parents('.eg-dropdown')).removeClass('isOpen');
            $(_this).parents('.eg-dropdown').toggleClass('isOpen');
        }
       
        this.initCatItemEvents = function(){
            
            $('.eg-dropdown-value').click(function(){
                $(this).parents('.eg-dropdown').toggleClass('isOpen');
            });
            $('.eg-dropdown-sort li span').click(function(){
                $('.eg-dropdown-sort').find('.eg-dropdown-value .sort-val').html($(this).html());
                $('.eg-dropdown-sort').removeClass('isOpen');
                document.location.href = $(this).data('eg-href');
            });
            $('body').on('click', '.facet-remove-btn', function(){
                $(this).addClass('forRemove');
            });
        }
        this.initLiveSearch = O46Core.initLiveSearch
  };
  
  return eGuardians;

})();
/**
 * @module Helper
 */
(function () {
    eGuardians.helper = new function () {
        this.sort_li = function(a, b){
            return ($(b).data('eg-index')) < ($(a).data('eg-index')) ? 1 : -1;  
        }
    };
})(eGuardians);
/**
 * @module API Service
 */
O46Core.apiservice.call(window);

/**
 * @module Item
 */
O46Core.item.call(window);
/**
 * @module UI
 */
O46Core.ui.call(window, 5000);
/**
 * @module Basket
 */
O46Core.basket.call(window);

/**
 * @module User
 */
O46Core.user.call(window);
/**
 * @module Validator
 */
O46Core.validator.call(window);
/**
 * @module Helper
 */
O46Core.helper.call(window);
 // return eGuardians = new eGuardians();

/** CUSTOM JS */
var loadJS = function(url, implementationCode, location){
    //url is URL of external file, implementationCode is the code
    //to be called from the file, location is the location to 
    //insert the <script> element
    var scriptTag = document.createElement('script');
    scriptTag.src = url;

    scriptTag.onload = implementationCode;
    scriptTag.onreadystatechange = implementationCode;

    location.appendChild(scriptTag);
};                                                                                               

$(document).on('click', '.related-search button', function(event){   
    if($(this).hasClass('directlink')){
        document.location.href = $(this).data('searchtxt');
    }else{
        document.location.href= "/search/?query="+$(this).data('searchtxt');
    }
});
$(document).on('click', '.mobile-magic .top-menu > .eg-ddown > a', function(event){ 
    $('.top-menu > .eg-ddown').not($(this).closest('.eg-ddown')).removeClass('isOpen');
    if($(window).width()>=992 && !$(this).closest('.eg-ddown').hasClass('isOpen')){
        $(this).closest('.eg-ddown').addClass('isOpen');
        return false;
    }
    
});

$(document).on('click touchend', '.menuShowAll', function(e){   
    e.stopPropagation(); 
    e.preventDefault();
    document.location.href = $(this).closest('.eg-ddown').find('a').first().attr('href');
});

$('body :not(.checkout) [data-toggle="tooltip"]').tooltip();



O46Core.lazyImages.call(window);


/* Preserve galleries from stored content as well as PDPs and Quickviews. */
O46Core.startInitialGallery();

// Global outside click: bind once, independently of refreshed Quickview elements.
$(document).mouseup(function(e) {
    var container = $(".eg-dropdown").not(".cat-facet");
    if (!container.is(e.target) && container.has(e.target).length === 0) {
        container.removeClass("isOpen");
    }
});

const categoryPagerObservers = new Set();
$(document).on('click', '.linkabso', function () {
    return O46Core.openQuickview(this, 10);
});
/*!
 * Infinite Scroll PACKAGED v5.0.0
 * Automatically add next page
 * MIT License
 * https://infinite-scroll.com
 * Copyright 2018-2025 Metafizzy
 */
!function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("jquery")):t.jQueryBridget=e(t,t.jQuery)}(window,(function(t,e){let i=t.console,n=void 0===i?function(){}:function(t){i.error(t)};return function(i,o,s){(s=s||e||t.jQuery)&&(o.prototype.option||(o.prototype.option=function(t){t&&(this.options=Object.assign(this.options||{},t))}),s.fn[i]=function(t,...e){return"string"==typeof t?function(t,e,o){let r,l=`$().${i}("${e}")`;return t.each((function(t,h){let a=s.data(h,i);if(!a)return void n(`${i} not initialized. Cannot call method ${l}`);let c=a[e];if(!c||"_"==e.charAt(0))return void n(`${l} is not a valid method`);let u=c.apply(a,o);r=void 0===r?u:r})),void 0!==r?r:t}(this,t,e):(r=t,this.each((function(t,e){let n=s.data(e,i);n?(n.option(r),n._init()):(n=new o(e,r),s.data(e,i,n))})),this);var r})}})),function(t,e){"object"==typeof module&&module.exports?module.exports=e():t.EvEmitter=e()}("undefined"!=typeof window?window:this,(function(){function t(){}let e=t.prototype;return e.on=function(t,e){if(!t||!e)return this;let i=this._events=this._events||{},n=i[t]=i[t]||[];return n.includes(e)||n.push(e),this},e.once=function(t,e){if(!t||!e)return this;this.on(t,e);let i=this._onceEvents=this._onceEvents||{};return(i[t]=i[t]||{})[e]=!0,this},e.off=function(t,e){let i=this._events&&this._events[t];if(!i||!i.length)return this;let n=i.indexOf(e);return-1!=n&&i.splice(n,1),this},e.emitEvent=function(t,e){let i=this._events&&this._events[t];if(!i||!i.length)return this;i=i.slice(0),e=e||[];let n=this._onceEvents&&this._onceEvents[t];for(let o of i){n&&n[o]&&(this.off(t,o),delete n[o]),o.apply(this,e)}return this},e.allOff=function(){return delete this._events,delete this._onceEvents,this},t})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t):t.fizzyUIUtils=e(t)}(this,(function(t){let e={extend:function(t,e){return Object.assign(t,e)},modulo:function(t,e){return(t%e+e)%e},makeArray:function(t){if(Array.isArray(t))return t;if(null==t)return[];return"object"==typeof t&&"number"==typeof t.length?[...t]:[t]},removeFrom:function(t,e){let i=t.indexOf(e);-1!=i&&t.splice(i,1)},getParent:function(t,e){for(;t.parentNode&&t!=document.body;)if((t=t.parentNode).matches(e))return t},getQueryElement:function(t){return"string"==typeof t?document.querySelector(t):t},handleEvent:function(t){let e="on"+t.type;this[e]&&this[e](t)},filterFindElements:function(t,i){return(t=e.makeArray(t)).filter((t=>t instanceof HTMLElement)).reduce(((t,e)=>{if(!i)return t.push(e),t;e.matches(i)&&t.push(e);let n=e.querySelectorAll(i);return t=t.concat(...n)}),[])},debounceMethod:function(t,e,i){i=i||100;let n=t.prototype[e],o=e+"Timeout";t.prototype[e]=function(){clearTimeout(this[o]);let t=arguments;this[o]=setTimeout((()=>{n.apply(this,t),delete this[o]}),i)}},docReady:function(t){let e=document.readyState;"complete"==e||"interactive"==e?setTimeout(t):document.addEventListener("DOMContentLoaded",t)},toDashed:function(t){return t.replace(/(.)([A-Z])/g,(function(t,e,i){return e+"-"+i})).toLowerCase()}},i=t.console;return e.htmlInit=function(n,o){e.docReady((function(){let s="data-"+e.toDashed(o),r=document.querySelectorAll(`[${s}]`),l=t.jQuery;[...r].forEach((t=>{let e,r=t.getAttribute(s);try{e=r&&JSON.parse(r)}catch(e){return void(i&&i.error(`Error parsing ${s} on ${t.className}: ${e}`))}let h=new n(t,e);l&&l.data(t,o,h)}))}))},e})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("ev-emitter"),require("fizzy-ui-utils")):t.InfiniteScroll=e(t,t.EvEmitter,t.fizzyUIUtils)}(window,(function(t,e,i){let n=t.jQuery,o={};function s(t,e){let r=i.getQueryElement(t);if(r){if((t=r).infiniteScrollGUID){let i=o[t.infiniteScrollGUID];return i.option(e),i}this.element=t,this.options={...s.defaults},this.option(e),n&&(this.$element=n(this.element)),this.create()}else console.error("Bad element for InfiniteScroll: "+(r||t))}s.defaults={},s.create={},s.destroy={};let r=s.prototype;Object.assign(r,e.prototype);let l=0;r.create=function(){let t=this.guid=++l;if(this.element.infiniteScrollGUID=t,o[t]=this,this.pageIndex=1,this.loadCount=0,this.updateGetPath(),this.getPath&&this.getPath()){this.updateGetAbsolutePath(),this.log("initialized",[this.element.className]),this.callOnInit();for(let t in s.create)s.create[t].call(this)}else console.error("Disabling InfiniteScroll")},r.option=function(t){Object.assign(this.options,t)},r.callOnInit=function(){let t=this.options.onInit;t&&t.call(this,this)},r.dispatchEvent=function(t,e,i){this.log(t,i);let o=e?[e].concat(i):i;if(this.emitEvent(t,o),!n||!this.$element)return;let s=t+=".infiniteScroll";if(e){let i=n.Event(e);i.type=t,s=i}this.$element.trigger(s,i)};let h={initialized:t=>`on ${t}`,request:t=>`URL: ${t}`,load:(t,e)=>`${t.title||""}. URL: ${e}`,error:(t,e)=>`${t}. URL: ${e}`,append:(t,e,i)=>`${i.length} items. URL: ${e}`,last:(t,e)=>`URL: ${e}`,history:(t,e)=>`URL: ${e}`,pageIndex:function(t,e){return`current page determined to be: ${t} from ${e}`}};r.log=function(t,e){if(!this.options.debug)return;let i=`[InfiniteScroll] ${t}`,n=h[t];n&&(i+=". "+n.apply(this,e)),console.log(i)},r.updateMeasurements=function(){this.windowHeight=t.innerHeight;let e=this.element.getBoundingClientRect();this.top=e.top+t.scrollY},r.updateScroller=function(){let e=this.options.elementScroll;if(e){if(this.scroller=!0===e?this.element:i.getQueryElement(e),!this.scroller)throw new Error(`Unable to find elementScroll: ${e}`)}else this.scroller=t},r.updateGetPath=function(){let t=this.options.path;if(!t)return void console.error(`InfiniteScroll path option required. Set as: ${t}`);let e=typeof t;"function"!=e?"string"==e&&t.match("{{#}}")?this.updateGetPathTemplate(t):this.updateGetPathSelector(t):this.getPath=t},r.updateGetPathTemplate=function(t){this.getPath=()=>{let e=this.pageIndex+1;return t.replace("{{#}}",e)};let e=t.replace(/(\\\?|\?)/,"\\?").replace("{{#}}","(\\d\\d?\\d?)"),i=new RegExp(e),n=location.href.match(i);n&&(this.pageIndex=parseInt(n[1],10),this.log("pageIndex",[this.pageIndex,"template string"]))};let a=[/^(.*?\/?page\/?)(\d\d?\d?)(.*?$)/,/^(.*?\/?\?page=)(\d\d?\d?)(.*?$)/,/(.*?)(\d\d?\d?)(?!.*\d)(.*?$)/],c=s.getPathParts=function(t){if(t)for(let e of a){let i=t.match(e);if(i){let[,t,e,n]=i;return{begin:t,index:e,end:n}}}};r.updateGetPathSelector=function(t){let e=document.querySelector(t);if(!e)return void console.error(`Bad InfiniteScroll path option. Next link not found: ${t}`);let i=e.getAttribute("href"),n=c(i);if(!n)return void console.error(`InfiniteScroll unable to parse next link href: ${i}`);let{begin:o,index:s,end:r}=n;this.isPathSelector=!0,this.getPath=()=>o+(this.pageIndex+1)+r,this.pageIndex=parseInt(s,10)-1,this.log("pageIndex",[this.pageIndex,"next link"])},r.updateGetAbsolutePath=function(){let t=this.getPath();if(t.match(/^http/)||t.match(/^\//))return void(this.getAbsolutePath=this.getPath);let{pathname:e}=location,i=t.match(/^\?/),n=e.substring(0,e.lastIndexOf("/")),o=i?e:n+"/";this.getAbsolutePath=()=>o+this.getPath()},s.create.hideNav=function(){let t=i.getQueryElement(this.options.hideNav);t&&(t.style.display="none",this.nav=t)},s.destroy.hideNav=function(){this.nav&&(this.nav.style.display="")},r.destroy=function(){this.allOff();for(let t in s.destroy)s.destroy[t].call(this);delete this.element.infiniteScrollGUID,delete o[this.guid],n&&this.$element&&n.removeData(this.element,"infiniteScroll")},s.throttle=function(t,e){let i,n;return e=e||200,function(){let o=+new Date,s=arguments,r=()=>{i=o,t.apply(this,s)};i&&o<i+e?(clearTimeout(n),n=setTimeout(r,e)):r()}},s.data=function(t){let e=(t=i.getQueryElement(t))&&t.infiniteScrollGUID;return e&&o[e]},s.setJQuery=function(t){n=t},i.htmlInit(s,"infinite-scroll"),r._init=function(){};let{jQueryBridget:u}=t;return n&&u&&u("infiniteScroll",s,n),s})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("./core")):e(t,t.InfiniteScroll)}(window,(function(t,e){let i=e.prototype;Object.assign(e.defaults,{loadOnScroll:!0,checkLastPage:!0,responseBody:"text",domParseResponse:!0}),e.create.pageLoad=function(){this.canLoad=!0,this.on("scrollThreshold",this.onScrollThresholdLoad),this.on("load",this.checkLastPage),this.options.outlayer&&this.on("append",this.onAppendOutlayer)},i.onScrollThresholdLoad=function(){this.options.loadOnScroll&&this.loadNextPage()};let n=new DOMParser;function o(t){let e=document.createDocumentFragment();return t&&e.append(...t),e}return i.loadNextPage=function(){if(this.isLoading||!this.canLoad)return;let{responseBody:t,domParseResponse:e,fetchOptions:i}=this.options,o=this.getAbsolutePath();this.isLoading=!0,"function"==typeof i&&(i=i());let s=fetch(o,i).then((i=>{if(!i.ok){let t=new Error(i.statusText);return this.onPageError(t,o,i),{response:i}}return i[t]().then((s=>("text"==t&&e&&(s=n.parseFromString(s,"text/html")),204==i.status?(this.lastPageReached(s,o),{body:s,response:i}):this.onPageLoad(s,o,i))))})).catch((t=>{this.onPageError(t,o)}));return this.dispatchEvent("request",null,[o,s]),s},i.onPageLoad=function(t,e,i){return this.options.append||(this.isLoading=!1),this.pageIndex++,this.loadCount++,this.dispatchEvent("load",null,[t,e,i]),this.appendNextPage(t,e,i)},i.appendNextPage=function(t,e,i){let{append:n,responseBody:s,domParseResponse:r}=this.options;if(!("text"==s&&r)||!n)return{body:t,response:i};let l=t.querySelectorAll(n),h={body:t,response:i,items:l};if(!l||!l.length)return this.lastPageReached(t,e),h;let a=o(l),c=()=>(this.appendItems(l,a),this.isLoading=!1,this.dispatchEvent("append",null,[t,e,l,i]),h);return this.options.outlayer?this.appendOutlayerItems(a,c):c()},i.appendItems=function(t,e){t&&t.length&&(function(t){let e=t.querySelectorAll("script");for(let t of e){let e=document.createElement("script"),i=t.attributes;for(let t of i)e.setAttribute(t.name,t.value);e.innerHTML=t.innerHTML,t.parentNode.replaceChild(e,t)}}(e=e||o(t)),this.element.appendChild(e))},i.appendOutlayerItems=function(i,n){let o=e.imagesLoaded||t.imagesLoaded;return o?new Promise((function(t){o(i,(function(){let e=n();t(e)}))})):(console.error("[InfiniteScroll] imagesLoaded required for outlayer option"),void(this.isLoading=!1))},i.onAppendOutlayer=function(t,e,i){this.options.outlayer.appended(i)},i.checkLastPage=function(t,e){let i,{checkLastPage:n,path:o}=this.options;if(n){if("function"==typeof o){if(!this.getPath())return void this.lastPageReached(t,e)}"string"==typeof n?i=n:this.isPathSelector&&(i=o),i&&t.querySelector&&(t.querySelector(i)||this.lastPageReached(t,e))}},i.lastPageReached=function(t,e){this.canLoad=!1,this.dispatchEvent("last",null,[t,e])},i.onPageError=function(t,e,i){return this.isLoading=!1,this.canLoad=!1,this.dispatchEvent("error",null,[t,e,i]),t},e.create.prefill=function(){if(!this.options.prefill)return;let t=this.options.append;t?(this.updateMeasurements(),this.updateScroller(),this.isPrefilling=!0,this.on("append",this.prefill),this.once("error",this.stopPrefill),this.once("last",this.stopPrefill),this.prefill()):console.error(`append option required for prefill. Set as :${t}`)},i.prefill=function(){let t=this.getPrefillDistance();this.isPrefilling=t>=0,this.isPrefilling?(this.log("prefill"),this.loadNextPage()):this.stopPrefill()},i.getPrefillDistance=function(){return this.options.elementScroll?this.scroller.clientHeight-this.scroller.scrollHeight:this.windowHeight-this.element.clientHeight},i.stopPrefill=function(){this.log("stopPrefill"),this.off("append",this.prefill)},e})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("./core"),require("fizzy-ui-utils")):e(t,t.InfiniteScroll,t.fizzyUIUtils)}(window,(function(t,e,i){let n=e.prototype;return Object.assign(e.defaults,{scrollThreshold:400}),e.create.scrollWatch=function(){this.pageScrollHandler=this.onPageScroll.bind(this),this.resizeHandler=this.onResize.bind(this);let t=this.options.scrollThreshold;(t||0===t)&&this.enableScrollWatch()},e.destroy.scrollWatch=function(){this.disableScrollWatch()},n.enableScrollWatch=function(){this.isScrollWatching||(this.isScrollWatching=!0,this.updateMeasurements(),this.updateScroller(),this.on("last",this.disableScrollWatch),this.bindScrollWatchEvents(!0))},n.disableScrollWatch=function(){this.isScrollWatching&&(this.bindScrollWatchEvents(!1),delete this.isScrollWatching)},n.bindScrollWatchEvents=function(e){let i=e?"addEventListener":"removeEventListener";this.scroller[i]("scroll",this.pageScrollHandler),t[i]("resize",this.resizeHandler)},n.onPageScroll=e.throttle((function(){this.getBottomDistance()<=this.options.scrollThreshold&&this.dispatchEvent("scrollThreshold")})),n.getBottomDistance=function(){let e,i;return this.options.elementScroll?(e=this.scroller.scrollHeight,i=this.scroller.scrollTop+this.scroller.clientHeight):(e=this.top+this.element.clientHeight,i=t.scrollY+this.windowHeight),e-i},n.onResize=function(){this.updateMeasurements()},i.debounceMethod(e,"onResize",150),e})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("./core"),require("fizzy-ui-utils")):e(t,t.InfiniteScroll,t.fizzyUIUtils)}(window,(function(t,e,i){let n=e.prototype;Object.assign(e.defaults,{history:"replace"});let o=document.createElement("a");return e.create.history=function(){if(!this.options.history)return;o.href=this.getAbsolutePath(),(o.origin||o.protocol+"//"+o.host)==location.origin?this.options.append?this.createHistoryAppend():this.createHistoryPageLoad():console.error(`[InfiniteScroll] cannot set history with different origin: ${o.origin} on ${location.origin} . History behavior disabled.`)},n.createHistoryAppend=function(){this.updateMeasurements(),this.updateScroller(),this.scrollPages=[{top:0,path:location.href,title:document.title}],this.scrollPage=this.scrollPages[0],this.scrollHistoryHandler=this.onScrollHistory.bind(this),this.unloadHandler=this.onUnload.bind(this),this.scroller.addEventListener("scroll",this.scrollHistoryHandler),this.on("append",this.onAppendHistory),this.bindHistoryAppendEvents(!0)},n.bindHistoryAppendEvents=function(e){let i=e?"addEventListener":"removeEventListener";this.scroller[i]("scroll",this.scrollHistoryHandler),t[i]("pagehide",this.unloadHandler)},n.createHistoryPageLoad=function(){this.on("load",this.onPageLoadHistory)},e.destroy.history=n.destroyHistory=function(){this.options.history&&this.options.append&&this.bindHistoryAppendEvents(!1)},n.onAppendHistory=function(t,e,i){if(!i||!i.length)return;let n=i[0],s=this.getElementScrollY(n);o.href=e,this.scrollPages.push({top:s,path:o.href,title:t.title})},n.getElementScrollY=function(e){if(this.options.elementScroll)return e.offsetTop-this.top;return e.getBoundingClientRect().top+t.scrollY},n.onScrollHistory=function(){let t=this.getClosestScrollPage();t!=this.scrollPage&&(this.scrollPage=t,this.setHistory(t.title,t.path))},i.debounceMethod(e,"onScrollHistory",150),n.getClosestScrollPage=function(){let e,i;e=this.options.elementScroll?this.scroller.scrollTop+this.scroller.clientHeight/2:t.scrollY+this.windowHeight/2;for(let t of this.scrollPages){if(t.top>=e)break;i=t}return i},n.setHistory=function(t,e){let i=this.options.history;i&&history[i+"State"]&&(history[i+"State"](null,t,e),this.options.historyTitle&&(document.title=t),this.dispatchEvent("history",null,[t,e]))},n.onUnload=function(event){if(event&&event.persisted||0===this.scrollPage.top)return;let e=t.scrollY-this.scrollPage.top+this.top;this.destroyHistory(),scrollTo(0,e)},n.onPageLoadHistory=function(t,e){this.setHistory(t.title,e)},e})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("./core"),require("fizzy-ui-utils")):e(t,t.InfiniteScroll,t.fizzyUIUtils)}(window,(function(t,e,i){class n{constructor(t,e){this.element=t,this.infScroll=e,this.clickHandler=this.onClick.bind(this),this.element.addEventListener("click",this.clickHandler),e.on("request",this.disable.bind(this)),e.on("load",this.enable.bind(this)),e.on("error",this.hide.bind(this)),e.on("last",this.hide.bind(this))}onClick(t){t.preventDefault(),this.infScroll.loadNextPage()}enable(){this.element.removeAttribute("disabled")}disable(){this.element.disabled="disabled"}hide(){this.element.style.display="none"}destroy(){this.element.removeEventListener("click",this.clickHandler)}}return e.create.button=function(){let t=i.getQueryElement(this.options.button);t&&(this.button=new n(t,this))},e.destroy.button=function(){this.button&&this.button.destroy()},e.Button=n,e})),function(t,e){"object"==typeof module&&module.exports?module.exports=e(t,require("./core"),require("fizzy-ui-utils")):e(t,t.InfiniteScroll,t.fizzyUIUtils)}(window,(function(t,e,i){let n=e.prototype;function o(t){r(t,"none")}function s(t){r(t,"block")}function r(t,e){t&&(t.style.display=e)}return e.create.status=function(){let t=i.getQueryElement(this.options.status);t&&(this.statusElement=t,this.statusEventElements={request:t.querySelector(".infinite-scroll-request"),error:t.querySelector(".infinite-scroll-error"),last:t.querySelector(".infinite-scroll-last")},this.on("request",this.showRequestStatus),this.on("error",this.showErrorStatus),this.on("last",this.showLastStatus),this.bindHideStatus("on"))},n.bindHideStatus=function(t){let e=this.options.append?"append":"load";this[t](e,this.hideAllStatus)},n.showRequestStatus=function(){this.showStatus("request")},n.showErrorStatus=function(){this.showStatus("error")},n.showLastStatus=function(){this.showStatus("last"),this.bindHideStatus("off")},n.showStatus=function(t){s(this.statusElement),this.hideStatusEventElements(),s(this.statusEventElements[t])},n.hideAllStatus=function(){o(this.statusElement),this.hideStatusEventElements()},n.hideStatusEventElements=function(){for(let t in this.statusEventElements){o(this.statusEventElements[t])}},e})),

(function () {
    // The bundled history module above uses pagehide. Persisted pages keep their
    // appended items, scroll position and listeners for back/forward-cache restore.
    // A non-persisted departure retains InfiniteScroll's original normalization.
    // Patch 1: updateHistory → initialer Push
    InfiniteScroll.prototype.updateHistory = function (path, title) {
        try {
            const url = new URL(path, window.location.origin);
            url.searchParams.delete('quickViewItem');
            history.pushState({ path: url.href }, title || document.title, url.href);
        } catch (err) {
            // Fehler wird geschluckt, um die Konsole sauber zu halten
        }
    };

    // Patch 2: setHistory → Scroll-Verlauf beim Zurückscrollen
    const categoryPagers = new WeakMap();
    InfiniteScroll.prototype.setHistory = function (title, path) {
        try {
            const url = new URL(path, window.location.origin);
            url.searchParams.delete('quickViewItem');
            history.replaceState({ ...history.state, path: url.href }, title || document.title, url.href);
            categoryPagers.get(this)?.();
        } catch (err) {
            // Fehler wird geschluckt, um die Konsole sauber zu halten
        }
    };

    // A cached document can resume as-is. On eviction, the server only renders
    // one page. Remember the first visible card and the pages spanning the viewport.
    const list = document.querySelector('.category-product-list');
    const feedOptions = {
        path: '.pagination__next', append: '.post', history: 'push',
        button: '.view-more-button', scrollThreshold: 1200, status: '.scroller-status'
    };
    if ($('.pagination__next').length) {
        $('.category-product-list').infiniteScroll(feedOptions).on('append.infiniteScroll', function (event, response, path, items) {
            eGuardians.events.observeLazyImages(items);
        });
    }

    if (list?.querySelector('.post .cat-item[data-eg-item]')) {
        const feed = InfiniteScroll.data(list);
        const pages = feed?.scrollPages;
        // Chromium can snapshot the departing entry before pagehide on a
        // forward traversal. Keep a bounded, tab-local copy of these coordinates.
        const key = 'o46:list-positions';
        const entry = history.state?.egListEntry || Math.random().toString(36).slice(2);
        if (!history.state?.egListEntry) history.replaceState({...history.state, egListEntry: entry}, '');
        function positions() {
            try { return JSON.parse(sessionStorage.getItem(key)) || {}; } catch (_) { return {}; }
        }
        const pageNumber = path => Number(new URL(path, location.href).searchParams.get('page')) || 1;
        const anchor = positions()[entry] || history.state?.egListAnchor;
        const card = anchor && (!anchor.page || anchor.page === pageNumber(location.href)) &&
            /^\d+$/.test(anchor.item) && Number.isFinite(anchor.top)
            ? list.querySelector('.cat-item[data-eg-item="' + anchor.item + '"]') : null;
        const navigation = performance.getEntriesByType('navigation')[0];
        const traversal = navigation ? navigation.type === 'back_forward' : performance.navigation?.type === 2;
        let holdThreshold = Boolean(anchor || traversal);
        let rebuilding = Boolean(card && 'scrollRestoration' in history);
        let restoredY, observer, repaintFrame, pulse;
        let openedCard = card;
        let departurePage = pageNumber(location.href), departureAnchor, departureWidth;
        let shown = false, viewportReady = false;
        const header = document.querySelector('header.main-header');
        function visibleTop() {
            const rect = header?.getBoundingClientRect();
            return rect && rect.top <= 0 && rect.bottom < innerHeight ? Math.max(0, rect.bottom) : 0;
        }

        function pageOf(post) {
            let i = pages ? pages.length - 1 : 0;
            while (i > 0) {
                const first = pages[i].firstPost;
                if (first === post || (first.compareDocumentPosition(post) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
                i--;
            }
            return i;
        }
        // Keep the address of the page at the top edge. A midpoint-based URL
        // can omit the first visible row when a browser has to rebuild the list.
        if (pages) {
            feed.on('append', (response, path, items) => {
                if (items.length) pages[pages.length - 1].firstPost = items[0];
            });
            feed.getClosestScrollPage = () => {
                const top = visibleTop() + 1;
                let i = pages.length - 1;
                while (i > 0 && pages[i].firstPost.getBoundingClientRect().top > top) i--;
                return pages[i];
            };
            // The bundled pagehide handler scrolls to a page-relative offset on
            // departure. It can change the card before Chromium records the entry.
            window.removeEventListener('pagehide', feed.unloadHandler);
        }

        // A tap need not focus a link on iOS. Prefer the opened, visible item
        // on the anchor page so a differently wrapped row still shows that product.
        list.addEventListener('click', event => {
            const link = event.target.closest('a.product-list[href]');
            if (link) openedCard = link.closest('.cat-item[data-eg-item]');
        }, true);
        function visibleAnchor() {
            const top = visibleTop();
            let first, last, offset;
            for (const post of list.children) {
                const item = post.querySelector('.cat-item[data-eg-item]');
                if (!item) continue;
                const rect = item.getBoundingClientRect();
                if (!rect.height || rect.right <= 0 || rect.left >= innerWidth || rect.bottom <= top) continue;
                if (rect.top >= innerHeight) break;
                if (!first) {
                    first = item;
                    offset = rect.top;
                }
                last = post;
            }
            if (!first) return null;
            const start = pageOf(first.closest('.post'));
            if (openedCard && list.contains(openedCard) && pageOf(openedCard.closest('.post')) === start) {
                const rect = openedCard.getBoundingClientRect();
                if (rect.height && rect.right > 0 && rect.left < innerWidth && rect.bottom > top && rect.top < innerHeight) {
                    first = openedCard;
                    offset = rect.top;
                }
            }
            const url = new URL(pages?.[start].path || location.href, location.href);
            url.searchParams.delete('quickViewItem');
            return {url, data: {item: first.dataset.egItem, page: pageNumber(url), top: offset, following: pageOf(last) - start}};
        }

        function savePosition(event) {
            stopAdjustments();
            shown = false;
            restoredY = scrollY;
            if (card && 'scrollRestoration' in history) history.scrollRestoration = 'auto';
            const state = {...history.state};
            delete state.egListAnchor;
            const visible = visibleAnchor();
            departureAnchor = visible?.data;
            departureWidth = innerWidth;
            departurePage = visible?.data.page || pageNumber(location.href);
            if (visible) state.egListAnchor = visible.data;
            try {
                const recent = positions();
                delete recent[entry];
                if (state.egListAnchor) recent[entry] = state.egListAnchor;
                sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(recent).slice(-24))));
            } catch (_) { /* The history entry still works when storage is disabled. */ }
            // A rebuilt viewport can straddle two pagination URLs. Start with the
            // page containing its top edge; the existing feed supplies the rest.
            if (visible && visible.url.href !== location.href) {
                state.path = visible.url.href;
                history.replaceState(state, '', visible.url.href);
            } else history.replaceState(state, '');
            if (!event.persisted && pages) feed.destroyHistory();
        }
        window.addEventListener('pagehide', savePosition, true);

        function alignCard(targetCard = card, offset = anchor.top) {
            const rect = targetCard.getBoundingClientRect();
            const top = visibleTop();
            const target = offset >= innerHeight || offset + rect.height <= top ? top : offset;
            const delta = rect.top - target;
            if (Math.abs(delta) > 0.5) window.scrollTo({top: scrollY + delta, behavior: 'instant'});
            restoredY = scrollY;
        }
        if (feed) {
            // A pending threshold event can resume with a cached document too.
            // Only a new position, or an explicit click on More, should load data.
            feed.off('scrollThreshold', feed.onScrollThresholdLoad);
            feed.on('scrollThreshold', function () {
                if (!holdThreshold && (restoredY === undefined || Math.abs(scrollY - restoredY) > 1)) feed.onScrollThresholdLoad();
            });
        }
        // A single, reversible one-pixel repaint on history traversal only.
        // Keep the threshold closed through both frames; never undo a user scroll.
        function resetPulse() {
            if (pulse && scrollY === pulse.nudged) window.scrollTo({top: pulse.y, behavior: 'instant'});
            pulse = null;
        }
        const inputEvents = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
        function stopAdjustments() {
            cancelAnimationFrame(repaintFrame);
            resetPulse();
            observer?.disconnect();
            rebuilding = false;
            holdThreshold = false;
            for (const type of inputEvents) window.removeEventListener(type, stopAdjustments, true);
        }
        function watchInput() {
            for (const type of inputEvents) window.addEventListener(type, stopAdjustments, {capture:true, passive:true});
        }
        function finishRestore(cached) {
            if (!shown || (!cached && !viewportReady)) return;
            if (rebuilding) alignCard();
            if (!cached && (!traversal || departurePage < 2)) {
                restoredY = scrollY;
                holdThreshold = false;
                return;
            }
            holdThreshold = true;
            watchInput();
            function nudge() {
                const y = scrollY;
                const max = document.scrollingElement.scrollHeight - innerHeight;
                if (max >= 1) {
                    window.scrollBy({top: y + 1 <= max ? 1 : -1, behavior: 'instant'});
                    pulse = {y, nudged: scrollY};
                }
                repaintFrame = requestAnimationFrame(() => {
                    resetPulse();
                    restoredY = scrollY;
                    holdThreshold = false;
                    if (!rebuilding) stopAdjustments();
                });
            }
            // Let the browser paint the restored viewport first, including its
            // native scroll and any newly visible lazy pictures after rotation.
            repaintFrame = requestAnimationFrame(() => {
                // A frozen document can resume in a different column layout.
                // Keep native positioning unless that reflow hid the saved item.
                if (cached && departureAnchor && departureWidth !== innerWidth) {
                    const target = list.querySelector('.cat-item[data-eg-item="' + CSS.escape(departureAnchor.item) + '"]');
                    const rect = target?.getBoundingClientRect();
                    if (rect && (rect.top >= innerHeight || rect.bottom <= visibleTop())) alignCard(target, departureAnchor.top);
                }
                if (departurePage >= 2) repaintFrame = requestAnimationFrame(nudge);
                else {
                    restoredY = scrollY;
                    holdThreshold = false;
                    if (!rebuilding) stopAdjustments();
                }
            });
        }
        if (holdThreshold) watchInput();
        if (rebuilding) {
            // A newly parsed document has different scroll coordinates. Prevent
            // the browser from applying the old absolute offset after this alignment.
            history.scrollRestoration = 'manual';
            const following = feed && Number.isSafeInteger(anchor.following) && anchor.following > 0;
            const body = document.body;
            const oldMinHeight = body.style.minHeight;
            const requiredHeight = scrollY + card.getBoundingClientRect().top - anchor.top + innerHeight;
            // Reserve only the missing scroll range while the adjoining visible
            // page is in flight. Its cards can then appear without moving the anchor.
            const reserve = following && requiredHeight > document.scrollingElement.scrollHeight;
            if (reserve) body.style.minHeight = Math.ceil(requiredHeight) + 'px';
            alignCard();
            if (typeof ResizeObserver === 'function') {
                observer = new ResizeObserver(() => {
                    if (rebuilding && !pulse && Math.abs(scrollY - restoredY) <= 1) alignCard();
                });
                observer.observe(list);
                observer.observe(body);
            }
            // Only reconstruct pages which actually occupied the old viewport.
            async function completeViewport() {
                try {
                    for (let n = 0; following && rebuilding && n < anchor.following && feed.canLoad; n++) {
                        const bottom = list.getBoundingClientRect().bottom;
                        if (bottom >= innerHeight || Math.abs(scrollY - restoredY) > 1) break;
                        const result = await feed.loadNextPage();
                        if (!result?.items?.length || list.getBoundingClientRect().bottom <= bottom) {
                            // A failed or empty response cannot complete a straddling
                            // viewport. Leave retries to the existing feed and user.
                            rebuilding = false;
                            observer?.disconnect();
                            break;
                        }
                    }
                } finally {
                    if (reserve) body.style.minHeight = oldMinHeight;
                    viewportReady = true;
                    if (rebuilding) finishRestore(false);
                }
            }
            completeViewport();
        }
        window.addEventListener('pageshow', event => {
            shown = true;
            if (event.persisted) finishRestore(true);
            else if (rebuilding) finishRestore(false);
            // If a former card disappeared, keep automatic pagination paused until
            // interaction. The explicit More button always uses the existing feed.
        });
    }


    // Use the server-rendered links associated with the page Infinite Scroll actually displays.
    document.querySelectorAll('[data-category-pager]').forEach(pager => {
        const host = pager.closest('.category-paging-host');
        const anchor = host.querySelector('[data-category-paging-anchor]');
        function restoreFocus(container, href) {
            const links = Array.from(container.querySelectorAll('a[href]')).filter(link => link.getClientRects().length);
            const target = links.find(link => link.href === href) || links.find(link => link.matches('[aria-current="page"]'));
            target?.focus({preventScroll: true});
        }
        if (anchor && 'IntersectionObserver' in window) {
            const observer = new IntersectionObserver(() => {
                if (!pager.isConnected) {
                    observer.disconnect();
                    categoryPagerObservers.delete(observer);
                    schedulePagerClearance();
                    return;
                }
                const anchorBottom = anchor.getBoundingClientRect().bottom;
                const docked = anchor.getClientRects().length > 0 && anchorBottom <= 0 && host.getBoundingClientRect().bottom > 0;
                const focused = document.activeElement;
                pager.toggleAttribute('data-paging-docked', docked);
                schedulePagerClearance();
                if (docked && anchor.contains(focused)) restoreFocus(pager, focused.href);
                if (!docked && anchorBottom > 0 && pager.contains(focused) && anchor.getClientRects().length) restoreFocus(anchor, focused.href);
            });
            observer.observe(anchor);
            observer.observe(host);
            categoryPagerObservers.add(observer);
        }
        const list = host.querySelector('.category-product-list');
        const feed = InfiniteScroll.data(list);
        if (!feed?.scrollPages?.length) return;
        const original = pager.querySelector('.pagination');
        feed.scrollPages[0].categoryPager = original;
        function showVisiblePage() {
            const next = feed.scrollPage?.categoryPager;
            if (!next || next.parentNode === pager) return;
            const focused = pager.contains(document.activeElement) ? document.activeElement.href : null;
            pager.replaceChildren(next);
            if (focused) restoreFocus(next, focused);
        }
        feed.on('append', (response, path, items) => {
            if (!items.length) return;
            const selector = '[data-category-pager="' + CSS.escape(pager.dataset.categoryPager) + '"] .pagination';
            const links = response.querySelector(selector);
            if (links) feed.scrollPages[feed.scrollPages.length - 1].categoryPager = document.importNode(links, true);
        });
        categoryPagers.set(feed, showVisiblePage);
    });
})();


document.addEventListener('DOMContentLoaded', () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('quickViewItem')) {
        url.searchParams.delete('quickViewItem');
        history.replaceState(history.state, '', url.pathname + '?' + url.searchParams.toString());
        console.log('[Startup] quickViewItem entfernt');
    }
});

    
//Get the button:
mybutton = document.getElementById("totop");

// The sticky bar travels through the viewport as its category gives way to the footer.
// Float the controls on the roomier side and leave the open panel room to scroll.
const mobilePagers = Array.from(document.querySelectorAll('[data-category-pager]'));
const mobilePagerWidth = window.matchMedia('(max-width: 991.98px)');
let trackingPagers = mobilePagers.length > 0;
let clearanceFrame = 0;
function updatePagerClearance() {
    if (!mobilePagerWidth.matches) return;
    const viewport = window.visualViewport;
    const visibleTop = viewport?.offsetTop ?? 0;
    const visibleBottom = visibleTop + (viewport?.height ?? window.innerHeight);
    // Use the same client coordinates as the sticky bar. Safari can move the
    // fixed containing block independently of documentElement.clientHeight.
    let bottom = 0;
    let top = 0;
    for (const pager of mobilePagers) {
        const rect = pager.getBoundingClientRect();
        if (!rect.height || rect.bottom <= visibleTop || rect.top >= visibleBottom) continue;
        if (rect.top - visibleTop >= visibleBottom - rect.bottom) bottom = Math.max(bottom, visibleBottom - rect.top);
        else top = Math.max(top, rect.bottom - visibleTop);
    }
    const style = document.body.style;
    if (style.getPropertyValue('--category-pager-bottom') !== bottom + 'px') style.setProperty('--category-pager-bottom', bottom + 'px');
    if (style.getPropertyValue('--category-pager-top') !== top + 'px') style.setProperty('--category-pager-top', top + 'px');
}
function schedulePagerClearance() {
    if (!trackingPagers || clearanceFrame || !mobilePagerWidth.matches) return;
    clearanceFrame = requestAnimationFrame(() => {
        clearanceFrame = 0;
        if (!mobilePagers.some(pager => pager.isConnected)) {
            stopPagerTracking();
            return;
        }
        updatePagerClearance();
    });
}
function stopPagerTracking(event) {
    if (event?.persisted) return;
    trackingPagers = false;
    cancelAnimationFrame(clearanceFrame);
    window.removeEventListener('resize', schedulePagerClearance);
    window.visualViewport?.removeEventListener('resize', schedulePagerClearance);
    window.visualViewport?.removeEventListener('scroll', schedulePagerClearance);
    window.removeEventListener('pagehide', stopPagerTracking);
    for (const observer of categoryPagerObservers) observer.disconnect();
    categoryPagerObservers.clear();
    document.body.style.removeProperty('--category-pager-bottom');
    document.body.style.removeProperty('--category-pager-top');
}
if (trackingPagers) {
    window.addEventListener('resize', schedulePagerClearance);
    window.visualViewport?.addEventListener('resize', schedulePagerClearance);
    window.visualViewport?.addEventListener('scroll', schedulePagerClearance);
    window.addEventListener('pagehide', stopPagerTracking);
    schedulePagerClearance();
}

// When the user scrolls down 20px from the top of the document, show the button
window.onscroll = function() {scrollFunction()};

function scrollFunction() {
    const display = document.body.scrollTop > 2000 || document.documentElement.scrollTop > 2000 ? 'block' : 'none';
    if (mybutton && mybutton.style.display !== display) {
        mybutton.style.display = display;
    }
    schedulePagerClearance();
}

// When the user clicks on the button, scroll to the top of the document
function topFunction() {
  document.body.scrollTop = 0; // For Safari
  document.documentElement.scrollTop = 0; // For Chrome, Firefox, IE and Opera
}

// title and metadaten pages update
(function () {
    const pageTextByLang = {
        de: 'Seite',
        en: 'Page',
        fr: 'Page',
        it: 'Pagina',
        es: 'Página'
    };

    const currentLang = document.documentElement.lang?.substring(0, 2) || 'de';
    const pageText = pageTextByLang[currentLang] || 'Page';

    const initialUrl = new URL(window.location.href);
    let pagination;
    try {
        pagination = JSON.parse(document.querySelector('meta[name="o46-pagination"]')?.getAttribute('content') || 'null');
    } catch {
        // Without server confirmation, preserve the server-rendered metadata.
    }
    if (!pagination || typeof pagination !== 'object') return;
    if (pagination.valid === true && (!Number.isSafeInteger(pagination.pageMax)
        || !Number.isSafeInteger(pagination.currentPage))) return;

    const positiveInteger = value => typeof value === 'string' && /^[1-9][0-9]*$/.test(value)
        && Number.isSafeInteger(Number(value)) ? Number(value) : null;
    const requestedPage = url => {
        const values = url.searchParams.getAll('page');
        return values.length === 0 ? 1 : (values.length === 1 ? positiveInteger(values[0]) : null);
    };
    const listVariant = url => {
        const params = new URLSearchParams(url.search);
        // Infinite Scroll removes quickViewItem from its history URL.
        params.delete('page');
        params.delete('quickViewItem');
        params.sort();
        return url.origin + url.pathname + '?' + params.toString();
    };
    const initialVariant = listVariant(initialUrl);
    const initialPage = requestedPage(initialUrl);
    // Each confirmed page already arrives as an HTML document. Keep only its head
    // values, never the response document or appended product nodes.
    const pages = new Map();
    const links = 'link[rel="canonical"],link[rel="alternate"][hreflang],link[rel="prev"],link[rel="next"],meta[name="o46-language-route"]';
    const pageHead = (doc, fragment) => {
        const head = doc.head;
        if (!head) return null;
        const robots = head.querySelector('meta[name="robots"]');
        const directive = fragment ? robots?.dataset.o46HistoryRobots : robots?.content;
        // A cached fragment from an older theme lacks the direct page's robots
        // decision. Navigate normally only if that fragment actually becomes visible.
        if (!directive || !head.querySelector('title')) return fragment ? {directLoad: true} : null;
        return {
            title: doc.title,
            description: head.querySelector('meta[name="description"]')?.content,
            robots: directive,
            links: Array.from(head.querySelectorAll(links), node => document.importNode(node, false))
        };
    };
    let activeHead;
    function applyHead(snapshot) {
        if (snapshot === activeHead) return;
        document.head.querySelectorAll(links).forEach(node => node.remove());
        document.head.append(...snapshot.links.map(node => node.cloneNode(false)));
        document.head.querySelector('meta[name="robots"]').content = snapshot.robots;
        activeHead = snapshot;
    }
    // Only remove an actual server-generated suffix, keeping editorial en dashes.
    const serverSuffix = / – (?:Seite|Page|Pagina|Página) [1-9][0-9]*$/;
    const stripServerSuffix = value => pagination.valid === true && pagination.currentPage > 1
        ? value?.replace(serverSuffix, '') : value;
    const baseTitle = stripServerSuffix(document.title);
    const baseDescription = stripServerSuffix(document.querySelector('meta[name="description"]')?.getAttribute('content'));

    const updateMeta = () => {
        const url = new URL(window.location.href);
        // A different route/filter needs its own server render and bounds.
        if (listVariant(url) !== initialVariant) return;
        const requested = requestedPage(url);
        const confirmed = pagination.hasList === true && pagination.ambiguous === false
            && pagination.empty === false && Number.isSafeInteger(pagination.pageMax)
            && pagination.pageMax > 0 && requested !== null && (requested <= pagination.pageMax || pages.has(requested))
            && (requested !== initialPage || pagination.valid === true);
        const page = confirmed ? requested : 1;

        const snapshot = pages.get(requested);
        if (snapshot?.directLoad) {
            url.searchParams.delete('quickViewItem');
            window.location.replace(url.href);
            return;
        }
        const newTitle = snapshot ? snapshot.title : page > 1 ? `${baseTitle} – ${pageText} ${page}` : baseTitle;
        const newDescription = snapshot ? snapshot.description : baseDescription === undefined ? undefined
            : (page > 1 ? `${baseDescription} – ${pageText} ${page}` : baseDescription);

        if (snapshot) applyHead(snapshot);
        document.title = newTitle;

        let descTag = (document.head || document).querySelector('meta[name="description"]');
        if (snapshot && newDescription === undefined) descTag?.remove();
        else if (newDescription !== undefined) {
            if (!descTag) {
                descTag = document.createElement('meta');
                descTag.name = 'description';
                document.head.append(descTag);
            }
            descTag.setAttribute('content', newDescription);
        }

        // Optional: OG und Twitter tags aktualisieren
        const updateMetaTag = (selector, content) => {
            const el = (document.head || document).querySelector(selector);
            if (el) el.setAttribute('content', content);
        };

        updateMetaTag('meta[property="og:title"]', newTitle);
        if (newDescription !== undefined) updateMetaTag('meta[property="og:description"]', newDescription);
        updateMetaTag('meta[name="twitter:title"]', newTitle);
        if (newDescription !== undefined) updateMetaTag('meta[name="twitter:description"]', newDescription);
    };

    // Infinite Scroll oder History API → pushState, replaceState, popstate
    const observeNavigation = () => {
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function () {
            originalPushState.apply(this, arguments);
            updateMeta();
        };

        history.replaceState = function () {
            originalReplaceState.apply(this, arguments);
            updateMeta();
        };

        window.addEventListener('popstate', updateMeta);
    };

    // An append can arrive before or after the history event. Switch only to the
    // confirmed response for the visible page, on the same route and filter set.
    window.jQuery?.('.category-product-list').on('append.infiniteScroll', (_event, response, path, items) => {
        if (!items?.length) return;
        const url = new URL(path, initialUrl);
        const page = requestedPage(url);
        if (page === null || listVariant(url) !== initialVariant) return;
        try {
            const state = JSON.parse(response.querySelector('meta[name="o46-pagination"]')?.content || 'null');
            const confirmed = state?.valid === true && state.currentPage === page;
            if (confirmed || (state?.valid === false && state.requestedPage === page)) {
                const snapshot = pageHead(response, url.searchParams.has('quickViewItem'));
                if (!confirmed && !snapshot) return;
                pages.set(page, snapshot);
                if (requestedPage(new URL(window.location.href)) === page) updateMeta();
            }
        } catch { /* An unconfirmed response supplies no new pagination evidence. */ }
    });
    observeNavigation();
    activeHead = pageHead(document, false);
    if (initialPage !== null && activeHead) pages.set(initialPage, activeHead);
    updateMeta();
})();
