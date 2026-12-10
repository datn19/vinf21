"""Validate the locale files and report remaining coverage gaps."""

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOKEN = re.compile(
    r"\{\{[^{}]+\}\}|\{[^{}]+\}|</?\w[^>]*>|https?://[^\s<>]+"
    r"|(?:VinFast|VF(?: MPV)?\s*\d+|NEDC|WLTP|EUR|USD|VND|VNĐ|kWh|kW|Nm|km|mm)\b|đồng(?=\))|[€$₫]"
    r"|\d+(?:[.,]\d+)*"
)


def read_json(path):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"{path}: duplicate key {key!r}")
            result[key] = value
        return result

    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique)


SEMANTIC_KEYS = read_json(ROOT / "locales/vi.json")


def preserve_tokens(source, target):
    def tokens(value):
        return Counter("VND" if token in {"đồng", "VNĐ", "₫"} else token for token in TOKEN.findall(value))

    return tokens(source) == tokens(target)


def main():
    english = read_json(ROOT / "data/english.json")
    catalogs = {code: read_json(ROOT / f"locales/{code}.json") for code in ("fr", "de")}
    invalid = []
    for code, catalog in catalogs.items():
        for key, value in catalog.items():
            if not isinstance(value, str) or not value.strip():
                invalid.append(f"{code}: invalid string {key!r}")
            elif not preserve_tokens(SEMANTIC_KEYS.get(key, key), value):
                invalid.append(f"{code}: modified placeholder, unit, or number in {key!r}")
        missing = sum(key not in catalog and not any(
            source == key and semantic in catalog
            for semantic, source in SEMANTIC_KEYS.items()
        ) for key in english)
        untranslated_review = len(read_json(ROOT / f"locales/drafts/{code}.json")) if (
            ROOT / f"locales/drafts/{code}.json"
        ).exists() else 0
        print(f"{code}: {len(catalog)} approved entries; {missing} of {len(english)} legacy keys use source fallback; {untranslated_review} drafts")
    if catalogs["fr"].keys() != catalogs["de"].keys():
        invalid.append("French and German catalogs differ in key coverage.")
    for item in invalid:
        print(item)
    return int(bool(invalid))


if __name__ == "__main__":
    raise SystemExit(main())
