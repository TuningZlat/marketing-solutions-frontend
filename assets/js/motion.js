/* Анимации при прокрутке на всех страницах. Постоянные движения и наведение: assets/css/motion.css.
   Без скрипта и при отключенных в системе анимациях все содержимое видно сразу. */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
  var SPRING = "cubic-bezier(0.34, 1.5, 0.64, 1)";

  // Откуда элемент приходит на свое место. translate / rotate / scale не затирают transform из стилей.
  var FROM = {
    rise: { css: { opacity: 0, translate: "0 3.2rem" }, ms: 900, ease: EASE },
    up: { css: { opacity: 0, translate: "0 12rem" }, ms: 1200, ease: EASE },
    left: { css: { opacity: 0, translate: "-1.6rem 0" }, ms: 700, ease: EASE },
    right: { css: { opacity: 0, translate: "1.6rem 0" }, ms: 700, ease: EASE },
    pop: { css: { opacity: 0, scale: "0.6" }, ms: 600, ease: SPRING },
    turn: { css: { opacity: 0, translate: "0 5rem", rotate: "-20deg" }, ms: 1100, ease: EASE },
    fan: { css: { opacity: 0, rotate: "-16deg" }, ms: 1000, ease: SPRING },
    fade: { css: { opacity: 0 }, ms: 800, ease: "ease" }
  };

  // Сцены: [блок, [[что внутри, как появляется, задержка мс, шаг между соседями мс], …]]
  var SCENES = [
    // Мультикарта: сообщение пришло, карта открылась, призы выбраны
    [".ms-group", [[":scope > *", "rise", 0, 100]]],
    [".ms-tr__card", [["img", "rise", 0, 0], [".ms-tr__did, .ms-tr__res", "rise", 200, 120]]],
    [".ms-tr__res", [], [["b", 0]]],
    [".ms-p__split", [["h2, .ms-p__logo", "rise", 0, 90]]],
    [".ms-p__more", [[".ms-p__text, .ms-p__btn", "rise", 0, 90]]],
    [".ms-steps", [[".ms-step", "rise", 0, 160], [".ms-step__gift", "pop", 350, 0], [".ms-card", "turn", 700, 0], [".ms-brands i", "pop", 1000, 90]]],
    [".ms-terms", [[":scope > li", "rise", 0, 100]]],
    [".ms-cta", [[".ms-cta__body > *", "rise", 0, 100], [".ms-cta__card", "rise", 200, 0], [".ms-cta__cards > i", "fan", 250, 120], [".ms-cta__cards > .ms-card", "turn", 150, 0], [".ms-cta__pic", "up", 150, 0]]],
    [".ms-br__head", [["h2, .ms-br__logo", "rise", 0, 100]]],
    // Система Промо
    [".ms-sp__top", [[".ms-sp__logo, h2, .ms-p__text, .ms-p__btns", "rise", 0, 100]]],
    [".ms-sp__panel", [[":scope > li > *", "rise", 100, 60]]],
    [".ms-sp__law", [["h3", "rise", 0, 0], ["li", "rise", 150, 110]]],
    [".ms-sp__extra", [[":scope > li", "rise", 0, 110]]],
    // zakazpodarka.ru
    [".ms-zp__panel", [[".ms-card", "rise", 0, 0], [".ms-gift", "pop", 350, 150]]],
    [".ms-zp__body", [[".ms-p__logo, h2, .ms-p__text", "rise", 0, 90], [".ms-list > li", "rise", 250, 110], [".ms-p__btn", "rise", 700, 0]]],
    // Gift Project
    [".ms-gp__pic", [[".ms-laptop", "up", 0, 0]]],
    [".ms-gp__head", [[".ms-p__logo, h2, .ms-p__text", "rise", 0, 90], [".ms-gp__nums > li", "pop", 350, 120], [".ms-p__btn", "rise", 700, 0]]],
    [".ms-gp__tiles", [[":scope > li", "rise", 0, 90]]],
    // О компании
    [".ms-co__cards", [[":scope > li", "rise", 0, 120]], [[".ms-co__res b", 0]]],
    [".ms-co__card", [["img", "rise", 0, 0], [".ms-co__card > p, .ms-co__res", "rise", 200, 120]]],
    [".ms-co__docs", [[":scope > li", "rise", 0, 100]]],
    [".ms-co__foot", [[".ms-co__btn", "rise", 0, 0]]],
    // Витрина промо: сначала минусы, потом плюсы
    [".ms-vp__head", [[".ms-vp__logo, h2, .ms-p__text, .ms-p__btns", "rise", 0, 100]]],
    [".ms-vp__pic", [[".ms-catalog", "up", 0, 0]]],
    [".ms-vp__tiles", [[".ms-vp__tile", "up", 0, 130]]],
    // Офисы
    [".ms-of", [[".ms-of__head > *", "rise", 0, 100], [".ms-of__tabs > button", "pop", 100, 90], [".ms-of__card", "rise", 450, 0]]],

    // Страницы продуктов, «О компании», СМИ
    [".styles_block__tags__fWopH", [[":scope > *", "pop", 0, 80]]],
    [".styles_block__tiles__1S12O", [[":scope > *", "rise", 0, 110]]],
    [".styles_steps__hfGAA", [[":scope > *", "rise", 0, 130]]],
    [".styles_list__5x_56", [[":scope > *", "rise", 0, 110]]],
    [".styles_fact__wa_1m", [], [[".styles_typography_variant_h2__v051Z", 0]]],
    [".styles_island__OdxfZ", [], [[":scope > .styles_typography_variant_h2__v051Z", 0]]],

    // Новые блоки продуктовых страниц (assets/css/product.css)
    [".pp-hero__body", [[":scope > *", "rise", 0, 90]]],
    [".pp-app", [[".pp-app__phone", "up", 100, 0], [".pp-cardstage", "turn", 100, 0], [".pp-catalog", "up", 100, 0]], [[".pp-app__bal b", 300]]],
    [".pp-orbit", [[":scope > i", "pop", 500, 90]]],
    [".pp-panel", [[":scope > li", "rise", 100, 80]]],
    [".pp-head", [[":scope > *", "rise", 0, 90]]],
    [".pp-chain__list", [[":scope > li", "pop", 0, 110]]],
    [".pp-cmp", [[".pp-cmp__col--no li", "left", 0, 90], [".pp-cmp__col--yes li", "rise", 300, 110]]],
    [".pp-ai__list", [[":scope > li", "rise", 0, 90]]],
    [".pp-law__list", [[":scope > li", "rise", 0, 110]]],
    [".pp-law__extra", [[":scope > li", "right", 100, 100]]],
    [".pp-steps", [[":scope > li", "rise", 0, 140]]],
    [".pp-send", [[".pp-send__msg", "pop", 200, 220]]],
    [".pp-int", [[":scope > *", "rise", 0, 140]]],
    [".pp-terms", [[":scope > li", "rise", 0, 100]]],

    // Трейд-маркетинг
    [".tt-h2", [[":scope", "rise", 0, 0]]],
    [".tt-hero__media", [[":scope", "rise", 0, 0]]],
    [".tt-lottery__maze", [[":scope", "pop", 0, 0]]],
    [".tt-lottery__question", [[":scope", "rise", 0, 0]]],
    [".tt-pains__list", [[":scope > li", "rise", 0, 90]]],
    [".tt-ind__grid", [[":scope > li", "rise", 0, 80]]],
    [".tt-how__grid", [[":scope > li", "rise", 0, 130]]],
    [".tt-steps__grid", [[":scope > li", "rise", 0, 110]]],
    [".tt-faq__list", [[":scope > *", "rise", 0, 80]]],
    [".tm-case", [[":scope", "rise", 0, 0]]]
  ];

  // Блоки, где что-то движется постоянно: вне экрана движение стоит на паузе
  var LIVE = ".ms-hero, .ms-steps, .ms-cta--multicard, .ms-cta--gift, .ms-zp__panel, .pp-hero, .pp-chain, .pp-ai, .pp-marquee, .pp-send, .pp-int, .pp-steps, .pp-cta, .pp-x";

  // В сравнении меняется только результат справа от стрелки.
  function count(el, delay) {
    var node = Array.prototype.find.call(el.childNodes, function (n) { return n.nodeType === 3 && /\d\d/.test(n.data); });
    if (!node) return;
    var text = node.data;
    var trade = el.closest(".ms-tr__res");
    var number = trade ? /\d+(?=%?$)/ : /\d+/;
    var target = Number(text.match(number)[0]);
    var start = trade ? (text.includes("→") ? parseInt(text, 10) : 0)
                      : Math.pow(10, String(target).length - 1);
    if (trade) el.setAttribute("aria-label", text);
    var t0 = performance.now() + delay;
    function frame(now) {
      var p = Math.min(1, Math.max(0, (now - t0) / 1400));
      var value = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
      node.data = p < 1 ? text.replace(number, value) : text;
      if (p < 1) requestAnimationFrame(frame);
    }
    node.data = text.replace(number, start);
    requestAnimationFrame(frame);
  }

  function init() {
    var plays = new Map();
    var enter = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        enter.unobserve(entry.target);
        var scene = plays.get(entry.target);
        scene.moves.forEach(function (a) { a.play(); });
        scene.counts.forEach(function (c) {
          entry.target.querySelectorAll(c[0]).forEach(function (el) { count(el, c[1]); });
        });
      });
    }, { rootMargin: "0px 0px -6% 0px" });

    SCENES.forEach(function (scene) {
      document.querySelectorAll(scene[0]).forEach(function (root) {
        // то, что уже прокрутили (переход по якорю, возврат назад), не прячем
        if (root.getBoundingClientRect().bottom < 0) return;
        var moves = [];
        scene[1].forEach(function (m) {
          var from = FROM[m[1]];
          root.querySelectorAll(m[0]).forEach(function (el, i) { moves.push(prepare(el, from, m[2] + i * m[3])); });
          if (m[0] === ":scope") moves.push(prepare(root, from, m[2]));
        });
        plays.set(root, { moves: moves, counts: scene[2] || [] });
        enter.observe(root);
      });
    });

    var live = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.classList.toggle("is-live", entry.isIntersecting); });
    });
    document.querySelectorAll(LIVE).forEach(function (el) { live.observe(el); });
  }

  function prepare(el, from, delay) {
    var a = el.animate([from.css, {}], { duration: from.ms, delay: delay, easing: from.ease, fill: "backwards" });
    a.pause();
    return a;
  }

  // пока переводы не подставлены, страница скрыта: ждем, иначе первый экран отыграет невидимым
  var html = document.documentElement;
  if (!html.classList.contains("i18n-pending")) return init();
  var wait = new MutationObserver(function () {
    if (html.classList.contains("i18n-pending")) return;
    wait.disconnect();
    init();
  });
  wait.observe(html, { attributes: true, attributeFilter: ["class"] });
})();
