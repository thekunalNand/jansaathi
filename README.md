# JANSAATHI

**One App. Every Language. Every Citizen.**

JANSAATHI is an independent public-information guide for people navigating government services in India. It is not a government department and cannot issue documents, approve applications, or look up private application records.

> **Notice:** JANSAATHI is an independent public guidance platform. It is not affiliated with any government department. Always verify information through official government websites.

## Run locally

This is a dependency-free static site. Serve the repository root over HTTP (service workers do not work from `file://`):

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Search, language preference, saved checklists, theme preference, and recent searches work in the browser. Voice features depend on the browser and operating-system speech services. Analytics is off unless a provider is explicitly configured.

## Deploy to GitHub Pages (₹0)

1. Push the `main` branch to the public `thekunalNand/jansaathi` repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
3. Wait for the Pages deployment to finish. The site should appear at `https://thekunalNand.github.io/jansaathi/`.
4. Confirm the application at that URL, including its manifest, service worker, and offline page. Pages uses HTTPS automatically.

The app uses relative paths and is designed to work when hosted below the domain root. No paid API, account system, backend, or secret is required. GitHub Pages is static hosting; it cannot securely authenticate administrators or access private government application data.

## Install on Android

Open the deployed site in Chrome on Android, use the browser menu, and choose **Install app** or **Add to Home screen**. Installation availability varies by browser and device. An install prompt appears in-app only when the browser exposes the install event. Keep the site open online occasionally to receive reviewed content updates.

## Project map

| Path | Purpose |
| --- | --- |
| `index.html` | Accessible homepage, service discovery, guides, checklists, and FAQs |
| `assets/css/style.css` | Responsive visual system, reduced-motion and dark-mode styles |
| `js/` | Search, language loading, voice, analytics, PWA and interface behavior |
| `data/` | Clearly scoped starter guidance and public official links |
| `translations/` | Initial UI translations; incomplete languages fall back to English |
| `pages/` | About, privacy, disclaimer and help |
| `admin/` | Unauthenticated local/demo content and analytics views |
| `manifest.json`, `service-worker.js`, `offline.html` | Installability and public-resource offline shell |

## Content verification and maintenance

The initial certificate entries are general navigation guidance, not verified state rules. Do not treat them as authoritative eligibility, fees, deadlines, or required-document lists. Before publishing specific scheme or state content, have a responsible reviewer verify the department source, official URL, jurisdiction, applicable dates, eligibility, and documents; record a verification date and link to that source. Remove expired or broken information promptly. Do not add claims based on an unverified submission.

The official-link directory contains well-known national service portals. Check each link and its official status during regular maintenance. State portals are intentionally not guessed or populated. The date shown by the site is the date the static guidance bundle was last updated, not a guarantee that every external rule is current.

When releasing changed app-shell resources, update `CACHE_NAME` in `service-worker.js` so browsers install a fresh cache and show the update notice. Review all links and translations as part of the same release.

## Privacy and limitations

- No user accounts, document uploads, identity numbers, OTPs, passwords, phone numbers, or payment details.
- Checklists, theme choice, language choice, and recent searches stay in local browser storage; users can clear recent searches or browser data.
- Speech recognition is browser-dependent and may send audio to the browser provider's service. JANSAATHI does not receive or store audio.
- Analytics tracking is disabled by default; an optional consent preference is stored locally, and the demo dashboard does not contain real visitor statistics. No analytics provider is configured.
- A static site cannot securely provide a private admin login. The admin pages are explicitly demos, not a protected CMS.
- Offline mode caches only public app-shell resources and starter guidance, never personal data. Cached guidance can become outdated.

## Quality checks

Manual release checklist:

- Check navigation, internal page links, and official links on the deployed Pages URL.
- Test search synonyms, empty results, language switching, and fallback labels.
- Test keyboard-only use, a screen reader, and narrow Android viewport sizes.
- Test speech permission disclosure, recognition availability, and text-search fallback.
- Install the PWA, then load the offline page after disconnecting the network.
- Check browser console/network errors and verify the service-worker update prompt.
- Review every content source and verification date before publishing jurisdiction-specific guidance.

## License and contact

This project is independent public guidance. See [About](pages/about.html), [Privacy](pages/privacy.html), and [Disclaimer](pages/disclaimer.html). Contact: add a monitored public contact channel before launch; no contact inbox is configured in this static starter.
