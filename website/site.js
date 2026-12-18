(function () {
  var SUPPORTED_LANGS = {
    zh: "zh-CN",
    "zh-TW": "zh-TW",
    en: "en",
    ja: "ja",
    ko: "ko",
    ru: "ru"
  };

  function normalizeSiteLang(raw) {
    if (!raw) return "";
    var lower = String(raw).trim().split(/[.,@:]/)[0].replace(/_/g, "-").toLowerCase();
    if (!lower || lower === "c" || lower === "posix") return "";
    if (lower === "zh" || lower.indexOf("zh-") === 0) {
      var isTrad =
        lower.indexOf("-hant") !== -1 ||
        lower === "zh-tw" ||
        lower.indexOf("zh-tw-") === 0 ||
        lower === "zh-hk" ||
        lower.indexOf("zh-hk-") === 0 ||
        lower === "zh-mo" ||
        lower.indexOf("zh-mo-") === 0;
      return isTrad ? "zh-TW" : "zh";
    }
    if (lower === "ja" || lower.indexOf("ja-") === 0) return "ja";
    if (lower === "ko" || lower.indexOf("ko-") === 0) return "ko";
    if (lower === "ru" || lower.indexOf("ru-") === 0) return "ru";
    if (lower === "en" || lower.indexOf("en-") === 0) return "en";
    return "";
  }

  function setSiteLanguage(lang, persist) {
    var normalized = normalizeSiteLang(lang) || "zh";
    document.documentElement.setAttribute("data-site-lang", normalized);
    document.documentElement.setAttribute("lang", SUPPORTED_LANGS[normalized] || "zh-CN");
    if (persist) {
      try {
        localStorage.setItem("dp_site_lang", normalized);
      } catch (_) {}
    }
    var selects = document.querySelectorAll("[data-lang-select]");
    for (var s = 0; s < selects.length; s++) {
      if (selects[s].value !== normalized) {
        selects[s].value = normalized;
      }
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
    var inputs = document.querySelectorAll("[data-placeholder-zh]");
    for (var j = 0; j < inputs.length; j++) {
      var input = inputs[j];
      var ph = input.getAttribute("data-placeholder-" + normalized) || input.getAttribute("data-placeholder-en");
      if (ph) {
        input.setAttribute("placeholder", ph);
      }
    }
  }

  function initLanguageControls() {
    var current = document.documentElement.getAttribute("data-site-lang") || "zh";
    setSiteLanguage(current, false);

    var selects = document.querySelectorAll("[data-lang-select]");
    for (var s = 0; s < selects.length; s++) {
      selects[s].addEventListener("change", function (ev) {
        setSiteLanguage(ev.currentTarget.value, true);
      });
    }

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
    var isMobile = /iphone|ipad|ipod|android/.test(ua);
    var isWin = !isMobile && (ua.indexOf("win") !== -1 || platform.indexOf("win") !== -1);
    var isMac = !isMobile && !isWin && (ua.indexOf("mac") !== -1 || platform.indexOf("mac") !== -1);
    var detectedOs = isWin ? "windows" : (isMac ? "macos" : "");

    if (detectedOs) {
      document.documentElement.setAttribute("data-detected-os", detectedOs);
    } else {
      document.documentElement.removeAttribute("data-detected-os");
    }

    var macCard = document.querySelector("[data-os-card='macos']");
    var winCard = document.querySelector("[data-os-card='windows']");
    if (macCard) {
      if (detectedOs === "macos") macCard.setAttribute("data-recommended", "true");
      else macCard.removeAttribute("data-recommended");
    }
    if (winCard) {
      if (detectedOs === "windows") winCard.setAttribute("data-recommended", "true");
      else winCard.removeAttribute("data-recommended");
    }

    if (detectedOs) {
      var osBtns = document.querySelectorAll("[data-os-btn]");
      for (var i = 0; i < osBtns.length; i++) {
        var btn = osBtns[i];
        var isTarget = btn.getAttribute("data-os-btn") === detectedOs;
        btn.classList.toggle("btn-primary", isTarget);
        btn.classList.toggle("btn-secondary", !isTarget);
      }
    }
  }

  function initInstallGuides() {
    var heroTip = document.getElementById("dp-hero-dl-tip");
    var heroLinks = document.querySelectorAll("[data-hero-dl]");
    for (var i = 0; i < heroLinks.length; i++) {
      heroLinks[i].addEventListener("click", function (ev) {
        var os = ev.currentTarget.getAttribute("data-hero-dl");
        if (heroTip && os) {
          heroTip.setAttribute("data-os", os);
          heroTip.removeAttribute("hidden");
        }
      });
    }

    var copyBtns = document.querySelectorAll("[data-copy-cmd]");
    for (var j = 0; j < copyBtns.length; j++) {
      copyBtns[j].addEventListener("click", function (ev) {
        var btn = ev.currentTarget;
        var cmd = btn.getAttribute("data-copy-cmd") || "";
        if (!cmd) return;

        function markCopied() {
          btn.setAttribute("data-copied", "true");
          if (btn._dpCopyTimer) {
            clearTimeout(btn._dpCopyTimer);
          }
          btn._dpCopyTimer = setTimeout(function () {
            btn.removeAttribute("data-copied");
          }, 2000);
        }

        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(cmd).then(markCopied).catch(function () {
            fallbackCopyText(cmd, markCopied);
          });
        } else {
          fallbackCopyText(cmd, markCopied);
        }
      });
    }
  }

  function fallbackCopyText(text, onDone) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      if (onDone) onDone();
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initLanguageControls();
      initShowcaseTabs();
      initOsHighlight();
      initInstallGuides();
    });
  } else {
    initLanguageControls();
    initShowcaseTabs();
    initOsHighlight();
    initInstallGuides();
  }
})();
