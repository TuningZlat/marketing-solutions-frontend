// Русские тексты редактируются в index.html. Другие языки открываются на исходном сайте.
(function () {
  "use strict";
  function closePanel() {
    document.querySelectorAll("#lang-panel, #lang-fab-panel").forEach(function (panel) {
      panel.hidden = true;
    });
    document.querySelectorAll("#lang-toggle, #lang-fab-toggle").forEach(function (toggle) {
      toggle.setAttribute("aria-expanded", "false");
    });
  }

  function bindSwitcherControl(toggle, panel, root) {
    if (!toggle || !panel || !root) return;
    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      closePanel();
      if (open) {
        panel.hidden = false;
        toggle.setAttribute("aria-expanded", "true");
      }
    });
  }

  // On tablets/phones the desktop actions block is hidden: move the header
  // language switcher next to the mobile buttons instead of a floating button.
  function placeHeaderSwitch() {
    var sw = document.getElementById("lang-switch");
    var mob = document.querySelector(".styles_header__actionsMobile__LMDnf");
    if (!sw || !mob || !window.matchMedia) return;
    if (!placeHeaderSwitch.home) {
      placeHeaderSwitch.home = document.createComment("lang-switch");
      sw.parentNode.insertBefore(placeHeaderSwitch.home, sw);
    }
    var mq = window.matchMedia("(max-width: 1100px)");
    var apply = function () {
      if (mq.matches) {
        if (sw.parentNode !== mob) mob.insertBefore(sw, mob.firstChild);
      } else if (sw.parentNode === mob) {
        placeHeaderSwitch.home.parentNode.insertBefore(sw, placeHeaderSwitch.home);
      }
    };
    apply();
    if (mq.addEventListener) mq.addEventListener("change", apply);
    else if (mq.addListener) mq.addListener(apply);
  }

  function bindSwitcher() {

    placeHeaderSwitch();
    bindSwitcherControl(
      document.getElementById("lang-toggle"),
      document.getElementById("lang-panel"),
      document.getElementById("lang-switch")
    );
    bindSwitcherControl(
      document.getElementById("lang-fab-toggle"),
      document.getElementById("lang-fab-panel"),
      document.getElementById("lang-fab")
    );
    document.addEventListener("click", function (e) {
      var inside = e.target.closest("#lang-switch, #lang-fab");
      if (!inside) closePanel();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePanel();
    });
  }


  bindSwitcher();
  document.querySelectorAll("button[data-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      closePanel();
      const code = button.dataset.lang;
      if (code === "en" || code === "kk") location.assign("http://83.220.170.178:8081/?lang=" + code);
    });
  });
})();
