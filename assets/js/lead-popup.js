/*
 * Попап заявки в стиле продукта.
 * Кнопки «Получить консультацию», «Оставить заявку», «Записаться на демо» и «Консультация» в шапке
 * открывают форму поверх страницы вместо прокрутки к подвалу.
 * Продукт берется из data-lead на кнопке или блоке, из блока главной (#hero-*, .ms-p--*) или из адреса страницы.
 * Тексты: ключи lp.* в locales/pages/_shared.json, русский дублирован здесь как запасной.
 */
(function () {
  "use strict";

  function t(key, fb) {
    var v = window.MS_I18N && window.MS_I18N.t ? window.MS_I18N.t(key) : "";
    return v || fb || "";
  }

  var THEMES = {
    general: {
      name: "Marketing Solutions",
      h: "Расскажите о задаче, подберем решение",
      a: ["Трейд-маркетинг для дилеров и дистрибьюторов", "Программы лояльности и выплаты участникам", "Подарки сотрудникам, клиентам и партнерам"],
    },
    trade: {
      name: "Трейд-маркетинг",
      h: "Обсудим программу для Ваших партнеров",
      a: ["Аналитика акций, прогноз охвата и бюджета", "План акций на квартал или полугодие", "Тексты, рассылки, ролики и макеты"],
      form: "trade",
    },
    multicard: {
      name: "Мультикарта+ za!podarkom",
      h: "Подарочные карты для сотрудников, их детей и партнеров",
      a: ["400+ брендов в каталоге сертификатов", "Гибкий номинал и дизайн на выбор", "Электронная или пластиковая карта"],
    },
    vitrina: {
      name: "Витрина промо",
      h: "Выплаты и призы в Вашей программе лояльности",
      a: ["400+ брендов электронных сертификатов", "Вывод на банковскую карту через СБП", "Внедрение через API или виджет от 1 недели"],
    },
    sistema: {
      name: "Система промо",
      h: "Мотивация всей цепочки продаж",
      a: ["Дистрибьюторы, дилеры и продавцы в одной программе", "Проверка чеков через ФНС и начисления автоматически", "Личный кабинет и приложение в стиле Вашего бренда"],
    },
    gift: {
      name: "Gift Project",
      h: "Страница с подарками от Вашей компании",
      a: ["Каталог подарков под задачи компании", "Оформление под Ваш бренд и повод", "Поддержка получателей"],
    },
    zakaz: {
      name: "zakazpodarka",
      h: "Сайт для покупки Мультикарт+",
      a: ["Моментальная доставка", "Персональный дизайн", "Онлайн-покупка"],
    },
  };

  // графика продукта: только разметка, рисует CSS
  var ART = {
    general: '<i class="lp-o lp-o--1"></i><i class="lp-o lp-o--2"></i><i class="lp-o lp-o--3"></i>',
    trade: '<span class="lp-bars"><i></i><i></i><i></i><i></i><i></i></span>',
    multicard: '<span class="lp-card lp-card--back"></span><span class="lp-card"><b>+</b><i></i></span>',
    vitrina: '<span class="lp-tiles"><i></i><i></i><i></i><i></i><i></i><i></i></span><b class="lp-big">400+</b>',
    sistema: '<span class="lp-note"><i></i><b>+350</b></span><span class="lp-note lp-note--2"><i></i><b>+120</b></span>',
    gift: '<span class="lp-win"><span class="lp-win__bar"><i></i><i></i><i></i></span><span class="lp-win__grid"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>',
    zakaz: '<span class="lp-box"><i class="lp-box__lid"></i><i class="lp-box__body"></i><i class="lp-box__bow"></i></span>',
  };

  var BY_PATH = [
    [/\/products\/trade-marketing\//, "trade"],
    [/\/products\/multicard\//, "multicard"],
    [/\/products\/vitrina-promo\//, "vitrina"],
    [/\/products\/sistema-promo\//, "sistema"],
    [/\/products\/gift-project\//, "gift"],
    [/\/products\/zakazpodarka\//, "zakaz"],
  ];

  function themeFor(el) {
    var host = el && el.closest("[data-lead]");
    if (host && THEMES[host.getAttribute("data-lead")]) return host.getAttribute("data-lead");
    if (el) {
      var slide = el.closest('[id^="hero-"]');
      if (slide && THEMES[slide.id.slice(5)]) return slide.id.slice(5);
      var block = el.closest(".ms-p");
      if (block) {
        var m = /ms-p--([a-z]+)/.exec(block.className);
        if (m && THEMES[m[1]]) return m[1];
      }
    }
    var p = location.pathname.replace(/\/?$/, "/");
    for (var i = 0; i < BY_PATH.length; i++) if (BY_PATH[i][0].test(p)) return BY_PATH[i][1];
    return "general";
  }

  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var root, panel, lastFocus;

  function build() {
    root = document.createElement("div");
    root.className = "lp";
    root.hidden = true;
    root.innerHTML =
      '<div class="lp__backdrop" data-lp-close></div>' +
      '<div class="lp__dialog" role="dialog" aria-modal="true" aria-labelledby="lp-title">' +
      '<button type="button" class="lp__close" data-lp-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
      '<aside class="lp__aside"><div class="lp__art" aria-hidden="true"></div><span class="lp__chip"></span><p class="lp__h"></p><ul class="lp__list"></ul></aside>' +
      '<div class="lp__main"><h2 class="lp__title" id="lp-title"></h2><p class="lp__sub"></p><div class="lp__form"></div></div>' +
      "</div>";
    document.body.appendChild(root);
    panel = root.querySelector(".lp__dialog");
    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-lp-close]")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (root.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") trap(e);
    });
  }

  function trap(e) {
    var f = panel.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), select, textarea');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(theme, opts) {
    if (!root) build();
    opts = opts || {};
    var th = THEMES[theme] || THEMES.general;
    lastFocus = document.activeElement;
    root.setAttribute("data-theme", theme);
    root.querySelector(".lp__art").innerHTML = ART[theme] || "";
    root.querySelector(".lp__chip").textContent = t("lp." + theme + ".name", th.name);
    root.querySelector(".lp__h").textContent = t("lp." + theme + ".h", th.h);
    var ul = root.querySelector(".lp__list");
    ul.innerHTML = "";
    th.a.forEach(function (txt, i) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="lp__ico">' + CHECK + "</span>";
      li.appendChild(document.createTextNode(t("lp." + theme + ".a" + (i + 1), txt)));
      ul.appendChild(li);
    });
    root.querySelector(".lp__title").textContent = opts.title || t("lp.title", "Получить консультацию");
    root.querySelector(".lp__sub").textContent = t("lp.sub", "Оставьте контакты, менеджер свяжется с Вами и ответит на вопросы");
    root.querySelector(".lp__close").setAttribute("aria-label", t("lp.close", "Закрыть"));

    var box = root.querySelector(".lp__form");
    box.innerHTML = "";
    var form = document.createElement("form");
    form.setAttribute("data-ms-form", opts.demo ? "popup-demo" : th.form || "popup-consultation");
    box.appendChild(form);
    if (window.MSForms) window.MSForms.attach(form);
    var hid = document.createElement("input");
    hid.type = "hidden";
    hid.name = "product";
    hid.value = th.name;
    form.appendChild(hid);

    root.hidden = false;
    document.documentElement.classList.add("lp-lock");
    requestAnimationFrame(function () {
      root.classList.add("is-open");
      var inp = form.querySelector("input:not([type=hidden]), select, textarea");
      if (inp && window.matchMedia("(min-width: 701px)").matches) inp.focus({ preventScroll: true });
      else panel.focus && panel.focus({ preventScroll: true });
    });
  }

  function close() {
    if (!root || root.hidden) return;
    root.classList.remove("is-open");
    document.documentElement.classList.remove("lp-lock");
    setTimeout(function () { if (!root.classList.contains("is-open")) root.hidden = true; }, 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function isTrigger(el) {
    var a = el.closest('a[href]');
    if (a) {
      var href = a.getAttribute("href");
      if (/#consultation$/.test(href)) {
        var path = href.split("#")[0];
        return !path || path.replace(/\/?$/, "/") === location.pathname.replace(/\/?$/, "/") ? a : null;
      }
      return null;
    }
    var b = el.closest('button[aria-haspopup="dialog"]');
    if (!b) return null;
    if (b.classList.contains("styles_trigger__SV0h6") || b.closest(".styles_filters__YFhwR")) return null;
    if (b.getAttribute("aria-label") === "Меню") return null; // бургер
    return b;
  }

  function label(el) {
    var s = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!s || s.length > 40 || /^Консультация$|^Consultation$|^Кеңес$/i.test(s)) return "";
    return s;
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var el = isTrigger(e.target);
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    var demo = /демо|demo/i.test(el.textContent);
    open(themeFor(el), { demo: demo, title: label(el) });
  }, true);

  window.MSLeadPopup = { open: open, close: close, themeFor: themeFor };

  // ссылка вида /страница#consultation: сразу открываем попап
  function fromHash() {
    if (location.hash === "#consultation") {
      history.replaceState(null, "", location.pathname + location.search);
      open(themeFor(null));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromHash);
  else fromHash();
})();
