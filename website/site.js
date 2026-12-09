(function () {
  function setSiteLanguage(lang, persist) {
    var normalized = lang === "en" ? "en" : "zh";
    document.documentElement.setAttribute("data-site-lang", normalized);
    document.documentElement.setAttribute("lang", normalized === "en" ? "en" : "zh-CN");
    if (persist) {
      try {
        localStorage.setItem("dp_site_lang", normalized);
      } catch (_) {}
    }
    var buttons = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      btn.setAttribute(
        "data-active",
        btn.getAttribute("data-set-lang") === normalized ? "true" : "false"
      );
    }
    var titleEl = document.querySelector("meta[name='dp-title-" + normalized + "']");
    if (titleEl && titleEl.content) {
      document.title = titleEl.content;
    }
  }

  function initLanguageControls() {
    var current = document.documentElement.getAttribute("data-site-lang") || "zh";
    setSiteLanguage(current, false);

    var buttons = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (ev) {
        var targetLang = ev.currentTarget.getAttribute("data-set-lang");
        setSiteLanguage(targetLang, true);
      });
    }
  }

  function initShowcaseTabs() {
    var tabs = document.querySelectorAll("[data-showcase-tab]");
    var panes = document.querySelectorAll("[data-showcase-pane]");
    var captions = document.querySelectorAll("[data-showcase-caption]");
    if (!tabs.length || !panes.length) return;

    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", function (ev) {
        var key = ev.currentTarget.getAttribute("data-showcase-tab");
        for (var t = 0; t < tabs.length; t++) {
          tabs[t].setAttribute(
            "data-active",
            tabs[t].getAttribute("data-showcase-tab") === key ? "true" : "false"
          );
        }
        for (var p = 0; p < panes.length; p++) {
          panes[p].setAttribute(
            "data-active",
            panes[p].getAttribute("data-showcase-pane") === key ? "true" : "false"
          );
        }
        for (var c = 0; c < captions.length; c++) {
          captions[c].setAttribute(
            "data-active",
            captions[c].getAttribute("data-showcase-caption") === key ? "true" : "false"
          );
        }
      });
    }
  }

  function initOsHighlight() {
    var ua = (navigator.userAgent || "").toLowerCase();
    var platform = (navigator.platform || "").toLowerCase();
    var isWin = ua.indexOf("win") !== -1 || platform.indexOf("win") !== -1;
    var isMac = ua.indexOf("mac") !== -1 || platform.indexOf("mac") !== -1;
    var macCard = document.querySelector("[data-os-card='macos']");
    var winCard = document.querySelector("[data-os-card='windows']");
    if (isWin && winCard) {
      winCard.setAttribute("data-recommended", "true");
    } else if (isMac && macCard) {
      macCard.setAttribute("data-recommended", "true");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initLanguageControls();
      initShowcaseTabs();
      initOsHighlight();
    });
  } else {
    initLanguageControls();
    initShowcaseTabs();
    initOsHighlight();
  }
})();
