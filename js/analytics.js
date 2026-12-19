(() => {
  const CONFIG = Object.freeze({ enabled: false, provider: "", siteId: "" });
  const consentGiven = () => {
    try { return localStorage.getItem("jansaathi.analytics-consent.v1") === "yes"; }
    catch (error) { return false; }
  };

  function track(eventName, properties = {}) {
    if (!CONFIG.enabled || !consentGiven()) return;
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(eventName)) return;
    const safeProperties = {};
    for (const [key, value] of Object.entries(properties)) {
      if (!/^(category|service_id|language|placement)$/.test(key)) continue;
      if (typeof value === "string" && value.length <= 60) safeProperties[key] = value;
    }
    if (CONFIG.provider && typeof window.JansaathiAnalyticsProvider?.track === "function") {
      window.JansaathiAnalyticsProvider.track(eventName, safeProperties);
    }
  }

  window.JansaathiAnalytics = {
    configured: CONFIG.enabled && Boolean(CONFIG.provider && CONFIG.siteId),
    track,
    notice: "Analytics is not connected yet. Configure a supported analytics provider to view real visitor statistics."
  };
})();
