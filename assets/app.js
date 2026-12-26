/**
 * GG GLOBAL — 1st Drop 공용 스크립트 (다국어 · 에셋 슬롯 · 정품 인증)
 */
(function () {
  const LANG_STORAGE_KEY = "gg_global_lang";
  const DEMO_STORAGE_KEY = "gg_global_demo_scans_v1";
  const SUPPORTED_LANGS = ["ko", "en", "ja"];

  function getConfig() {
    return window.SITE_CONFIG || {};
  }

  function getDict(lang) {
    const all = window.I18N || {};
    return all[lang] || all.ko || {};
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") || "").toLowerCase();
    if (SUPPORTED_LANGS.includes(urlLang)) return urlLang;

    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (SUPPORTED_LANGS.includes(saved)) return saved;
    } catch (_) {
      /* ignore storage errors */
    }

    const nav = (navigator.language || "ko").toLowerCase();
    if (nav.startsWith("ja")) return "ja";
    if (nav.startsWith("en")) return "en";
    return "ko";
  }

  let currentLang = detectInitialLang();
  let lastVerifyResult = null;
  let lastVerifyState = "idle";

  function t(key) {
    const dict = getDict(currentLang);
    return dict[key] !== undefined ? dict[key] : key;
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;

    const pageType = document.body.dataset.page;
    document.title = pageType === "verify" ? t("metaTitleVerify") : t("metaTitleIndex");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      el.setAttribute("placeholder", t(key));
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (pageType === "verify") {
      renderVerifyResult(lastVerifyState, lastVerifyResult);
    }
  }

  function setLang(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    currentLang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (_) {
      /* ignore storage errors */
    }
    applyTranslations();
  }

  function mountBrandAssets() {
    const cfg = getConfig();
    const assets = cfg.assets || {};

    document.querySelectorAll("[data-brand-logo]").forEach((container) => {
      if (assets.logo) {
        container.innerHTML = `<img src="${escapeAttr(assets.logo)}" alt="${escapeAttr(cfg.brand?.name || "GG GLOBAL")}">`;
      }
    });

    document.querySelectorAll("[data-media-slot]").forEach((slot) => {
      const key = slot.getAttribute("data-media-slot");
      const src = assets[key];
      const placeholder = slot.querySelector(".media-placeholder");
      if (src) {
        const img = document.createElement("img");
        img.src = src;
        img.alt = slot.getAttribute("data-media-alt") || "";
        img.loading = key === "heroKeyring" ? "eager" : "lazy";
        img.addEventListener("error", () => {
          img.remove();
          if (placeholder) placeholder.style.display = "flex";
        });
        if (placeholder) placeholder.style.display = "none";
        slot.appendChild(img);
      }
    });
  }

  function mountOfficialLinks() {
    const row = document.getElementById("official-links-row");
    const pending = document.getElementById("official-links-pending");
    if (!row) return;

    const links = (getConfig().links || {});
    const entries = [
      { key: "instagram", labelKey: "linkInstagram" },
      { key: "website", labelKey: "linkWebsite" },
      { key: "kakao", labelKey: "linkKakao" },
      { key: "email", labelKey: "linkEmail", isEmail: true },
    ].filter((item) => Boolean(links[item.key] && String(links[item.key]).trim()));

    row.innerHTML = "";
    if (entries.length === 0) {
      if (pending) pending.style.display = "block";
      return;
    }

    if (pending) pending.style.display = "none";
    entries.forEach((item) => {
      const raw = String(links[item.key]).trim();
      const href = item.isEmail && !raw.startsWith("mailto:") ? `mailto:${raw}` : raw;
      const a = document.createElement("a");
      a.className = "btn btn-secondary";
      a.href = href;
      if (!item.isEmail) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.setAttribute("data-i18n", item.labelKey);
      a.textContent = t(item.labelKey);
      row.appendChild(a);
    });
  }

  function escapeAttr(val) {
    return String(val).replace(/[&<>"']/g, (ch) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[ch];
    });
  }

  function normalizeCode(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "");
  }

  function formatDateTime(iso) {
    if (!iso) return "-";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      const localeMap = { ko: "ko-KR", en: "en-US", ja: "ja-JP" };
      return new Intl.DateTimeFormat(localeMap[currentLang] || "ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(d);
    } catch (_) {
      return String(iso);
    }
  }

  function loadDemoState() {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveDemoState(state) {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      /* ignore storage errors */
    }
  }

  function isDemoActive() {
    const verification = getConfig().verification || {};
    return verification.demoMode || !verification.apiEndpoint;
  }

  async function verifyCodeDemo(code) {
    const verification = getConfig().verification || {};
    const demoCodes = verification.demoCodes || {};
    const nowIso = new Date().toISOString();

    await new Promise((resolve) => setTimeout(resolve, 260));

    const entry = demoCodes[code];
    if (!entry) {
      return { ok: false, state: "not_found", code };
    }
    if (entry.blocked) {
      return {
        ok: false,
        state: "blocked",
        code,
        editionNo: entry.editionNo,
        productName: entry.productName,
      };
    }

    const store = loadDemoState();
    const record = store[code] || {
      scanCount: entry.preScanned || 0,
      firstScannedAt: entry.firstScannedAt || "",
    };

    record.scanCount += 1;
    if (!record.firstScannedAt) {
      record.firstScannedAt = nowIso;
    }
    record.lastScannedAt = nowIso;
    store[code] = record;
    saveDemoState(store);

    return {
      ok: true,
      state: record.scanCount === 1 ? "first_verified" : "already_verified",
      code,
      editionNo: entry.editionNo,
      productName: entry.productName,
      scanCount: record.scanCount,
      firstScannedAt: record.firstScannedAt,
      lastScannedAt: record.lastScannedAt,
    };
  }

  async function verifyCodeLive(code) {
    const endpoint = String(getConfig().verification.apiEndpoint).trim();
    const sep = endpoint.includes("?") ? "&" : "?";
    const url = `${endpoint}${sep}code=${encodeURIComponent(code)}`;

    const res = await fetch(url, { method: "GET", cache: "no-store" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  }

  function renderVerifyResult(state, data) {
    const card = document.getElementById("verify-result");
    if (!card) return;

    lastVerifyState = state;
    lastVerifyResult = data;
    card.dataset.state = state;

    const badgeEl = document.getElementById("result-badge");
    const titleEl = document.getElementById("result-title");
    const descEl = document.getElementById("result-desc");
    const metaEl = document.getElementById("result-meta");

    const map = {
      idle: { badge: "VERIFICATION READY", titleKey: "statusIdleTitle", descKey: "statusIdleDesc" },
      loading: { badge: "CHECKING", titleKey: "statusLoadingTitle", descKey: "statusLoadingDesc" },
      first_verified: { badgeKey: "statusFirstBadge", titleKey: "statusFirstTitle", descKey: "statusFirstDesc" },
      already_verified: { badgeKey: "statusDuplicateBadge", titleKey: "statusDuplicateTitle", descKey: "statusDuplicateDesc" },
      not_found: { badgeKey: "statusNotFoundBadge", titleKey: "statusNotFoundTitle", descKey: "statusNotFoundDesc" },
      blocked: { badgeKey: "statusBlockedBadge", titleKey: "statusBlockedTitle", descKey: "statusBlockedDesc" },
      invalid: { badgeKey: "statusInvalidBadge", titleKey: "statusInvalidTitle", descKey: "statusInvalidDesc" },
      error: { badgeKey: "statusErrorBadge", titleKey: "statusErrorTitle", descKey: "statusErrorDesc" },
    };

    const spec = map[state] || map.idle;
    if (badgeEl) badgeEl.textContent = spec.badgeKey ? t(spec.badgeKey) : spec.badge;
    if (titleEl) titleEl.textContent = t(spec.titleKey);
    if (descEl) descEl.textContent = t(spec.descKey);

    if (!metaEl) return;
    metaEl.innerHTML = "";
    if (!data || state === "idle" || state === "loading") return;

    const rows = [];
    if (data.code) {
      rows.push({ label: t("fieldCode"), value: data.code });
    }
    if (data.editionNo) {
      rows.push({ label: t("fieldEdition"), value: `#${data.editionNo} ${t("fieldEditionOf")}` });
    }
    if (data.productName) {
      rows.push({ label: t("fieldProduct"), value: data.productName });
    }
    if (typeof data.scanCount === "number") {
      rows.push({ label: t("fieldScanCount"), value: `${data.scanCount} ${t("fieldCountUnit")}` });
    }
    if (data.firstScannedAt) {
      rows.push({
        label: t("fieldFirstScanned"),
        value:
          state === "first_verified"
            ? `${formatDateTime(data.firstScannedAt)} (${t("fieldTimeFirst")})`
            : formatDateTime(data.firstScannedAt),
      });
    }
    if (data.lastScannedAt && state === "already_verified") {
      rows.push({ label: t("fieldCurrentScanned"), value: formatDateTime(data.lastScannedAt) });
    }

    rows.forEach((row) => {
      const div = document.createElement("div");
      div.className = "meta-row";
      const dt = document.createElement("dt");
      dt.textContent = row.label;
      const dd = document.createElement("dd");
      dd.textContent = row.value;
      div.appendChild(dt);
      div.appendChild(dd);
      metaEl.appendChild(div);
    });
  }

  async function runVerification(rawInput) {
    const input = document.getElementById("serial-input");
    const submitBtn = document.getElementById("verify-submit");
    const code = normalizeCode(rawInput);
    if (input) input.value = code;

    const pattern = getConfig().verification?.codePattern || /^GG-[A-Z0-9]{2,6}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
    if (!code || !pattern.test(code)) {
      renderVerifyResult("invalid", code ? { code } : null);
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t("btnChecking");
    }
    renderVerifyResult("loading", { code });

    try {
      const res = isDemoActive() ? await verifyCodeDemo(code) : await verifyCodeLive(code);
      const validStates = ["first_verified", "already_verified", "not_found", "blocked", "invalid"];
      const nextState = validStates.includes(res.state) ? res.state : "error";
      renderVerifyResult(nextState, res);
    } catch (_) {
      renderVerifyResult("error", { code });
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = t("btnCheck");
      }
    }
  }

  function initVerifyPage() {
    const form = document.getElementById("verify-form");
    const input = document.getElementById("serial-input");
    const demoPanel = document.getElementById("demo-panel");
    const resetBtn = document.getElementById("demo-reset-btn");

    if (demoPanel) {
      demoPanel.style.display = isDemoActive() ? "block" : "none";
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        runVerification(input ? input.value : "");
      });
    }

    document.querySelectorAll("[data-sample-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sample = btn.getAttribute("data-sample-code");
        runVerification(sample);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        try {
          localStorage.removeItem(DEMO_STORAGE_KEY);
        } catch (_) {
          /* ignore */
        }
        renderVerifyResult("idle", null);
        if (input) input.value = "";
        alert(t("demoResetDone"));
      });
    }

    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get("code");
    if (codeFromUrl) {
      runVerification(codeFromUrl);
    } else {
      renderVerifyResult("idle", null);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.dataset.lang));
    });

    mountBrandAssets();
    mountOfficialLinks();
    applyTranslations();

    if (document.body.dataset.page === "verify") {
      initVerifyPage();
    }
  });
})();
