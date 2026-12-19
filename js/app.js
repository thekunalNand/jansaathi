(() => {
  const $ = selector => document.querySelector(selector);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const safeExternalUrl = value => {
    const url = new URL(value, window.location.href);
    if (url.protocol !== "https:" || url.origin === window.location.origin) {
      throw new Error("An official destination is not a valid external HTTPS URL.");
    }
    return url.href;
  };
  const iconFor = id => ({
    "birth-certificate": "▤", "income-certificate": "◉", "caste-certificate": "◇",
    "domicile-certificate": "⌂", "residence-certificate": "⌖"
  })[id] || "▤";
  let language = "en";
  let translation = {};
  let pendingWorker;
  let deferredInstall;

  function readPreference(key) {
    try { return localStorage.getItem(key); }
    catch (error) { console.warn("A saved preference is unavailable on this device.", error); return null; }
  }

  function savePreference(key, value) {
    try { localStorage.setItem(key, value); }
    catch (error) { console.warn("A preference could not be saved on this device.", error); }
  }

  function announce(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(announce.timer);
    announce.timer = window.setTimeout(() => { toast.hidden = true; }, 3500);
  }

  function displayDate(value) {
    if (!value) return "Not verified";
    return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(new Date(`${value}T12:00:00`));
  }

  function renderServices(services) {
    const target = $("#certificate-list");
    if (!target) return;
    target.replaceChildren();
    services.forEach(service => {
      const article = document.createElement("article");
      article.className = "service-card";
      article.innerHTML = `<div class="service-card-top"><span class="service-card-icon" aria-hidden="true">${iconFor(service.id)}</span><span class="status-pill">${service.verifiedAt ? "Reviewed guidance" : "Sample · not verified"}</span></div><h3>${escapeHtml(service.name)}</h3><p>${escapeHtml(service.summary)}</p>`;
      const link = document.createElement("a");
      link.className = "text-link";
      link.href = safeExternalUrl(service.officialUrl);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Find an official starting point ↗";
      article.append(link);
      target.append(article);
    });
  }

  async function renderOfficialLinks() {
    const target = $("#official-link-list");
    if (!target) return;
    try {
      const response = await fetch("data/official-links.json");
      if (!response.ok) throw new Error(`Official link directory could not be loaded (${response.status}).`);
      const links = await response.json();
      if (!Array.isArray(links)) throw new Error("Official link directory has an unexpected format.");
      target.replaceChildren();
      links.forEach(link => {
        const anchor = document.createElement("a");
        anchor.className = "official-link-card";
        anchor.href = safeExternalUrl(link.url);
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.innerHTML = `<span class="link-card-top"><span>${escapeHtml(link.kind)}</span><span aria-hidden="true">↗</span></span><h3>${escapeHtml(link.name)}</h3><p>${escapeHtml(link.description)}</p><b>Open external portal ↗</b>`;
        anchor.addEventListener("click", () => window.JansaathiAnalytics.track("official_link_click", { placement: link.id }));
        target.append(anchor);
      });
    } catch (error) {
      console.error(error);
      target.textContent = "The link directory could not be loaded. Please try again online or use the official portals listed in the project README.";
    }
  }

  function renderResults(query) {
    const target = $("#search-results");
    const results = window.JansaathiSearch.search(query);
    target.replaceChildren();
    if (!query.trim()) return;
    window.JansaathiSearch.saveRecent(query.trim());
    window.JansaathiAnalytics.track("search", { category: "service" });
    if (!results.length) {
      const empty = document.createElement("div");
      empty.className = "no-results";
      empty.innerHTML = `<strong>No matching guide found.</strong> Try a shorter term or another language. For authoritative requirements, start from an official portal below.`;
      target.append(empty);
      return;
    }
    const panel = document.createElement("div");
    panel.className = "results-panel";
    const heading = document.createElement("div");
    heading.className = "results-heading";
    heading.innerHTML = `<strong>${results.length} ${results.length === 1 ? "starting point" : "starting points"}</strong><span>Sample guidance · confirm official rules</span>`;
    panel.append(heading);
    results.forEach(service => {
      const item = document.createElement("article");
      item.className = "result-item";
      const documents = service.documents.map(value => `<li>${escapeHtml(value)}</li>`).join("");
      const steps = service.instructions.map(value => `<li>${escapeHtml(value)}</li>`).join("");
      const terms = service.terms.map(value => `<span>${escapeHtml(value)}</span>`).join(" · ");
      item.innerHTML = `<h3>${escapeHtml(service.name)}</h3><p>${escapeHtml(service.summary)}</p><div class="result-details"><strong>Eligibility:</strong> ${escapeHtml(service.eligibility)}<br><strong>Location:</strong> ${escapeHtml(service.state)}</div><details><summary>Documents and application steps</summary><div class="result-details"><strong>Documents:</strong><ul>${documents}</ul><strong>What to do:</strong><ol>${steps}</ol></div></details><div class="result-details"><strong>Search terms:</strong> ${terms}</div><span class="small-muted">Last verified: ${escapeHtml(displayDate(service.verifiedAt))}</span>`;
      const officialLink = document.createElement("a");
      officialLink.className = "result-official";
      officialLink.href = safeExternalUrl(service.officialUrl);
      officialLink.target = "_blank";
      officialLink.rel = "noopener noreferrer";
      officialLink.textContent = "Open official starting point ↗";
      officialLink.addEventListener("click", () => window.JansaathiAnalytics.track("official_link_click", { service_id: service.id, placement: "search" }));
      item.append(document.createElement("br"), officialLink);
      if ("speechSynthesis" in window) {
        const hear = document.createElement("button");
        hear.type = "button";
        hear.className = "text-button";
        hear.textContent = "Hear summary";
        hear.style.marginLeft = "12px";
        hear.setAttribute("aria-label", `Hear summary for ${service.name}`);
        hear.addEventListener("click", () => {
          const spoken = `${service.name}. ${service.summary} Eligibility: ${service.eligibility}`;
          if (window.JansaathiVoice.speak(spoken, language)) window.JansaathiAnalytics.track("voice_response", { language });
        });
        officialLink.after(hear);
      }
      panel.append(item);
    });
    target.append(panel);
  }

  function setupSearch() {
    const form = $("#search-form");
    const input = $("#service-search");
    const suggestions = $("#search-suggestions");
    const clear = $("#clear-search");
    function renderSuggestions() {
      const values = window.JansaathiSearch.suggestions(input.value);
      suggestions.replaceChildren();
      if (!input.value.trim() && values.length) {
        const heading = document.createElement("div");
        heading.className = "recent-heading";
        heading.textContent = "Recent searches · stored on this device";
        suggestions.append(heading);
      }
      values.forEach(value => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "suggestion-option";
        button.setAttribute("role", "option");
        button.textContent = value;
        button.addEventListener("click", () => {
          input.value = value;
          suggestions.hidden = true;
          renderResults(value);
        });
        suggestions.append(button);
      });
      if (!input.value.trim() && values.length) {
        const clearRecent = document.createElement("button");
        clearRecent.type = "button";
        clearRecent.className = "suggestion-option clear-recent";
        clearRecent.textContent = "Clear recent searches";
        clearRecent.addEventListener("click", () => {
          window.JansaathiSearch.clearRecent();
          suggestions.replaceChildren();
          suggestions.hidden = true;
          announce("Recent searches cleared on this device.");
        });
        suggestions.append(clearRecent);
      }
      suggestions.hidden = values.length === 0;
    }
    input.addEventListener("input", () => {
      clear.hidden = input.value.length === 0;
      renderSuggestions();
      if (!input.value.trim()) $("#search-results").replaceChildren();
    });
    input.addEventListener("focus", renderSuggestions);
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") suggestions.hidden = true;
      if (event.key === "Enter" && suggestions.querySelector("button") && !input.value.trim()) {
        event.preventDefault();
        suggestions.querySelector("button").click();
      }
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      suggestions.hidden = true;
      renderResults(input.value);
    });
    clear.addEventListener("click", () => {
      input.value = "";
      clear.hidden = true;
      $("#search-results").replaceChildren();
      renderSuggestions();
      input.focus();
    });
    document.addEventListener("click", event => {
      if (!form.contains(event.target)) suggestions.hidden = true;
    });
  }

  const checklistItems = [
    ["identify-service", "Confirm the exact service and purpose"],
    ["find-authority", "Find the responsible official department or portal"],
    ["check-requirements", "Read the current official document checklist"],
    ["check-costs", "Confirm any fee and payment method on the official site"],
    ["save-reference", "Keep your application receipt somewhere private"]
  ];
  function setupChecklist() {
    const target = $("#document-checklist");
    const key = "jansaathi.checklist.v1";
    let checked = [];
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(saved)) checked = saved.filter(id => checklistItems.some(([itemId]) => id === itemId));
    } catch (error) { console.warn("Checklist state could not be read from this device.", error); }
    const render = () => {
      target.replaceChildren();
      checklistItems.forEach(([id, label]) => {
        const wrapper = document.createElement("label");
        wrapper.className = "checklist-item";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = checked.includes(id);
        input.addEventListener("change", () => {
          checked = input.checked ? [...checked, id] : checked.filter(value => value !== id);
          try { localStorage.setItem(key, JSON.stringify(checked)); }
          catch (error) { console.warn("Checklist state could not be saved on this device.", error); announce("Checklist could not be saved on this device."); }
        });
        const text = document.createElement("span");
        text.textContent = label;
        wrapper.append(input, text);
        target.append(wrapper);
      });
    };
    render();
    $("#clear-checklist").addEventListener("click", () => {
      checked = [];
      try { localStorage.removeItem(key); }
      catch (error) { console.warn("Checklist could not be cleared from this device.", error); announce("Checklist could not be cleared from this device."); return; }
      render();
      announce("Checklist cleared on this device.");
    });
  }

  async function setLanguage(next) {
    const status = $("#translation-status");
    try {
      const loaded = await window.JansaathiLanguages.load(next);
      language = loaded.selected;
      translation = loaded.dictionary;
      document.documentElement.lang = language;
      document.documentElement.dir = window.JansaathiLanguages.direction(language);
      window.JansaathiLanguages.apply(translation);
      savePreference("jansaathi.language.v1", language);
      $("#language-select").value = language;
      const complete = language === "en";
      status.textContent = complete ? "English interface · starter content" : `${translation.translationStatus}. Other guidance may display in English.`;
      status.classList.toggle("translation-incomplete", !complete);
      window.JansaathiAnalytics.track("language_change", { language });
    } catch (error) {
      console.error(error);
      status.textContent = "Translation could not be loaded. English remains available.";
      status.classList.add("translation-incomplete");
      $("#language-select").value = "en";
    }
  }

  function setupTheme() {
    const key = "jansaathi.theme.v1";
    const button = $("#theme-toggle");
    const saved = readPreference(key);
    if (saved === "dark") document.body.classList.add("dark-mode");
    const updateLabel = () => {
      const dark = document.body.classList.contains("dark-mode");
      button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      button.title = dark ? "Switch to light mode" : "Switch to dark mode";
    };
    updateLabel();
    button.addEventListener("click", () => {
      document.body.classList.toggle("dark-mode");
      const value = document.body.classList.contains("dark-mode") ? "dark" : "light";
      savePreference(key, value);
      updateLabel();
    });
  }

  function setupVoice() {
    const button = $("#voice-button");
    const notice = $("#voice-notice");
    if (!window.JansaathiVoice.supported) {
      button.disabled = true;
      button.title = "Voice search is not supported in this browser; use text search.";
      notice.hidden = false;
      notice.textContent = "Voice search is not supported in this browser. Text search is available.";
      return;
    }
    button.addEventListener("click", () => {
      notice.replaceChildren();
      const message = document.createElement("span");
      message.textContent = "Speech recognition may send audio to your browser provider for processing. Microphone permission is required. JANSAATHI does not receive or store audio.";
      const start = document.createElement("button");
      start.type = "button";
      start.className = "text-button";
      start.textContent = "I understand — start";
      start.style.marginLeft = "10px";
      start.addEventListener("click", () => {
        notice.replaceChildren();
        notice.textContent = "Listening…";
        window.JansaathiVoice.start(language, words => {
          $("#service-search").value = words;
          $("#clear-search").hidden = false;
          renderResults(words);
          notice.textContent = `Recognized: “${words}”. Check the words before using the guidance.`;
        }, text => {
          if (text) notice.textContent = text;
        });
      });
      notice.append(message, start);
      notice.hidden = false;
    });
  }

  function setupAnalyticsConsent() {
    const checkbox = $("#analytics-consent-toggle");
    const status = $("#analytics-consent-status");
    try { checkbox.checked = localStorage.getItem("jansaathi.analytics-consent.v1") === "yes"; }
    catch (error) { console.warn("Analytics preference is unavailable on this device.", error); }
    const refresh = () => {
      status.textContent = window.JansaathiAnalytics.configured
        ? checkbox.checked ? "Optional analytics is enabled on this device." : "Optional analytics is off on this device."
        : "Analytics is not connected; tracking remains off regardless of this preference.";
    };
    refresh();
    checkbox.addEventListener("change", () => {
      savePreference("jansaathi.analytics-consent.v1", checkbox.checked ? "yes" : "no");
      refresh();
    });
  }

  function setupNavigation() {
    const toggle = $(".menu-toggle");
    const nav = $("#primary-nav");
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector(".sr-only").textContent = open ? "Close navigation" : "Open navigation";
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }));
    $("#language-select").addEventListener("change", event => setLanguage(event.target.value));
    $("#current-year").textContent = new Date().getFullYear();
  }

  function setupPwa() {
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferredInstall = event;
      $("#install-app").hidden = false;
    });
    $("#install-app").addEventListener("click", async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      $("#install-app").hidden = true;
    });
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" }).then(registration => {
      if (registration.waiting) showUpdate(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdate(worker);
        });
      });
    }).catch(error => console.error("Offline support could not be registered.", error));
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload());
    $("#update-button").addEventListener("click", () => pendingWorker?.postMessage({ type: "SKIP_WAITING" }));
    function showUpdate(worker) {
      pendingWorker = worker;
      $("#update-banner").hidden = false;
    }
  }

  async function init() {
    setupNavigation();
    setupTheme();
    setupChecklist();
    setupAnalyticsConsent();
    setupPwa();
    await setLanguage(readPreference("jansaathi.language.v1") || "en");
    try {
      const services = await window.JansaathiSearch.load();
      renderServices(services.filter(service => service.category === "Certificates"));
      $("#service-search").disabled = false;
      $("#search-submit").disabled = false;
      $("#voice-button").disabled = false;
      $("#search-state").hidden = true;
      setupSearch();
      setupVoice();
    } catch (error) {
      console.error(error);
      $("#certificate-list").textContent = "Guidance could not be loaded. Try again when online.";
      $("#search-state").textContent = "Search is unavailable because guidance could not be loaded. Try again when online.";
      $("#voice-button").disabled = true;
      $("#search-submit").title = "Guidance data is unavailable.";
    }
    await renderOfficialLinks();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
