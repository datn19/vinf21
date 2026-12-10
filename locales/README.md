# Translations

Vietnamese is the source language. `vi.json` maps semantic keys to their Vietnamese labels. Existing content can still use its Vietnamese text as a lookup key, which keeps the approved English entries in `data/english.json` usable as pages migrate.

French and German have reviewed translations for the shared interface and common automotive terminology. Longer product descriptions, policy text, and other untranslated content use the original Vietnamese. The catalogs contain no machine translation drafts.

## Add a language or string

1. Add the native language name, locale tag, and static resource path to `js/i18n.js` after reviewing the catalog.
2. For a new semantic string, add its Vietnamese wording to `vi.json` and the same key to each translated catalog. The legacy English catalog also accepts semantic keys. Maintain the Vietnamese wording in the HTML or JavaScript as the fallback.
3. Keep product IDs, model names, addresses, numbers, and units in their source form. Review automotive terms against the existing catalogs before adding synonyms.
4. Run `python scripts/validate_translations.py`. The validator checks duplicate keys, shared FR/DE coverage, and preservation of protected tokens in those catalogs. The legacy English catalog stays separate during migration.

i18next and the HTTP backend are served locally on GitHub Pages from `assets/vendor/i18n/`. The pinned versions are i18next 27.2.11 and i18next-http-backend 4.1.2. Both packages include their MIT licenses in the same folder. The app imports the libraries and fetches only the requested catalog when needed. English retains its existing file path.

## Generate offline drafts

Set up Argos Translate and the required language models in a local Python virtual environment. A Vietnamese-to-target path must be available in Argos, either directly or through a supported pivot. Run `python scripts/translate.py fr --list` to count missing strings or `python scripts/translate.py fr --limit 50` to generate drafts. Use `de` for German.

The script caches drafts by source text hash in `locales/drafts/`. Pass `--previous-source /path/to/old-vi.json` to include semantic keys whose Vietnamese wording has changed. Review the wording, unit symbols, proper names, and numerical values before copying a translation into a published catalog. Published entries take precedence and the script leaves them intact.
