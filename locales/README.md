# Translations

Vietnamese is the source language. `vi.json` maps semantic keys to their Vietnamese labels. Existing content can still use its Vietnamese text as a lookup key, which keeps the approved English entries in `data/english.json` usable as pages migrate.

The shared interface, vehicle detail pages, customer tools, and policy pages draw from the English, French, and German catalogs. The pre-existing entries were preserved. The audit added both curated copy and translations generated with offline Argos models. `coverage-provenance.json` identifies those entries for editorial review. The website does not load that file or contact a translation service.

## Add a language or string

1. Add the native language name, locale tag, and static resource path to `js/i18n.js` after reviewing the catalog.
2. For a new semantic string, add its Vietnamese wording to `vi.json` and the same key to each translated catalog. The legacy English catalog also accepts semantic keys. Maintain the Vietnamese wording in the HTML or JavaScript as the fallback.
3. Keep product IDs, model names, addresses, numbers, and units in their source form. Review automotive terms against the existing catalogs before adding synonyms.
4. Run `python scripts/validate_translations.py` to validate catalog keys, text values, numerical quantities, and placeholders in tracked additions. Run the browser audit below to catch untranslated UI strings.

i18next and the HTTP backend are served locally on GitHub Pages from `assets/vendor/i18n/`. The pinned versions are i18next 27.2.11 and i18next-http-backend 4.1.2. Both packages include their MIT licenses in the same folder. The app imports the libraries and fetches only the requested catalog when needed. English retains its existing file path.

## Generate offline drafts

Set up Argos Translate and the required language models in a local Python virtual environment. A Vietnamese-to-target path must be available in Argos, either directly or through a supported pivot. Run `python scripts/translate.py fr --list` to count missing strings or `python scripts/translate.py fr --limit 50` to generate drafts. Use `de` for German.

The script caches drafts by source text hash in `locales/drafts/`. Pass `--previous-source /path/to/old-vi.json` to include semantic keys whose Vietnamese wording has changed. Review the wording, unit symbols, proper names, and numerical values before copying a translation into a published catalog. Published entries take precedence and the script leaves them intact.

## Coverage audit

`npm run i18n:audit -- --strict` scans the site's homepage, 404, all page files, and vehicle query routes under `/vinf/`. It requires a local Playwright installation with Chromium. Use `PLAYWRIGHT_PATH` if Playwright is installed outside the workspace. Pass `--source-only` to inventory HTML, JavaScript, and JSON without Chromium. Set `I18N_REPORT` to choose the JSON output path, or `I18N_PAGES` and `I18N_LANGUAGES` to filter the browser pass. Route and language lists are comma-separated.

The JSON includes candidate strings with their source files, source candidates without an exact catalog key, per-route coverage, untranslated text or Vietnamese fragments, and browser errors. An exact-key gap can be a dynamic template, a compound label, an invariant name, or a fragment from a JavaScript template. Browser coverage counts distinct source strings and translatable attributes seen on each route in the sampled states. It checks the default render and interactions including feature tabs, variants, paint swatches, zoom, search, account forms, comparisons, and locator pagination. The browser pass substitutes image responses to exercise image-dependent render paths quickly and tests the surrounding site interface.

Vietnamese is the source baseline. Brand names, official paint and trim names, model codes, addresses, proper nouns, coordinates, license IDs, and raw source schedule codes are kept as data. Browser-native validation messages, text inside third-party embeds, text embedded in media, and the JavaScript-disabled fallback are outside the site's translation catalogs. Automated coverage measures missing copy in the states it visits. It does not certify fluency or terminology across every translation.
