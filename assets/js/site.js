(function () {
  "use strict";

  var EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

  function i18n(key, fallback) {
    if (window.MS_I18N && window.MS_I18N.t) {
      var value = window.MS_I18N.t(key);
      if (value) return value;
    }
    return fallback || "";
  }

  function currentLang() {
    if (window.MS_I18N && window.MS_I18N.getLang) return window.MS_I18N.getLang();
    return document.documentElement.lang || "ru";
  }


  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function directSlides(wrapper) {
    return wrapper ? Array.prototype.slice.call(wrapper.children).filter(function (el) {
      return el.classList && el.classList.contains("swiper-slide");
    }) : [];
  }

  function parseMs(value, fallback) {
    var n = parseInt(value, 10);
    return isNaN(n) ? fallback : n;
  }

  function assetPrefix() {
    if (typeof window.MS_ASSETS === "string") return window.MS_ASSETS;
    var link = document.querySelector('link[href*="assets/css/"]');
    if (!link) return "";
    var href = link.getAttribute("href") || "";
    var idx = href.indexOf("assets/");
    return idx >= 0 ? href.slice(0, idx) : "";
  }

  function isBareAssetPath(value) {
    return value && value.indexOf("://") < 0 && value.indexOf("../../assets/img/") < 0 &&
      value.indexOf("/assets/img/") !== 0 &&
      /(?:^|[\s,"'])assets\/img\//.test(value);
  }

  function localImageUrl(raw) {
    if (!raw) return raw;
    var src = String(raw).trim();
    if (src.indexOf("_next/image") >= 0) {
      var m = src.match(/[?&]url=([^&]+)/);
      if (m) src = decodeURIComponent(m[1]);
    }
    if (src.indexOf("://") >= 0) {
      if (src.indexOf("api-draft.msforyou.ru") >= 0 || src.indexOf("_next/image") >= 0) {
        var remoteName = src.split("?")[0].split("/").pop();
        if (remoteName) return assetPrefix() + "assets/img/source/" + remoteName;
      }
      return raw;
    }
    if (src.indexOf("../../assets/") === 0) return raw;
    if (src.indexOf("/assets/img/") === 0) return assetPrefix() + src.replace(/^\//, "");
    if (/^assets\/img\/(?:maps|brands|trade-marketing)\//.test(src)) return assetPrefix() + src; // keep sub-folders as they are
    if (/^assets\/img\//.test(src) || src.indexOf("api-draft.msforyou.ru") >= 0) {
      var name = src.split("?")[0].split("/").pop();
      // keep ?v= so a replaced image is not served from cache
      var query = src.indexOf("api-draft.msforyou.ru") < 0 && src.indexOf("?") >= 0 ? src.slice(src.indexOf("?")) : "";
      if (name) return assetPrefix() + "assets/img/source/" + name + query;
    }
    return raw;
  }

  function fixImageSrcset(value) {
    if (!value) return value;
    return value.split(",").map(function (piece) {
      piece = piece.trim();
      if (!piece) return piece;
      var bits = piece.split(/\s+/);
      bits[0] = localImageUrl(bits[0]);
      return bits.join(" ");
    }).join(", ");
  }

  function needsImageFix(value) {
    return value && (value.indexOf("_next/image") >= 0 || value.indexOf("api-draft.msforyou.ru") >= 0 ||
      isBareAssetPath(value));
  }

  function reloadBrokenImage(img, url) {
    if (!img || !url) return;
    if (img.complete && img.naturalWidth === 0) {
      img.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "_=" + Date.now();
    }
  }

  function fixLocalImages(root) {
    root = root || document;
    root.querySelectorAll("img[src]").forEach(function (img) {
      var src = img.getAttribute("src") || "";
      if (needsImageFix(src)) {
        var fixed = localImageUrl(src);
        if (fixed !== src) img.setAttribute("src", fixed);
        reloadBrokenImage(img, fixed);
      }
      var srcset = img.getAttribute("srcset");
      if (srcset && needsImageFix(srcset)) img.setAttribute("srcset", fixImageSrcset(srcset));
      if (img.getAttribute("style") === "color:transparent") img.removeAttribute("style");
    });
    root.querySelectorAll("source[srcset]").forEach(function (source) {
      var srcset = source.getAttribute("srcset") || "";
      if (needsImageFix(srcset)) source.setAttribute("srcset", fixImageSrcset(srcset));
    });
    root.querySelectorAll(
      ".page_hero__nucy4 img, .styles_hero__cover__E4q4U img, .styles_block__cover__ZHN0z, " +
      ".styles_step__cover__odlMT, .styles_card__footer__W93yk img, .styles_card__image__S8ZeN img, " +
      ".styles_card__metaImage__QQC78 img"
    ).forEach(function (img) {
      img.loading = "eager";
      img.removeAttribute("width");
      img.removeAttribute("height");
      img.decoding = "async";
    });
  }

  var scrollAnimObserver = null;
  var scrollAnimTick = false;
  var logotypesScrollUpdates = [];

  function isScrollAnimTarget(el) {
    return el && el.matches && el.matches('.styles_animation__F7J3U[data-effect]') &&
      !el.closest(".styles_section__fxD_H") &&
      !el.closest(".styles_section__4drqn");
  }

  function revealScrollAnimation(el) {
    if (!el) return;
    var state = el.getAttribute("data-state");
    if (state === "animate" || state === "done") return;
    el.setAttribute("data-state", "animate");
    if (scrollAnimObserver) scrollAnimObserver.unobserve(el);
    var dur = parseMs(el.getAttribute("data-duration"), 2500);
    var delay = parseMs(el.getAttribute("data-delay"), 0);
    window.setTimeout(function () {
      if (el.getAttribute("data-state") === "animate") el.setAttribute("data-state", "done");
    }, dur + delay);
  }

  function initScrollAnimations() {
    var nodes = Array.prototype.slice.call(
      document.querySelectorAll('.styles_animation__F7J3U[data-effect]')
    ).filter(function (el) { return isScrollAnimTarget(el); });
    if (!nodes.length) return;

    nodes.forEach(function (el) {
      if (!el.getAttribute("data-state")) el.setAttribute("data-state", "initial");
    });

    if (!("IntersectionObserver" in window)) {
      nodes.forEach(revealScrollAnimation);
      return;
    }

    if (!scrollAnimObserver) {
      scrollAnimObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          revealScrollAnimation(entry.target);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -2% 0px" });
    }

    nodes.forEach(function (el) {
      if (el.getAttribute("data-state") === "animate") return;
      var rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.top < window.innerHeight * 1.02 && rect.bottom > -40) {
        revealScrollAnimation(el);
      } else {
        scrollAnimObserver.observe(el);
      }
    });
  }

  function scheduleScrollAnimations() {
    requestAnimationFrame(function () {
      requestAnimationFrame(initScrollAnimations);
    });
  }

  function whenPageVisible(fn) {
    function run() {
      scheduleScrollAnimations();
      fn();
    }
    if (!document.documentElement.classList.contains("i18n-pending")) {
      run();
      return;
    }
    var obs = new MutationObserver(function () {
      if (!document.documentElement.classList.contains("i18n-pending")) {
        obs.disconnect();
        run();
      }
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }

  var header = document.getElementById("header");
  function updateHeaderShadow() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 1);
  }
  updateHeaderShadow();
  window.addEventListener("scroll", function () {
    if (scrollAnimTick) return;
    scrollAnimTick = true;
    requestAnimationFrame(function () {
      scrollAnimTick = false;
      updateHeaderShadow();
      initScrollAnimations();
      logotypesScrollUpdates.forEach(function (fn) { fn(); });
    });
  }, { passive: true });

  function cleanupLogotypesRow(row) {
    var track = row.querySelector(".marquee-track");
    if (!track) return;
    while (track.firstChild) row.appendChild(track.firstChild);
    track.remove();
    row.classList.remove("marquee-row");
  }

  function initLogotypesScroll() {
    logotypesScrollUpdates = [];
    document.querySelectorAll(".styles_logotypes__DPL39 > [data-direction]").forEach(function (row) {
      cleanupLogotypesRow(row);
      var direction = row.getAttribute("data-direction") || "forward";
      var list = row.querySelector(".styles_logotypes__list__kTdiT");
      if (!list) return;

      function update() {
        var containerRect = row.getBoundingClientRect();
        var listRect = list.getBoundingClientRect();
        var dir = direction === "backward" ? -1 : 1;
        var progress = Math.max(Math.min((listRect.y + listRect.height / 2) / window.innerHeight, 1), 0);

        if (containerRect.width >= listRect.width) {
          list.style.transform = "translateX(0%)";
          return;
        }

        if (listRect.y - listRect.height <= window.innerHeight && listRect.y + listRect.height > 0) {
          list.style.transform = "translateX(" + ((dir - progress * dir) * 20) + "%)";
        }
      }

      logotypesScrollUpdates.push(update);
      update();
    });
  }

  function initLogotypesReveal() {
    var section = document.querySelector(".styles_section__fxD_H");
    if (!section) return;

    var nodes = section.querySelectorAll('.styles_animation__F7J3U[data-effect]');
    if (!nodes.length) return;

    function revealAll() {
      nodes.forEach(revealScrollAnimation);
    }

    if (!("IntersectionObserver" in window)) {
      revealAll();
      return;
    }

    if (section.__msLogotypesObs) section.__msLogotypesObs.disconnect();

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        revealAll();
        obs.disconnect();
        section.__msLogotypesObs = null;
      });
    }, { threshold: 0.15 });

    section.__msLogotypesObs = obs;
    obs.observe(section);

    var rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) revealAll();
  }

  function initLogotypes() {
    initLogotypesScroll();
    initLogotypesReveal();
  }

  var FOOTER_NAV = [
    { match: /multicard/i, key: "nav.multicard" },
    { match: /vitrina-promo/i, key: "nav.vitrina" },
    { match: /sistema-promo/i, key: "nav.sistema" },
    { match: /gift-project/i, key: "nav.gift" },
    { match: /trade-marketing/i, key: "nav.trade" },
    { match: /about(?:\/|$)/i, key: "nav.about" },
    { match: /blog(?:\/|$)/i, key: "nav.blog" },
    { match: /contacts(?:\/|$)/i, key: "nav.contacts" },
  ];

  function refreshFooterNav() {
    document.querySelectorAll(
      ".styles_footer__navigation__jJ75m a, .styles_footer__navigationMobile__cPjLv a"
    ).forEach(function (link) {
      var href = link.getAttribute("href") || "";
      for (var i = 0; i < FOOTER_NAV.length; i++) {
        if (FOOTER_NAV[i].match.test(href)) {
          var label = i18n(FOOTER_NAV[i].key, link.textContent);
          if (label) link.textContent = label;
          break;
        }
      }
    });
    document.querySelectorAll('footer input[placeholder="Адрес эл. почты"]').forEach(function (input) {
      input.setAttribute("data-i18n-placeholder", "form.email");
      var ph = i18n("form.email", input.getAttribute("placeholder"));
      if (ph) input.setAttribute("placeholder", ph);
    });
  }

  function createSlider(el, opts) {
    var wrap = el.querySelector(".swiper-wrapper");
    var slides = directSlides(wrap);
    if (!wrap || slides.length < 1) return null;

    var index = 0;
    var timer = null;
    var autoplay = opts.autoplay || 0;
    var loop = !!opts.loop;
    var paused = false;

    function maxIndex() {
      if (opts.enabled && !opts.enabled()) return 0;
      var perView = typeof opts.slidesPerView === "function" ? opts.slidesPerView() : opts.slidesPerView;
      return Math.max(0, Math.ceil(slides.length - perView - 0.001));
    }

    var pager = null;
    function renderPager() {
      if (!opts.pagination) return;
      if (!pager) {
        pager = document.createElement("div");
        pager.className = "swiper-pagination swiper-pagination-clickable swiper-pagination-bullets swiper-pagination-horizontal";
        el.appendChild(pager);
        pager.addEventListener("click", function (e) {
          var b = e.target.closest(".swiper-pagination-bullet");
          if (!b) return;
          go(Array.prototype.indexOf.call(pager.children, b), true);
        });
      }
      var count = maxIndex() + 1;
      if (pager.children.length !== count) {
        pager.innerHTML = new Array(count + 1).join('<span class="swiper-pagination-bullet"></span>');
      }
      pager.classList.toggle("swiper-pagination-lock", count <= 1);
      Array.prototype.forEach.call(pager.children, function (b, i) {
        b.classList.toggle("swiper-pagination-bullet-active", i === index);
      });
    }

    function apply() {
      if (opts.layout) opts.layout();
      var perView = typeof opts.slidesPerView === "function" ? opts.slidesPerView() : opts.slidesPerView;
      var slideW = slides[0].getBoundingClientRect().width;
      var gap = 0;
      if (slides[1]) {
        var r0 = slides[0].getBoundingClientRect();
        var r1 = slides[1].getBoundingClientRect();
        gap = Math.max(0, r1.left - r0.right);
      }
      // Prefer explicit margin when slides sit in one row before transform
      if (!gap && slides[0]) {
        gap = parseFloat(getComputedStyle(slides[0]).marginRight) || 0;
      }
      var offset = index * (slideW + gap);
      if (opts.clampToEnd) {
        var cs = getComputedStyle(el);
        var visible = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        var total = slides.length * (slideW + gap) - gap;
        offset = Math.max(0, Math.min(offset, total - visible));
      }
      if (opts.enabled && !opts.enabled()) offset = 0;
      wrap.style.transform = offset ? "translate3d(" + (-offset) + "px,0,0)" : "";
      if (opts.pagination) slides.forEach(function (sl, i) {
        sl.classList.toggle("swiper-slide-active", i === index);
        sl.classList.toggle("swiper-slide-next", i === index + 1);
      });
      renderPager();
      if (opts.onChange) opts.onChange(index);
      if (opts.prevBtn) opts.prevBtn.classList.toggle("swiper-button-disabled", !loop && index <= 0);
      if (opts.nextBtn) opts.nextBtn.classList.toggle("swiper-button-disabled", !loop && index >= maxIndex());
    }

    function go(n, user) {
      var max = maxIndex();
      if (loop && slides.length > 1) {
        if (n > max) n = 0;
        if (n < 0) n = max;
      } else {
        n = Math.max(0, Math.min(max, n));
      }
      index = n;
      apply();
      if (user) restartAutoplay();
    }

    function next(user) { go(index + 1, user); }
    function prev(user) { go(index - 1, user); }

    function restartAutoplay() {
      if (!autoplay) return;
      clearInterval(timer);
      if (paused) return;
      timer = setInterval(function () { next(false); }, autoplay);
    }

    function bind(btn, fn) {
      if (!btn) return;
      btn.addEventListener("click", function () { fn(true); });
    }

    bind(opts.prevBtn, prev);
    bind(opts.nextBtn, next);

    if (opts.swipe) {
      var sx = null, sy = null;
      el.addEventListener("touchstart", function (e) {
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      }, { passive: true });
      el.addEventListener("touchend", function (e) {
        if (sx === null) return;
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        sx = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)(true);
      }, { passive: true });
    }
    if (opts.pagination) el.classList.add("swiper-initialized", "swiper-horizontal");

    el.addEventListener("mouseenter", function () { paused = true; clearInterval(timer); });
    el.addEventListener("mouseleave", function () { paused = false; restartAutoplay(); });

    window.addEventListener("resize", function () {
      index = Math.min(index, maxIndex());
      apply();
    });

    apply();
    restartAutoplay();

    return { go: go, next: next, prev: prev, restart: restartAutoplay, getIndex: function () { return index; } };
  }

  // Главная: каждый блок вместе с заголовком группы помещается в один экран под шапкой. Раскладку под низкие экраны
  // задают стили, скрипт убирает только остаток. Масштаб ставим на содержимое контейнера, чтобы края блоков не съезжали.
  function initFitScreen() {
    // В общей секции баннер консультации масштабируется отдельно от продукта.
    var containers = document.querySelectorAll("#main.ms-fit > section > .styles_container__Dhmrf");
    if (!containers.length) return;
    var GAP = 8; // отступ от шапки и от нижнего края экрана
    var MIN = 0.74; // мельче текст уже не читается
    var probe = document.createElement("div"); // 100svh: не скачет, когда телефон прячет адресную строку
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    var last = "";

    function headerHeight() {
      var h = 0;
      document.querySelectorAll("header, header *").forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.height && r.height < 200 && /fixed|sticky/.test(getComputedStyle(el).position)) h = Math.max(h, r.height);
      });
      return h;
    }

    function fit() {
      var room = probe.offsetHeight - headerHeight() - GAP * 2;
      // на ширине 450–700px rem крупнее обычных 10px, поэтому сжимать можно сильнее
      var min = Math.min(MIN, MIN * 10 / parseFloat(getComputedStyle(document.documentElement).fontSize));
      containers.forEach(function (container) {
        var kids = Array.prototype.slice.call(container.children);
        function scale(z) { kids.forEach(function (el) { el.style.zoom = z === 1 ? "" : z; }); }
        function fits() {
          var top = Infinity;
          var bottom = -Infinity;
          kids.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.height) { top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); }
          });
          return bottom - top <= room;
        }
        scale(1);
        if (fits()) return;
        // после сжатия строки переносятся иначе, поэтому ищем самый крупный подходящий масштаб делением пополам
        var low = min;
        var high = 1;
        for (var i = 0; i < 6; i++) {
          var mid = (low + high) / 2;
          scale(mid);
          if (fits()) low = mid; else high = mid;
        }
        scale(low); // без округления: от тысячной доли может добавиться строка
      });
    }

    function onResize() {
      var now = window.innerWidth + "x" + probe.offsetHeight + "x" + Math.round(headerHeight());
      if (now !== last) { last = now; fit(); }
    }

    onResize();
    window.addEventListener("resize", onResize);
    window.addEventListener("load", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    // высота шапки меняется плавно, уже после resize
    if (window.ResizeObserver) {
      var headerWatch = new ResizeObserver(function () { requestAnimationFrame(onResize); });
      document.querySelectorAll("header").forEach(function (el) { headerWatch.observe(el, { box: "border-box" }); });
    }
    // перевод меняет длину текстов: язык и снятие i18n-pending видны на <html>
    new MutationObserver(function () { requestAnimationFrame(fit); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "class"] });
  }

  // Баннер на главной: слайды сменяются плавно, полоса на вкладке показывает время до смены.
  // Переключает конец самой полосы, поэтому они не могут разойтись.
  function initHero() {
    var root = document.querySelector(".ms-hero");
    if (!root) return;
    var DURATION = 9000;
    var HOVER_DELAY = 150; // курсор, задевший баннер мимоходом, его не останавливает
    var slides = Array.prototype.slice.call(root.querySelectorAll(".ms-hero__slide"));
    var tabs = Array.prototype.slice.call(root.querySelectorAll(".ms-hero__tab"));
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var index = 0;
    var bar = null;
    var hovered = false;
    var focused = false;
    var hoverTimer = 0;

    function syncPause() {
      root.classList.toggle("is-paused", hovered || focused);
      if (!bar) return;
      if (hovered || focused) bar.pause();
      else if (bar.playState === "paused") bar.play();
    }

    function show(next) {
      index = (next + slides.length) % slides.length;
      slides.forEach(function (slide, i) { slide.classList.toggle("is-active", i === index); });
      tabs.forEach(function (tab, i) {
        tab.classList.toggle("is-active", i === index);
        tab.setAttribute("aria-current", i === index ? "true" : "false");
      });
      if (bar) bar.cancel();
      bar = null;
      if (still) return;
      bar = tabs[index].querySelector("i").animate(
        [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
        { duration: DURATION }
      );
      bar.onfinish = function () { show(index + 1); };
      syncPause();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { show(i); });
    });

    // Пауза: курсор над самой плашкой (не над полями и вкладками) или фокус с клавиатуры.
    // Класс is-paused останавливает движение внутри плашки, см. motion.css. На тач-экране «ухода» курсора нет, его не учитываем
    var track = root.querySelector(".ms-hero__slides");
    track.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () { hovered = true; syncPause(); }, HOVER_DELAY);
    });
    track.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      hovered = false;
      syncPause();
    });
    root.addEventListener("focusin", function (e) {
      focused = e.target.matches(":focus-visible");
      syncPause();
    });
    root.addEventListener("focusout", function () { focused = false; syncPause(); });

    // Листание пальцем
    var startX = 0;
    var startY = 0;
    track.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    track.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    show(0);
  }

  function casesSlidesPerView() {
    var w = window.innerWidth;
    // Matches live Swiper breakpoints on .styles_slider__V0zHI
    if (w <= 700) return 1.2;
    if (w <= 1100) return 2;
    return 4;
  }

  function layoutCasesSlides(el, slides) {
    var perView = casesSlidesPerView();
    var gap = 16;
    var cs = getComputedStyle(el);
    var padL = parseFloat(cs.paddingLeft) || 0;
    var padR = parseFloat(cs.paddingRight) || 0;
    var inner = el.getBoundingClientRect().width - padL - padR;
    var slideW = Math.max(0, (inner - gap * Math.max(0, perView - 1)) / perView);
    slides.forEach(function (slide) {
      slide.style.width = slideW + "px";
      slide.style.marginRight = gap + "px";
      slide.style.flexShrink = "0";
    });
  }

  function initCasesSliders() {
    document.querySelectorAll(".styles_slider__V0zHI").forEach(function (el) {
      var wrap = el.querySelector(".swiper-wrapper");
      var slides = directSlides(wrap);
      if (!slides.length) return;
      wrap.style.display = "flex";
      createSlider(el, {
        slidesPerView: casesSlidesPerView,
        loop: false,
        pagination: true,
        swipe: true,
        clampToEnd: true,
        layout: function () { layoutCasesSlides(el, slides); },
      });
    });
  }

  // Swiper-like sliders that are a grid on wide screens and swipeable carousels on narrow ones
  // (msforyou.ru: product "benefits" <=1100px, team members on /about <=700px).
  function initResponsiveSlider(selector, perView, enabled) {
    document.querySelectorAll(selector).forEach(function (el) {
      var wrap = el.querySelector(".swiper-wrapper");
      var slides = directSlides(wrap);
      if (!slides.length) return;
      createSlider(el, {
        slidesPerView: perView,
        loop: false,
        pagination: true,
        swipe: true,
        clampToEnd: true,
        enabled: enabled,
        layout: function () {
          if (!enabled()) {
            wrap.style.display = "";
            slides.forEach(function (sl) { sl.style.width = ""; sl.style.marginRight = ""; sl.style.flexShrink = ""; });
            return;
          }
          var cs = getComputedStyle(el);
          var inner = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
          var pv = perView();
          var w = (inner - 16 * (pv - 1)) / pv; // Swiper: (size - (perView - 1) * spaceBetween) / perView
          wrap.style.display = "flex";
          slides.forEach(function (sl) { sl.style.width = w + "px"; sl.style.marginRight = "16px"; sl.style.flexShrink = "0"; });
        },
      });
    });
  }

  function initBenefitsSliders() {
    initResponsiveSlider(".styles_slider__tmRyF",
      function () { return window.innerWidth <= 700 ? 1 : 2; },
      function () { return window.innerWidth <= 1100; });
    initResponsiveSlider(".styles_slider__SgKRS",
      function () { return 1.2; },
      function () { return window.innerWidth <= 700; });
  }

  var accordionContent = null;

  function pageKey() {
    var path = (location.pathname || "").replace(/\\/g, "/").toLowerCase();
    var href = (location.href || "").toLowerCase();
    if (path.indexOf("about") >= 0 || href.indexOf("/about") >= 0) return "about";
    if (path.indexOf("contacts") >= 0 || href.indexOf("/contacts") >= 0) return "contacts";
    return "";
  }

  function loadAccordionContent() {
    accordionContent = {};
    return Promise.resolve(accordionContent);
  }

  function accordionLookup(page, gi, ii, title) {
    if (window.MS_I18N && window.MS_I18N.t) {
      var byIndex = window.MS_I18N.t("accordion." + gi + "." + ii);
      if (byIndex) return byIndex;
      if (title) {
        var byTitle = window.MS_I18N.t("accordion." + gi + "." + title);
        if (byTitle) return byTitle;
      }
      if (currentLang() !== "ru") return "";
    }
    if (!accordionContent || !page) return "";
    var fallbackKeys = [
      page + "::" + gi + "::" + ii,
      page + "::" + gi + "::" + title,
    ];
    for (var i = 0; i < fallbackKeys.length; i++) {
      if (accordionContent[fallbackKeys[i]]) return accordionContent[fallbackKeys[i]];
    }
    return "";
  }

  function setAccordionItemState(item, on) {
    var state = on ? "active" : "inactive";
    item.setAttribute("data-state", state);
    item.querySelectorAll("[data-state]").forEach(function (node) {
      if (node !== item) node.setAttribute("data-state", state);
    });
  }

  function toggleAccordionBody(item, show) {
    var body = item.querySelector(".styles_accordion__body__sxFwu, .styles_accordion__body__U_bWV");
    if (body) body.style.display = show ? "" : "none";
  }

  function ensureAccordionBody(item, html) {
    var body = item.querySelector(".styles_accordion__body__sxFwu, .styles_accordion__body__U_bWV");
    if (!body && html) {
      body = document.createElement("div");
      body.className = "styles_accordion__body__U_bWV styles_accordion__body__sxFwu";
      body.setAttribute("data-state", item.getAttribute("data-state") || "inactive");
      body.innerHTML = html;
      item.appendChild(body);
    } else if (body && html && !body.innerHTML.trim()) {
      body.innerHTML = html;
    }
    return body;
  }

  function initCollapseAccordions() {
    var page = pageKey();
    document.querySelectorAll(".styles_accordion__CzcIh").forEach(function (group, gi) {
      var items = group.querySelectorAll(".styles_accordion__item__7b8Bb");
      items.forEach(function (item, ii) {
        var titleEl = item.querySelector(".styles_typography_variant_h5__xudRt");
        var title = titleEl ? titleEl.textContent.trim() : "";
        var html = accordionLookup(page, gi, ii, title);
        if (item.getAttribute("data-state") === "active") {
          ensureAccordionBody(item, html);
        }
        toggleAccordionBody(item, item.getAttribute("data-state") === "active");

        var head = item.querySelector(".styles_accordion__header__BdbhF");
        if (!head) return;
        head.addEventListener("click", function () {
          var isActive = item.getAttribute("data-state") === "active";
          items.forEach(function (it) {
            if (it === item) return;
            setAccordionItemState(it, false);
            toggleAccordionBody(it, false);
          });
          if (isActive) {
            setAccordionItemState(item, false);
            toggleAccordionBody(item, false);
            return;
          }
          setAccordionItemState(item, true);
          var currentTitle = titleEl ? titleEl.textContent.trim() : "";
          var bodyHtml = accordionLookup(page, gi, ii, currentTitle);
          ensureAccordionBody(item, bodyHtml);
          toggleAccordionBody(item, true);
        });
      });
    });
  }

  function initFooterNavAccordion(group) {
    var item = group.querySelector(".styles_accordion__item__7b8Bb");
    if (!item) return;
    var head = item.querySelector(".styles_accordion__header__BdbhF, .styles_accordion__header__2GyEV");
    if (!head) return;
    var sourceNav = document.querySelector(".styles_footer__navigation__jJ75m");
    head.addEventListener("click", function () {
      var on = item.getAttribute("data-state") !== "active";
      setAccordionItemState(item, on);
      if (!on) {
        toggleAccordionBody(item, false);
        return;
      }
      var navHtml = sourceNav
        ? '<div class="styles_navigation__uf2pv styles_navigation__fNf91">' + sourceNav.innerHTML + "</div>"
        : "";
      ensureAccordionBody(item, navHtml);
      toggleAccordionBody(item, true);
    });
  }

  function initAccordions() {
    loadAccordionContent().then(function () {
      initCollapseAccordions();
      refreshI18nDynamicContent();
    });

    document.querySelectorAll(".styles_accordion__M5FJY").forEach(function (group) {
      if (group.classList.contains("styles_accordion__CzcIh")) return;

      if (group.closest(".styles_footer__navigationMobile__cPjLv")) {
        initFooterNavAccordion(group);
        return;
      }

      var items = group.querySelectorAll(".styles_accordion__item__7b8Bb");
      items.forEach(function (item) {
        var head = item.querySelector(".styles_accordion__header__BdbhF, .styles_address__header__iKobh");
        if (!head) return;
        head.addEventListener("click", function () {
          items.forEach(function (it) {
            var on = it === item;
            setAccordionItemState(it, on);
            toggleAccordionBody(it, on);
          });
        });
      });
    });
  }

  function initMarquees() {
    initLogotypes();
  }

  // офисы: кнопка города показывает его карту и адрес
  function initOffices() {
    document.querySelectorAll(".ms-of").forEach(function (root) {
      root.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-office]");
        if (!btn) return;
        var key = btn.getAttribute("data-office");
        root.querySelectorAll("[data-office]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        root.querySelectorAll("[data-office-item]").forEach(function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-office-item") === key);
        });
      });
    });
  }

  function initMenu() {
    // Селекторы проверяются по очереди: querySelector со списком через запятую вернул бы
    // первый элемент по порядку в документе — скрытую на телефоне десктопную кнопку
    // «Консультация», и меню на мобильных не открывалось.
    var burger = document.querySelector(".styles_trigger__SV0h6") ||
      document.querySelector('header [aria-label="Меню"]');
    var buttons = document.querySelectorAll(".styles_header__actionsMobile__LMDnf button[aria-haspopup='dialog']");
    if (!burger && buttons.length) burger = buttons[buttons.length - 1];

    var backdrop = document.createElement("div");
    backdrop.className = "menu-backdrop";
    document.body.appendChild(backdrop);

    function closeMenu() {
      document.body.classList.remove("menu-open");
      if (burger) burger.setAttribute("aria-expanded", "false");
    }
    function toggleMenu() {
      document.body.classList.toggle("menu-open");
      if (burger) burger.setAttribute("aria-expanded", document.body.classList.contains("menu-open") ? "true" : "false");
    }
    if (burger) burger.addEventListener("click", toggleMenu);
    backdrop.addEventListener("click", closeMenu);
    document.querySelectorAll(".styles_header__navigation__pVykP a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }

  function initDialogs() {
    if (window.MSLeadPopup || document.querySelector('script[src*="lead-popup.js"]')) return; // заявки открывает lead-popup.js
    var backdrop = document.createElement("div");
    backdrop.className = "ms-dialog-backdrop";
    backdrop.hidden = true;

    var dialog = document.createElement("div");
    dialog.className = "ms-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.hidden = true;

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ms-dialog__close";
    closeBtn.setAttribute("aria-label", "Закрыть");
    closeBtn.textContent = "×";

    var title = document.createElement("h2");
    title.className = "ms-dialog__title";

    var body = document.createElement("div");
    body.className = "ms-dialog__body";

    dialog.appendChild(closeBtn);
    dialog.appendChild(title);
    dialog.appendChild(body);
    document.body.appendChild(backdrop);
    document.body.appendChild(dialog);

    function close() {
      backdrop.classList.remove("is-open");
      dialog.classList.remove("is-open");
      backdrop.hidden = true;
      dialog.hidden = true;
      document.body.style.overflow = "";
    }

    function open(opts) {
      title.textContent = opts.title || "Обратная связь";
      body.innerHTML = "";
      if (opts.form) {
        var clone = opts.form.cloneNode(true);
        clone.removeAttribute("id");
        clone.hidden = false;
        clone.querySelectorAll(".msf-error, .msf-hp").forEach(function (n) { n.remove(); });
        clone.querySelectorAll("[aria-invalid]").forEach(function (n) { n.removeAttribute("aria-invalid"); });
        clone.querySelectorAll(".msf-invalid").forEach(function (n) { n.classList.remove("msf-invalid"); });
        if (opts.formId) clone.setAttribute("data-ms-form", opts.formId);
        body.appendChild(clone);
        if (window.MSForms) window.MSForms.attach(clone);
      } else if (opts.html) {
        body.innerHTML = opts.html;
      }
      backdrop.hidden = false;
      dialog.hidden = false;
      requestAnimationFrame(function () {
        backdrop.classList.add("is-open");
        dialog.classList.add("is-open");
      });
      document.body.style.overflow = "hidden";
    }

    closeBtn.addEventListener("click", close);
    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });

    var footerForm = document.querySelector("#consultation form, footer form.styles_form__puEML");
    document.querySelectorAll('button[aria-haspopup="dialog"], header button[aria-haspopup="dialog"]').forEach(function (btn) {
      if (btn.closest(".styles_header__inner__cNScH") && btn.textContent.indexOf("Консультация") >= 0) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          open({ title: i18n("nav.consultation", "Консультация"), form: footerForm, formId: "popup-consultation" });
        });
        return;
      }
      if (/демо/i.test(btn.textContent)) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          open({ title: i18n("msf.popup.demo", "Записаться на демо"), form: footerForm, formId: "popup-demo" });
        });
        return;
      }
      if (btn.classList.contains("styles_trigger__SV0h6")) return;
      if (btn.closest(".styles_filters__YFhwR")) return; // blog filters have their own popovers
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var target = document.getElementById("consultation") || document.querySelector("footer");
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function initCheckboxes() {
    if (window.MSForms) return; // forms.js handles consent checkboxes (delegated, popups included)
    document.querySelectorAll(".styles_checkbox__470q4").forEach(function (btn) {
      var input = btn.parentElement && btn.parentElement.querySelector('input[type="checkbox"]');
      if (!input) return;
      btn.addEventListener("click", function () {
        var checked = btn.getAttribute("data-state") === "checked";
        var next = !checked;
        btn.setAttribute("data-state", next ? "checked" : "unchecked");
        btn.setAttribute("aria-checked", next ? "true" : "false");
        input.checked = next;
      });
    });
  }

  function initForms() {
    if (window.MSForms) return; // forms.js is the forms master
    document.addEventListener("submit", function (e) {
      var form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      console.info("form", data);
      var note = form.querySelector("[data-form-status]");
      if (!note) {
        note = document.createElement("p");
        note.setAttribute("data-form-status", "");
        note.style.marginTop = "1.2rem";
        form.appendChild(note);
      }
      note.textContent = form.getAttribute("action")
        ? i18n("form.sending", "Отправка…")
        : i18n("form.stub", "Форма собрана. Подключите action в forms/README.md.");
    }, true);
  }

  function refreshI18nDynamicContent() {
    var page = pageKey();
    document.querySelectorAll(".styles_accordion__CzcIh").forEach(function (group, gi) {
      group.querySelectorAll(".styles_accordion__item__7b8Bb").forEach(function (item, ii) {
        var titleEl = item.querySelector(".styles_typography_variant_h5__xudRt");
        var title = titleEl ? titleEl.textContent.trim() : "";
        var html = accordionLookup(page, gi, ii, title);
        var body = item.querySelector(".styles_accordion__body__sxFwu, .styles_accordion__body__U_bWV");
        if (body && html) body.innerHTML = html;
      });
    });
    fixLocalImages();
  }

  document.addEventListener("ms:i18n", function () {
    fixLocalImages();
    refreshI18nDynamicContent();
    refreshFooterNav();
    scheduleScrollAnimations();
    initLogotypes();
  });

  ready(function () {
    whenPageVisible(function () {
      initMarquees();
      initHero();
      initFitScreen();
      initCasesSliders();
      initBenefitsSliders();
      initAccordions();
      initOffices();
      initMenu();
      initDialogs();
      initCheckboxes();
      initForms();
      fixLocalImages();
      refreshFooterNav();
      refreshI18nDynamicContent();
      scheduleScrollAnimations();
      window.setTimeout(scheduleScrollAnimations, 150);
      window.setTimeout(scheduleScrollAnimations, 600);
    });
  });
})();
