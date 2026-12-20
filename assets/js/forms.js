// Формы главной страницы. В локальной версии работает только проверка полей.
(function () {
  "use strict";

  var CFG = window.MS_CONFIG || { ymId: 0 };
  var defs = {};

  /* ---------- i18n ---------- */
  var RU = {
    "form.privacy": "Я соглашаюсь с <a href=\"http://83.220.170.178:8081/personal-data\">Политикой персональных данных</a>",
    "msf.industry": "Отрасль",
    "msf.industry.ph": "Выберите отрасль",
    "msf.more": "Уточнить задачу",
    "msf.optional": "необязательно",
    "msf.audience": "Кого хотите мотивировать",
    "msf.program": "Есть ли у Вас программа мотивации",
    "msf.submit.trade": "Получить консультацию",
    "msf.choose": "Выберите вариант",
    "msf.ind.build": "Стройматериалы и ремонт",
    "msf.ind.fmcg": "FMCG и продукты питания",
    "msf.ind.alco": "Алкоголь и HoReCa",
    "msf.ind.tech": "Инструмент и техника",
    "msf.ind.auto": "Авто",
    "msf.ind.other": "Другое",
    "msf.aud.distr": "Дистрибьюторы и дилеры",
    "msf.aud.reps": "Торговые представители",
    "msf.aud.sellers": "Продавцы в рознице",
    "msf.aud.merch": "Мерчендайзеры",
    "msf.aud.pros": "Проектировщики, мастера, дизайнеры",
    "msf.aud.horeca": "Персонал HoReCa",
    "msf.prog.none": "Нет, запускаем с нуля",
    "msf.prog.boost": "Есть, нужно усилить",
    "msf.prog.audit": "Есть, нужно доработать",
    "form.name": "Ваше имя",
    "form.email": "Адрес эл. почты",
    "form.phone": "Телефон",
    "form.comment": "Комментарий",
    "form.comment_ph": "Введите текст",
    "form.submit": "Отправить запрос",
    "msf.company": "Компания",
    "msf.sending": "Отправляем",
    "msf.err.required": "Заполните поле",
    "msf.err.phone": "Проверьте номер телефона",
    "msf.err.email": "Проверьте адрес почты",
    "msf.err.name": "Проверьте имя",
    "msf.err.company": "Проверьте название компании",
    "msf.err.consent": "Нужно согласие на обработку данных",
    "msf.err.contact": "Укажите телефон или почту",
    "msf.err.send": "Не получилось отправить. Попробуйте еще раз или позвоните",
    "msf.err.rate": "Слишком много заявок подряд. Попробуйте через несколько минут",
    "msf.ok.title": "Проверка пройдена. Данные не отправлены",
    "msf.ok.done": "Проверка пройдена. Данные не отправлены",
    "msf.ok.text": "Локальный просмотр",
    "msf.ok.again": "Отправить еще одну",
  };
  function t(key) {
    if (!key) return "";
    if (window.MS_I18N && window.MS_I18N.t) {
      var v = window.MS_I18N.t(key);
      if (v) return v;
    }
    return RU[key] || key;
  }
  function lang() {
    return (document.documentElement.getAttribute("lang") || "ru").slice(0, 2);
  }

  /* ---------- common fields ---------- */
  var COMMON = {
    name: { type: "text", label: "form.name", required: true, autocomplete: "name", max: 120 },
    phone: { type: "tel", label: "form.phone", required: true, autocomplete: "tel" },
    email: { type: "email", label: "form.email", autocomplete: "email" },
    company: { type: "text", label: "msf.company", autocomplete: "organization", max: 160 },
    comment: { type: "textarea", label: "form.comment", placeholder: "form.comment_ph", max: 4000 },
    consent: { type: "consent", required: true },
  };

  /* ---------- phone mask ---------- */
  function formatPhone(v) {
    var d = v.replace(/\D/g, "");
    if (!d) return "";
    if (d[0] === "8") d = "7" + d.slice(1);
    if (d[0] === "9") d = "7" + d;
    if (d[0] === "7") {
      d = d.slice(0, 11);
      var r = "+7";
      if (d.length > 1) r += " (" + d.slice(1, 4);
      if (d.length >= 4) r += ")";
      if (d.length > 4) r += " " + d.slice(4, 7);
      if (d.length > 7) r += "-" + d.slice(7, 9);
      if (d.length > 9) r += "-" + d.slice(9, 11);
      return r;
    }
    return "+" + d.slice(0, 15);
  }
  function phoneOk(v) {
    var d = v.replace(/\D/g, "");
    if (d[0] === "7") return d.length === 11;
    return d.length >= 10 && d.length <= 15;
  }
  function emailOk(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 160 && v.indexOf("<") < 0;
  }
  function nameOk(v) {
    return /^[\p{L}][\p{L}\p{M}\s.'’-]{1,119}$/u.test(v);
  }
  function companyOk(v) {
    return /^[\p{L}\p{N}][\p{L}\p{N}\p{M}\s.&'"()«»+\-]{1,159}$/u.test(v);
  }
  function hrefOk(href) {
    if (!href || /[\u0000-\u0020]/.test(href)) return false;
    if (/^(javascript|data|vbscript):/i.test(href)) return false;
    return /^(https?:\/\/|\/|\.\/|\.\.\/|[a-z0-9][a-z0-9._\/-]*)$/i.test(href);
  }
  function setRich(node, html) {
    node.textContent = "";
    var parsed = new DOMParser().parseFromString("<div>" + String(html) + "</div>", "text/html");
    var root = parsed.body.firstElementChild;
    if (!root) return;
    function walk(src, dst) {
      Array.prototype.forEach.call(src.childNodes, function (ch) {
        if (ch.nodeType === 3) {
          dst.appendChild(document.createTextNode(ch.textContent));
          return;
        }
        if (ch.nodeType !== 1) return;
        if (ch.tagName === "A") {
          var href = ch.getAttribute("href") || "";
          if (href !== "http://83.220.170.178:8081/personal-data" && !hrefOk(href)) {
            dst.appendChild(document.createTextNode(ch.textContent));
            return;
          }
          // Ссылки в переводах записаны от корня сайта ("assets/…").
          // На вложенных страницах добавляем префикс до корня, как это делает i18n.js.
          if (!/^([a-z]+:|\/|#|\.\.?\/|\?)/i.test(href) && typeof window.MS_ASSETS === "string") {
            href = window.MS_ASSETS + href;
          }
          var a = document.createElement("a");
          a.setAttribute("href", href);
          a.setAttribute("rel", "noopener noreferrer");
          walk(ch, a);
          dst.appendChild(a);
          return;
        }
        if (ch.tagName === "BR") {
          dst.appendChild(document.createElement("br"));
          return;
        }
        walk(ch, dst);
      });
    }
    walk(root, node);
  }

  /* ---------- rendering ---------- */
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === false || attrs[k] == null) return;
      n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    if (html != null) n.textContent = html;
    return n;
  }
  function tr(node, key, asHtml) {
    node.setAttribute("data-msf-t", key);
    if (asHtml) node.setAttribute("data-msf-html", "");
    if (asHtml) setRich(node, t(key));
    else node.textContent = t(key);
    return node;
  }
  function fieldSpec(def, name) {
    if (name.charAt(0) === "@") {
      var base = name.slice(1);
      return Object.assign({ name: base }, COMMON[base] || {}, (def.override || {})[base] || {});
    }
    return Object.assign({ name: name }, (def.fields || {})[name] || {});
  }

  function renderField(spec, uid) {
    var col = el("div", { class: "styles_form__col__igdKk msf-col", "data-msf-field": spec.name });
    var id = uid + "-" + spec.name;
    if (spec.type === "consent") {
      col.innerHTML =
        '<div class="styles_typography_variant_p4-r__rpe9x"><button type="button" role="checkbox" aria-checked="false" data-state="unchecked" value="on" class="styles_checkbox_variant_checkbox__lHDek styles_checkbox__470q4">' +
        '<span class="styles_checkbox__status__WX_Io"><svg class="styles_icon__KEyn6" viewBox="0 0 24 24" fill="none"><rect fill="none" height="21" width="21" rx="7.5" x="1.5" y="1.5"></rect><rect stroke="currentColor" height="21" width="21" rx="7.5" x="1.5" y="1.5"></rect></svg><svg class="styles_icon__KEyn6" viewBox="0 0 24 24" fill="none"><rect fill="currentColor" height="22" width="22" rx="8" x="1" y="1"></rect><path d="M7 11.5L11 15.5L18 8.5" stroke-width="2" stroke="white"></path></svg></span>' +
        '<span class="styles_checkbox__label__fzNw1"></span></button>' +
        '<input type="checkbox" name="consent" aria-hidden="true" tabindex="-1" style="position:absolute;pointer-events:none;opacity:0;margin:0;transform:translateX(-100%)" value="on"></div>';
      var lbl = col.querySelector(".styles_checkbox__label__fzNw1");
      tr(lbl, "form.privacy", true);
      return col;
    }
    var label = el("label", { class: "styles_form__label___FbaG", for: id });
    label.appendChild(tr(el("span"), spec.label || spec.name));
    if (spec.required) label.appendChild(el("span", { class: "msf-req", "aria-hidden": "true" }, " *"));
    col.appendChild(label);

    if (spec.type === "chips" || spec.type === "radio") {
      var group = el("div", { class: "msf-chips", role: spec.type === "radio" ? "radiogroup" : "group", id: id });
      (spec.options || []).forEach(function (o) {
        var lab = el("label", { class: "msf-chip" });
        var inp = el("input", { type: spec.type === "radio" ? "radio" : "checkbox", name: spec.name, value: o.value });
        lab.appendChild(inp);
        lab.appendChild(tr(el("span"), o.label));
        group.appendChild(lab);
      });
      col.appendChild(group);
      return col;
    }

    var wrap = el("div", { class: "styles_field_size_48__fnhIr styles_field__WPsCL" + (spec.type === "select" ? " msf-select" : "") });
    var input;
    if (spec.type === "textarea") {
      input = el("textarea", { class: "styles_field__input__m1HYY", rows: spec.rows || 3, name: spec.name, id: id, maxlength: spec.max || false });
    } else if (spec.type === "select") {
      input = el("select", { class: "styles_field__input__m1HYY", name: spec.name, id: id });
      var ph = el("option", { value: "" });
      tr(ph, spec.placeholder || "msf.choose");
      input.appendChild(ph);
      (spec.options || []).forEach(function (o) { input.appendChild(tr(el("option", { value: o.value }), o.label)); });
    } else {
      input = el("input", {
        class: "styles_field__input__m1HYY",
        type: spec.type === "tel" ? "tel" : spec.type === "email" ? "email" : "text",
        inputmode: spec.type === "tel" ? "tel" : spec.type === "email" ? "email" : false,
        name: spec.name, id: id, autocomplete: spec.autocomplete || false, maxlength: spec.max || false,
        placeholder: spec.type === "tel" ? "+7" : false,
      });
    }
    if (spec.placeholder && spec.type !== "select") {
      input.setAttribute("data-msf-ph", spec.placeholder);
      input.setAttribute("placeholder", t(spec.placeholder));
    }
    if (spec.required) input.setAttribute("aria-required", "true");
    wrap.appendChild(input);
    col.appendChild(wrap);
    return col;
  }

  function render(form, def) {
    var uid = "msf-" + Math.random().toString(36).slice(2, 7);
    var fs = el("fieldset", { class: "styles_form__fieldset__cq5jU" });
    function addRow(target, row) {
      var r = el("div", { class: "styles_form__row__aOFff msf-row" });
      row.forEach(function (name) { r.appendChild(renderField(fieldSpec(def, name), uid)); });
      target.appendChild(r);
    }
    // def.more = { at: N, layout: [...] } – optional fields folded into <details> after row N
    var more = def.more && def.more.layout && def.more.layout.length ? def.more : null;
    (def.layout || []).forEach(function (row, i) {
      if (more && i === more.at) fs.appendChild(renderMore(more));
      addRow(fs, row);
    });
    if (more && (more.at == null || more.at >= (def.layout || []).length)) fs.appendChild(renderMore(more));
    function renderMore(m) {
      var d = el("details", { class: "msf-more" });
      var sum = el("summary", { class: "msf-more__summary" });
      sum.appendChild(tr(el("span", { class: "msf-more__label" }), m.label || "msf.more"));
      sum.appendChild(tr(el("span", { class: "msf-more__hint" }), m.hint || "msf.optional"));
      d.appendChild(sum);
      var body = el("div", { class: "msf-more__body" });
      m.layout.forEach(function (row) { addRow(body, row); });
      d.appendChild(body);
      return d;
    }
    var fs2 = el("fieldset", { class: "styles_form__fieldset__cq5jU" });
    var r2 = el("div", { class: "styles_form__row__aOFff" });
    var c2 = el("div", { class: "styles_form__col__igdKk" });
    var btn = el("button", { class: "styles_button_appearance_primary__10dcG styles_button_size_56__smdNv styles_button__Fjke4 msf-submit", type: "submit" });
    btn.appendChild(tr(el("span", { class: "styles_button__text__4YFB_" }), def.submit || "form.submit"));
    c2.appendChild(btn);
    r2.appendChild(c2);
    fs2.appendChild(r2);
    form.appendChild(fs);
    form.appendChild(fs2);
  }

  /* ---------- enhancing existing markup ---------- */
  function inferId(form) {
    if (form.closest(".styles_footer__subscription__gUeLZ")) return "subscribe";
    if (form.closest("#consultation")) return "footer";
    if (form.closest("[data-ms-popup]")) return form.closest("[data-ms-popup]").getAttribute("data-ms-popup");
    if (form.classList.contains("styles_form__dgjVj")) return "demo-inline";
    return "form";
  }

  // consent must be an explicit tick: a form without the checkbox in its markup gets one here
  function ensureConsent(form) {
    if (form.querySelector('[name="consent"], .styles_checkbox__470q4')) return;
    form.appendChild(renderField(fieldSpec({}, "@consent"), ""));
  }

  /* ---------- validation ---------- */
  function cssName(value) {
    if (window.CSS && CSS.escape) return CSS.escape(value);
    return String(value).replace(/["\\]/g, "\\$&");
  }
  function setError(form, name, key) {
    var col = form.querySelector('[data-msf-field="' + cssName(name) + '"]');
    if (!col) {
      var named = form.querySelector('[name="' + cssName(name) + '"]');
      col = named ? named.closest(".styles_form__col__igdKk") || named.parentElement : null;
    }
    if (!col) return;
    var msg = col.querySelector(":scope > .msf-error");
    if (!key) {
      if (msg) msg.remove();
      col.classList.remove("msf-invalid");
      var i0 = col.querySelector("[name]");
      if (i0) i0.removeAttribute("aria-invalid");
      return;
    }
    if (!msg) {
      msg = el("div", { class: "msf-error", role: "alert" });
      col.appendChild(msg);
    }
    tr(msg, key);
    col.classList.add("msf-invalid");
    var inp = col.querySelector("[name]");
    if (inp) inp.setAttribute("aria-invalid", "true");
  }

  function collect(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (n) {
      if (!n.name || n.disabled || n.name === "website") return;
      if (n.type === "checkbox") {
        if (n.name === "consent") { data.consent = n.checked ? "yes" : ""; return; }
        if (!n.checked) return;
        var label = n.parentElement ? n.parentElement.textContent.trim() : n.value;
        data[n.name] = data[n.name] ? data[n.name] + ", " + label : label;
        return;
      }
      if (n.type === "radio") {
        if (n.checked) data[n.name] = n.parentElement ? n.parentElement.textContent.trim() : n.value;
        return;
      }
      if (n.tagName === "SELECT") {
        if (n.value) data[n.name] = n.options[n.selectedIndex].textContent.trim();
        return;
      }
      data[n.name] = (n.value || "").trim();
    });
    return data;
  }

  function validate(form, def, data) {
    var ok = true;
    var names = {};
    Array.prototype.forEach.call(form.elements, function (n) { if (n.name) names[n.name] = n; });
    Object.keys(names).forEach(function (n) { setError(form, n, null); });
    setError(form, "_form", null);

    function req(name) {
      if (def && def.layout) {
        var spec = null;
        def.layout.forEach(function (row) { row.forEach(function (f) { var s = fieldSpec(def, f); if (s.name === name) spec = s; }); });
        return spec ? !!spec.required : false;
      }
      return name === "phone" && !!names.phone && !names.email; // phone-only forms
    }

    Object.keys(names).forEach(function (name) {
      if (name === "consent" || name === "website") return;
      var v = data[name] || "";
      if (req(name) && !v) { setError(form, name, "msf.err.required"); ok = false; return; }
      if (/[<>]/.test(v)) { setError(form, name, "msf.err.required"); ok = false; return; }
      if (name === "name" && v && !nameOk(v)) { setError(form, name, "msf.err.name"); ok = false; return; }
      if (name === "company" && v && !companyOk(v)) { setError(form, name, "msf.err.company"); ok = false; return; }
      if (name === "comment" && v.length > 4000) { setError(form, name, "msf.err.required"); ok = false; return; }
      if (name === "phone" && v && !phoneOk(v)) { setError(form, name, "msf.err.phone"); ok = false; }
      if (name === "email" && v && !emailOk(v)) { setError(form, name, "msf.err.email"); ok = false; }
    });
    if (names.name && !data.name) { setError(form, "name", "msf.err.required"); ok = false; }
    if (names.email && !names.phone && !data.email) { setError(form, "email", "msf.err.required"); ok = false; }
    if (names.phone && !names.email && !data.phone) { setError(form, "phone", "msf.err.required"); ok = false; }
    if (names.phone && names.email && !data.phone && !data.email) {
      setError(form, "phone", "msf.err.contact"); ok = false;
    }
    if (names.consent && data.consent !== "yes") {
      var c = names.consent.closest(".styles_form__col__igdKk");
      if (c && !c.hasAttribute("data-msf-field")) c.setAttribute("data-msf-field", "consent");
      setError(form, "consent", "msf.err.consent"); ok = false;
    }
    if (!ok) {
      var first = form.querySelector('[aria-invalid="true"]');
      // the consent input itself is hidden, the visible control is the button next to it
      if (first && first.name === "consent") first = first.parentElement.querySelector('[role="checkbox"]') || first;
      if (first && first.focus) first.focus({ preventScroll: false });
    }
    return ok;
  }

  /* ---------- submit ---------- */
  function setBusy(form, busy) {
    var btn = form.querySelector('[type="submit"]');
    if (!btn) return;
    btn.disabled = busy;
    btn.classList.toggle("msf-busy", busy);
    var txt = btn.querySelector(".styles_button__text__4YFB_");
    if (txt) {
      if (busy) { txt.setAttribute("data-msf-prev", txt.textContent); txt.textContent = t("msf.sending"); }
      else if (txt.hasAttribute("data-msf-prev")) { txt.textContent = txt.getAttribute("data-msf-prev"); txt.removeAttribute("data-msf-prev"); }
    }
  }

  function wipeForm(form) {
    form.reset();
    Array.prototype.forEach.call(form.querySelectorAll("input, textarea, select"), function (n) {
      if (n.type === "checkbox" || n.type === "radio") n.checked = false;
      else if (n.type !== "button" && n.type !== "submit") n.value = "";
    });
    form.querySelectorAll(".styles_checkbox__470q4").forEach(function (b) {
      b.setAttribute("data-state", "unchecked");
      b.setAttribute("aria-checked", "false");
    });
  }

  function success(form) {
    wipeForm(form);
    var parent = form.parentNode;
    if (!parent) return;
    var box = document.createElement("div");
    box.className = "msf-success";
    box.setAttribute("role", "status");
    box.tabIndex = -1;
    var icon = document.createElement("div");
    icon.className = "msf-success__icon";
    icon.setAttribute("aria-hidden", "true");
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("fill", "none");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", "msf-success__check");
    path.setAttribute("d", "M18 34.5 27.2 43.5 46 22");
    svg.appendChild(path);
    icon.appendChild(svg);
    var title = document.createElement("p");
    title.className = "styles_typography_variant_h5__xudRt msf-success__title";
    title.textContent = t("msf.ok.done");
    box.appendChild(icon);
    box.appendChild(title);
    parent.replaceChild(box, form);
    if (box.focus) box.focus({ preventScroll: true });
  }

  function submit(form) {
    if (form._msfLock) return;
    var id = form.getAttribute("data-ms-form") || inferId(form);
    var def = defs[id] || null;
    var data = collect(form);
    if (!validate(form, def, data)) return;
    form._msfLock = true;

    // Локальный просмотр. Никаких запросов к серверу.
    success(form);
  }

  function showFormError(form, key) {
    var box = form.querySelector("[data-msf-formerror]");
    if (!box) {
      box = el("div", { class: "msf-error msf-error_form", role: "alert", "data-msf-formerror": "" });
      form.appendChild(box);
    }
    box.innerHTML = "";
    box.appendChild(tr(el("span"), key));
    if (key === "msf.err.send") {
      box.appendChild(document.createTextNode(" "));
      box.appendChild(el("a", { href: CFG.phoneHref || "tel:+74994442661" }, CFG.phone || "+7 (499) 444-26-61"));
    }
  }

  /* ---------- attach ---------- */
  function attach(form) {
    if (!form || form._msf) return;
    form._msf = true;
    var id = form.getAttribute("data-ms-form") || inferId(form);
    form.setAttribute("data-ms-form", id);
    var def = defs[id];
    if (def && !form.querySelector("input, textarea, select")) render(form, def);
    form.setAttribute("novalidate", "");
    form._msfStart = Date.now();
    form.querySelectorAll('input[name="name"], input[name="company"]').forEach(function (n) {
      if (!n.maxLength || n.maxLength < 0 || n.maxLength > 160) n.maxLength = n.name === "name" ? 120 : 160;
    });
    form.querySelectorAll('input[name="email"]').forEach(function (n) {
      if (!n.maxLength || n.maxLength < 0 || n.maxLength > 160) n.maxLength = 160;
    });
    form.querySelectorAll('input[name="phone"]').forEach(function (n) {
      if (!n.maxLength || n.maxLength < 0 || n.maxLength > 20) n.maxLength = 20;
    });
    form.querySelectorAll('textarea[name="comment"]').forEach(function (n) {
      if (!n.maxLength || n.maxLength < 0 || n.maxLength > 4000) n.maxLength = 4000;
    });

    ensureConsent(form);
    // existing markup: consent checkbox gets a name and starts unchecked (consent must be active)
    form.querySelectorAll(".styles_checkbox__470q4").forEach(function (b) {
      var i = b.parentElement && b.parentElement.querySelector('input[type="checkbox"]');
      if (!i) return;
      if (!i.name) i.name = "consent";
      i.checked = false;
      b.setAttribute("data-state", "unchecked");
      b.setAttribute("aria-checked", "false");
    });

    // honeypot
    if (!form.querySelector('[name="website"]')) {
      var hp = el("div", { class: "msf-hp", "aria-hidden": "true" });
      hp.innerHTML = '<label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>';
      form.appendChild(hp);
    }
    // phone mask
    form.querySelectorAll('input[name="phone"]').forEach(function (inp) {
      inp.setAttribute("inputmode", "tel");
      inp.setAttribute("autocomplete", "tel");
      inp.addEventListener("input", function () {
        var pos = inp.value.length === inp.selectionStart;
        inp.value = formatPhone(inp.value);
        if (pos) inp.setSelectionRange(inp.value.length, inp.value.length);
      });
      inp.addEventListener("focus", function () {
        if (inp.value) return;
        inp.value = "+7 ";
        setTimeout(function () { try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }, 0);
      });
      inp.addEventListener("blur", function () { if (inp.value.replace(/\D/g, "") === "7") inp.value = ""; });
    });
    // clear error on edit
    form.addEventListener("input", function (e) {
      var n = e.target && e.target.name;
      if (n) setError(form, n, null);
    });
    form.addEventListener("change", function (e) {
      var n = e.target && e.target.name;
      if (n) setError(form, n, null);
    });
  }

  function retranslate(root) {
    (root || document).querySelectorAll("[data-msf-t]").forEach(function (n) {
      var k = n.getAttribute("data-msf-t");
      if (n.hasAttribute("data-msf-html")) setRich(n, t(k)); else n.textContent = t(k);
    });
    (root || document).querySelectorAll("[data-msf-ph]").forEach(function (n) {
      n.setAttribute("placeholder", t(n.getAttribute("data-msf-ph")));
    });
  }

  function attachAll(root) {
    (root || document).querySelectorAll("form").forEach(function (f) {
      if (f.closest(".styles_filters__YFhwR")) return; // blog filters are not lead forms
      attach(f);
    });
  }

  // consent checkboxes: one delegated handler for all forms, popups included
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".styles_checkbox__470q4");
    if (!btn || e.target.closest("a")) return;
    var input = btn.parentElement && btn.parentElement.querySelector('input[type="checkbox"]');
    if (!input) return;
    e.preventDefault();
    input.checked = !input.checked;
    btn.setAttribute("data-state", input.checked ? "checked" : "unchecked");
    btn.setAttribute("aria-checked", input.checked ? "true" : "false");
    var form = btn.closest("form");
    if (form && input.checked) setError(form, "consent", null);
  });

  // one submit handler for every form
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!(form instanceof HTMLFormElement) || !form._msf) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    submit(form);
  }, true);

  document.addEventListener("ms:i18n", function () { retranslate(document); });

  window.MSForms = {
    define: function (id, def) { defs[id] = def; },
    attach: attach,
    attachAll: attachAll,
    common: COMMON,
    formatPhone: formatPhone,
  };


  /* ---------- form definitions ---------- */
  var BASE_LAYOUT = [["@name"], ["@email", "@phone"], ["@comment"], ["@consent"]];
  window.MSForms.define("footer", { goal: "lead_footer", layout: BASE_LAYOUT });
  window.MSForms.define("popup-consultation", { goal: "lead_consultation", layout: BASE_LAYOUT });
  window.MSForms.define("popup-demo", { goal: "lead_demo", layout: BASE_LAYOUT, successText: "msf.ok.demo" });
  window.MSForms.define("demo-inline", { goal: "lead_demo_inline" });
  window.MSForms.define("subscribe", { goal: "subscribe", successTitle: "msf.ok.sub.title", successText: "msf.ok.sub.text" });
  window.MSForms.define("trade", {
    goal: "lead_trade",
    layout: [
      ["@name", "@phone"],
      ["industry"],
      ["@consent"],
    ],
    more: { at: 2, layout: [["@email", "@company"], ["audience"], ["program"], ["@comment"]] },
    override: { company: { required: false } },
    fields: {
      industry: {
        type: "select", label: "msf.industry", placeholder: "msf.industry.ph",
        options: [
          { value: "build", label: "msf.ind.build" }, { value: "fmcg", label: "msf.ind.fmcg" },
          { value: "alco", label: "msf.ind.alco" }, { value: "tech", label: "msf.ind.tech" },
          { value: "auto", label: "msf.ind.auto" }, { value: "other", label: "msf.ind.other" },
        ],
      },
      audience: {
        type: "chips", label: "msf.audience",
        options: [
          { value: "distr", label: "msf.aud.distr" }, { value: "reps", label: "msf.aud.reps" },
          { value: "sellers", label: "msf.aud.sellers" }, { value: "merch", label: "msf.aud.merch" },
          { value: "pros", label: "msf.aud.pros" }, { value: "horeca", label: "msf.aud.horeca" },
        ],
      },
      program: {
        type: "radio", label: "msf.program",
        options: [
          { value: "none", label: "msf.prog.none" }, { value: "boost", label: "msf.prog.boost" },
          { value: "audit", label: "msf.prog.audit" },
        ],
      },
    },
    submit: "msf.submit.trade",
    successText: "msf.ok.trade",
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { attachAll(); });
  else attachAll();
})();
