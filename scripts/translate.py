"""Stage offline Argos translations for review without modifying live catalogs."""

import argparse
import hashlib
import json
import re
from pathlib import Path

from validate_translations import ROOT, SEMANTIC_KEYS, TOKEN, preserve_tokens, read_json


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("language", choices=("fr", "de"))
    parser.add_argument("--limit", type=int, default=50)
    parser.add_argument("--list", action="store_true", help="Count missing strings without Argos.")
    parser.add_argument("--previous-source", type=Path, help="Previous vi.json to detect edited semantic keys.")
    args = parser.parse_args()
    live = read_json(ROOT / f"locales/{args.language}.json")
    path = ROOT / f"locales/drafts/{args.language}.json"
    drafts = read_json(path) if path.exists() else {}
    semantic = {source: key for key, source in SEMANTIC_KEYS.items()}
    sources = {semantic.get(source, source): source for source in read_json(ROOT / "data/english.json")}
    sources.update(SEMANTIC_KEYS)
    previous = read_json(args.previous_source) if args.previous_source else {}
    candidates = []
    for key, source in sources.items():
        digest = hashlib.sha256(source.encode()).hexdigest()
        changed = key in previous and previous[key] != source
        if (key not in live or changed) and drafts.get(key, {}).get("sourceHash") != digest:
            candidates.append((key, source, digest))
    print(f"{len(candidates)} strings without an approved or cached draft translation.")
    if args.list or not candidates:
        return 0

    try:
        from argostranslate.translate import get_installed_languages
    except ImportError:
        print("Install Argos Translate in a local Python virtual environment first.")
        return 1
    languages = {language.code: language for language in get_installed_languages()}
    source_language = languages.get("vi")
    target = languages.get(args.language)
    if not source_language or not target:
        print(f"Offline vi → {args.language} is unavailable. Install the language models or add reviewed translations manually.")
        return 1
    try:
        translation = source_language.get_translation(target)
    except (AttributeError, ValueError):
        translation = None
    if not translation:
        print(f"No installed offline translation path for vi → {args.language}.")
        return 1

    failures = 0
    protected = re.compile(f"({TOKEN.pattern})")
    for key, source, digest in candidates[:max(0, args.limit)]:
        try:
            parts = protected.split(source)
            for index in range(0, len(parts), 2):
                if parts[index].strip():
                    parts[index] = translation.translate(parts[index])
            draft = "".join(parts)
            if draft == source or not preserve_tokens(source, draft):
                raise ValueError("unchanged output or modified protected content")
        except Exception as error:
            failures += 1
            print(f"{key}: {error}")
            continue
        drafts[key] = {"sourceHash": digest, "source": source, "translation": draft, "status": "needs-review"}
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(drafts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{failures} failed translations. Drafts are excluded from the published catalogs.")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
