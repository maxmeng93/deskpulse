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
    var inputs = document.querySelectorAll("[data-placeholder-zh]");
    for (var j = 0; j < inputs.length; j++) {
      var input = inputs[j];
      var ph = input.getAttribute("data-placeholder-" + normalized);
      if (ph) {
        input.setAttribute("placeholder", ph);
      }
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

  function initPurchaseModal() {
    var modal = document.getElementById("dp-purchase-modal");
    if (!modal) return;

    var triggers = document.querySelectorAll("[data-open-purchase]");
    var closers = modal.querySelectorAll("[data-close-purchase]");
    var emailInput = document.getElementById("dp-purchase-email");
    var emailBar = document.getElementById("dp-purchase-email-bar");
    var copyBtn = document.getElementById("dp-copy-email-btn");
    var copyIdleIcon = modal.querySelector("[data-copy-icon='idle']");
    var copyDoneIcon = modal.querySelector("[data-copy-icon='done']");
    var copyIdleTexts = modal.querySelectorAll("[data-copy-state='idle']");
    var copyDoneTexts = modal.querySelectorAll("[data-copy-state='done']");
    var payTabsWrap = document.getElementById("dp-pay-tabs");
    var payTabs = modal.querySelectorAll("[data-dp-pay-tab]");
    var paneQr = document.getElementById("dp-pay-pane-qr");
    var paneCard = document.getElementById("dp-pay-pane-card");
    var emailLabelQr = modal.querySelector("[data-email-label='qr']");
    var emailLabelCard = modal.querySelector("[data-email-label='card']");
    var cardPriceNodes = modal.querySelectorAll("[data-dp-card-price]");
    var cardPayBtn = document.getElementById("dp-card-pay-btn");
    var cardPayErr = document.getElementById("dp-card-pay-err");
    var cardBtnIdle = modal.querySelector("[data-card-btn-state='idle']");
    var cardBtnBusy = modal.querySelector("[data-card-btn-state='busy']");
    var copyTimer = null;
    var summaryLoaded = false;
    var cardCheckoutAvailable = false;
    var cardPriceDisplay = "US$9.90";
    var cardBusy = false;

    var host = (window.location.hostname || "").toLowerCase();
    var apiBase =
      host === "localhost" || host === "127.0.0.1"
        ? "http://localhost:3000"
        : "https://api.maxmeng.top";

    try {
      var savedEmail = localStorage.getItem("dp_buyer_email");
      if (savedEmail && emailInput && !emailInput.value) {
        emailInput.value = savedEmail;
      }
    } catch (_) {}

    function selectPayTab(tabKey) {
      var target = tabKey === "card" && cardCheckoutAvailable ? "card" : "qr";
      for (var i = 0; i < payTabs.length; i++) {
        payTabs[i].setAttribute(
          "data-active",
          payTabs[i].getAttribute("data-dp-pay-tab") === target ? "true" : "false"
        );
      }
      if (paneQr) paneQr.style.display = target === "qr" ? "" : "none";
      if (paneCard) paneCard.style.display = target === "card" ? "" : "none";
      if (copyBtn) copyBtn.style.display = target === "qr" ? "" : "none";
      if (emailLabelQr) emailLabelQr.style.display = target === "qr" ? "" : "none";
      if (emailLabelCard) emailLabelCard.style.display = target === "card" ? "" : "none";
      if (cardPayErr) cardPayErr.style.display = "none";
    }

    function loadCheckoutSummaryIfNeeded() {
      if (summaryLoaded || typeof window.fetch !== "function") return;
      summaryLoaded = true;
      window
        .fetch(apiBase + "/api/checkout/products/deskpulse-pro", {
          method: "GET",
          headers: { Accept: "application/json" },
        })
        .then(function (resp) {
          if (!resp.ok) return null;
          return resp.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.methods)) return;
          var cardMethod = null;
          for (var i = 0; i < data.methods.length; i++) {
            if (data.methods[i] && data.methods[i].paymentMethod === "card") {
              cardMethod = data.methods[i];
              break;
            }
          }
          if (!cardMethod) return;

          cardCheckoutAvailable = true;
          cardPriceDisplay =
            (cardMethod.currency === "USD" ? "US$" : "CN¥") + cardMethod.amount;
          for (var j = 0; j < cardPriceNodes.length; j++) {
            cardPriceNodes[j].textContent = cardPriceDisplay;
          }
          if (payTabsWrap) {
            payTabsWrap.style.display = "";
          }
          var currentLang =
            document.documentElement.getAttribute("data-site-lang") || "zh";
          var forceMethod = "";
          try {
            forceMethod =
              new URLSearchParams(window.location.search).get("method") || "";
          } catch (_) {}
          if (forceMethod === "card" || currentLang === "en") {
            selectPayTab("card");
          }
        })
        .catch(function () {
          summaryLoaded = false;
        });
    }

    for (var t = 0; t < payTabs.length; t++) {
      payTabs[t].addEventListener("click", function (ev) {
        var key = ev.currentTarget.getAttribute("data-dp-pay-tab");
        selectPayTab(key);
      });
    }

    function setCopiedVisual(copied) {
      if (copyIdleIcon) copyIdleIcon.style.display = copied ? "none" : "";
      if (copyDoneIcon) copyDoneIcon.style.display = copied ? "" : "none";
      for (var i = 0; i < copyIdleTexts.length; i++) {
        copyIdleTexts[i].style.display = copied ? "none" : "";
      }
      for (var j = 0; j < copyDoneTexts.length; j++) {
        copyDoneTexts[j].style.display = copied ? "" : "none";
      }
    }

    function openModal() {
      modal.setAttribute("data-open", "true");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("dp-modal-open");
      loadCheckoutSummaryIfNeeded();
    }

    function closeModal() {
      modal.setAttribute("data-open", "false");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("dp-modal-open");
    }

    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener("click", function (ev) {
        ev.preventDefault();
        openModal();
      });
    }

    for (var c = 0; c < closers.length; c++) {
      closers[c].addEventListener("click", function () {
        closeModal();
      });
    }

    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) {
        closeModal();
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal.getAttribute("data-open") === "true") {
        closeModal();
      }
    });

    if (emailInput) {
      emailInput.addEventListener("input", function () {
        if (emailBar) emailBar.removeAttribute("data-warn");
        if (cardPayErr) cardPayErr.style.display = "none";
        try {
          localStorage.setItem("dp_buyer_email", emailInput.value.trim());
        } catch (_) {}
      });
    }

    function resetCardBusyState() {
      cardBusy = false;
      if (cardPayBtn) cardPayBtn.disabled = false;
      if (cardBtnIdle) cardBtnIdle.style.display = "";
      if (cardBtnBusy) cardBtnBusy.style.display = "none";
    }

    window.addEventListener("pageshow", function () {
      resetCardBusyState();
    });

    if (cardPayBtn && emailInput) {
      cardPayBtn.addEventListener("click", function () {
        if (cardBusy) return;
        var currentLang =
          document.documentElement.getAttribute("data-site-lang") || "zh";
        var emailVal = (emailInput.value || "").trim();
        if (!emailVal || emailVal.indexOf("@") <= 0 || emailVal.indexOf(".") <= 0) {
          if (emailBar) emailBar.setAttribute("data-warn", "true");
          if (cardPayErr) {
            cardPayErr.textContent =
              currentLang === "en"
                ? "Please enter a valid email address above to receive your License Key."
                : "请先在上方输入有效的邮箱地址，用于接收 Pro 激活码。";
            cardPayErr.style.display = "";
          }
          emailInput.focus();
          return;
        }

        cardBusy = true;
        cardPayBtn.disabled = true;
        if (cardPayErr) cardPayErr.style.display = "none";
        if (cardBtnIdle) cardBtnIdle.style.display = "none";
        if (cardBtnBusy) cardBtnBusy.style.display = "";

        window
          .fetch(apiBase + "/api/checkout/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productSlug: "deskpulse-pro",
              paymentMethod: "card",
              buyerEmail: emailVal,
            }),
          })
          .then(function (resp) {
            return resp.json().then(function (body) {
              return { ok: resp.ok, status: resp.status, body: body };
            });
          })
          .then(function (res) {
            if (!res.ok || !res.body) {
              var msg =
                (res.body && res.body.message) ||
                (currentLang === "en"
                  ? "Unable to start card checkout. Please try again later."
                  : "创建支付会话失败，请稍后重试。");
              throw new Error(Array.isArray(msg) ? msg.join("; ") : String(msg));
            }
            if (res.body.orderNo && res.body.checkoutToken) {
              var form = document.createElement("form");
              form.method = "POST";
              form.action = apiBase + "/pay/session-launch";
              form.style.display = "none";
              var fields = {
                orderNo: res.body.orderNo,
                checkoutToken: res.body.checkoutToken,
              };
              for (var k in fields) {
                if (Object.prototype.hasOwnProperty.call(fields, k)) {
                  var inp = document.createElement("input");
                  inp.type = "hidden";
                  inp.name = k;
                  inp.value = fields[k];
                  form.appendChild(inp);
                }
              }
              document.body.appendChild(form);
              form.submit();
              return;
            }
            if (res.body.redirectUrl) {
              window.location.href = res.body.redirectUrl;
              return;
            }
            throw new Error(
              currentLang === "en"
                ? "Missing checkout redirect URL."
                : "未获取到收银台跳转地址。"
            );
          })
          .catch(function (err) {
            resetCardBusyState();
            if (cardPayErr) {
              cardPayErr.textContent = err && err.message ? err.message : String(err);
              cardPayErr.style.display = "";
            }
          });
      });
    }

    if (copyBtn && emailInput) {
      copyBtn.addEventListener("click", function () {
        var value = (emailInput.value || "").trim();
        if (!value) {
          if (emailBar) emailBar.setAttribute("data-warn", "true");
          emailInput.focus();
          return;
        }
        var markCopied = function () {
          setCopiedVisual(true);
          if (copyTimer) clearTimeout(copyTimer);
          copyTimer = setTimeout(function () {
            setCopiedVisual(false);
          }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(markCopied, function () {
            emailInput.select();
            document.execCommand("copy");
            markCopied();
          });
        } else {
          emailInput.select();
          document.execCommand("copy");
          markCopied();
        }
      });
    }

    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get("buy") === "1" || params.get("openPurchase") === "1") {
        openModal();
      }
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initLanguageControls();
      initShowcaseTabs();
      initOsHighlight();
      initPurchaseModal();
    });
  } else {
    initLanguageControls();
    initShowcaseTabs();
    initOsHighlight();
    initPurchaseModal();
  }
})();
