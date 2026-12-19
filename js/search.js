(() => {
  const RECENT_KEY = "jansaathi.recent-searches.v1";
  const normalize = value => String(value || "").normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
  const safeRecent = () => {
    try {
      const value = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      return Array.isArray(value) ? value.filter(item => typeof item === "string").slice(0, 5) : [];
    } catch (error) {
      console.warn("Recent searches could not be read from this device.", error);
      return [];
    }
  };
  const storeRecent = query => {
    if (!query) return;
    try {
      const next = [query, ...safeRecent().filter(item => item !== query)].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch (error) {
      console.warn("Recent searches could not be saved on this device.", error);
    }
  };
  const searchableText = item => normalize([
    item.name, item.category, item.summary, item.eligibility, item.state,
    ...(item.terms || []), ...(item.documents || [])
  ].join(" "));

  window.JansaathiSearch = {
    services: [],
    async load() {
      const [serviceResponse, linkResponse] = await Promise.all([
        fetch("data/services.json"),
        fetch("data/official-links.json")
      ]);
      if (!serviceResponse.ok) throw new Error(`Service guidance could not be loaded (${serviceResponse.status}).`);
      if (!linkResponse.ok) throw new Error(`Official link search data could not be loaded (${linkResponse.status}).`);
      const [services, links] = await Promise.all([serviceResponse.json(), linkResponse.json()]);
      if (!Array.isArray(services) || !Array.isArray(links)) throw new Error("Search data has an unexpected format.");
      const portalGuides = links.map(link => ({
        id: `portal-${link.id}`,
        name: link.name,
        category: "Official portal",
        summary: link.description,
        eligibility: "Use the portal's current information for the service and your situation. JANSAATHI does not determine eligibility.",
        documents: ["Check the official portal's current service-specific requirements."],
        instructions: ["Open the official portal directly.", "Review its current instructions and privacy information before proceeding."],
        terms: [link.kind, "portal", "government", "official"],
        state: "National portal; availability and services may vary",
        officialUrl: link.url,
        verifiedAt: link.verifiedAt,
        sample: true
      }));
      this.services = [...services, ...portalGuides];
      return this.services;
    },
    search(query) {
      const normalized = normalize(query);
      if (!normalized) return [];
      const tokens = normalized.split(" ").filter(Boolean);
      return this.services.map(item => {
        const corpus = searchableText(item);
        const matches = tokens.filter(token => corpus.includes(token)).length;
        const exact = normalize(item.name) === normalized ? 3 : 0;
        return { item, score: matches + exact };
      }).filter(result => result.score > 0 && tokens.every(token => searchableText(result.item).includes(token)))
        .sort((a, b) => b.score - a.score).map(result => result.item);
    },
    suggestions(query) {
      const normalized = normalize(query);
      if (!normalized) return safeRecent();
      return this.services.filter(item => searchableText(item).includes(normalized))
        .slice(0, 4).map(item => item.name);
    },
    saveRecent: storeRecent,
    clearRecent() {
      try { localStorage.removeItem(RECENT_KEY); }
      catch (error) { console.warn("Recent searches could not be cleared from this device.", error); }
    }
  };
})();
