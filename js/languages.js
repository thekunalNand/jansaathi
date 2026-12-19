(() => {
  const supported = {
    en: { name: "English", locale: "en-IN", direction: "ltr" },
    hi: { name: "हिन्दी", locale: "hi-IN", direction: "ltr" },
    or: { name: "ଓଡ଼ିଆ", locale: "or-IN", direction: "ltr" },
    pa: { name: "ਪੰਜਾਬੀ", locale: "pa-IN", direction: "ltr" },
    bn: { name: "বাংলা", locale: "bn-IN", direction: "ltr" }
  };
  const planned = [
    { code: "as", name: "Assamese" }, { code: "brx", name: "Bodo" },
    { code: "doi", name: "Dogri" }, { code: "gu", name: "Gujarati" },
    { code: "kn", name: "Kannada" }, { code: "ks", name: "Kashmiri", direction: "rtl" },
    { code: "kok", name: "Konkani" }, { code: "mai", name: "Maithili" },
    { code: "ml", name: "Malayalam" }, { code: "mni", name: "Manipuri" },
    { code: "mr", name: "Marathi" }, { code: "ne", name: "Nepali" },
    { code: "sa", name: "Sanskrit" }, { code: "sat", name: "Santali" },
    { code: "sd", name: "Sindhi", direction: "rtl" }, { code: "ta", name: "Tamil" },
    { code: "te", name: "Telugu" }, { code: "ur", name: "Urdu", direction: "rtl" }
  ];
  const plannedInternational = [
    { code: "ar", name: "Arabic", locale: "ar-IN", direction: "rtl" },
    { code: "es", name: "Spanish", locale: "es-ES", direction: "ltr" },
    { code: "fr", name: "French", locale: "fr-FR", direction: "ltr" }
  ];
  const languageTag = code => supported[code]?.locale || (code === "ur" ? "ur-IN" : `${code}-IN`);

  window.JansaathiLanguages = {
    supported,
    planned,
    plannedInternational,
    languageTag,
    direction(code) {
      return supported[code]?.direction || planned.find(item => item.code === code)?.direction ||
        plannedInternational.find(item => item.code === code)?.direction || "ltr";
    },
    async load(code) {
      const selected = supported[code] ? code : "en";
      const response = await fetch(`translations/${selected}.json`);
      if (!response.ok) throw new Error(`Could not load the ${selected} translation (${response.status}).`);
      return { selected, dictionary: await response.json() };
    },
    apply(dictionary) {
      document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.dataset.i18n;
        if (typeof dictionary[key] === "string") element.innerHTML = dictionary[key];
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const value = dictionary[element.dataset.i18nPlaceholder];
        if (typeof value === "string") element.setAttribute("placeholder", value);
      });
      document.querySelectorAll("[data-i18n-aria-label]").forEach(element => {
        const value = dictionary[element.dataset.i18nAriaLabel];
        if (typeof value === "string") element.setAttribute("aria-label", value);
      });
    }
  };
})();
