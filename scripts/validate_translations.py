"""Validate the locale files and report remaining coverage gaps."""

import json
import re
from collections import Counter
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOKEN = re.compile(
    r"\{\{[^{}]+\}\}|\{[^{}]+\}|</?\w[^>]*>|https?://[^\s<>]+"
    r"|(?:VinFast|VF(?: MPV)?\s*\d+|NEDC|WLTP|EUR|USD|VND|VNĐ|kWh|kW|Nm|km|mm)\b|đồng(?=\))|[€$₫]"
    r"|\d+(?:[.,]\d+)*"
)
NUMBER = re.compile(r"\d{1,3}(?:[.,\u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?")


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


def numeric_values(value, language):
    if language == "vi":
        # Weekday names translate as words. The number in "Thứ 2" is not a time.
        value = re.sub(r"\bThứ [2-7](?=–Chủ nhật\b)", "Thứ", value)
    items = []
    decimal_mark = "." if language == "en" else ","
    grouping_mark = "," if language == "en" else "." if language in {"vi", "de"} else ""
    for token in NUMBER.findall(value):
        token = token.replace("\u00a0", "").replace("\u202f", "").replace(" ", "")
        if not grouping_mark and "." in token:
            grouping_mark = "."
        if grouping_mark and re.fullmatch(
            rf"\d{{1,3}}(?:{re.escape(grouping_mark)}\d{{3}})+(?:{re.escape(decimal_mark)}\d+)?",
            token,
        ):
            token = token.replace(grouping_mark, "")
        try:
            items.append(Decimal(token.replace(decimal_mark, ".")))
        except ArithmeticError:
            items.append(token)
    return Counter(items)


def main():
    english = read_json(ROOT / "data/english.json")
    catalogs = {"en": english}
    catalogs.update({code: read_json(ROOT / f"locales/{code}.json") for code in ("fr", "de")})
    provenance_path = ROOT / "locales/coverage-provenance.json"
    provenance = read_json(provenance_path) if provenance_path.exists() else {}
    invalid = []
    for code, catalog in catalogs.items():
        tracked = provenance.get(code, {})
        audited_keys = set(tracked.get("machineAssistedEntries", []) + tracked.get("curatedAdditions", []))
        for key in audited_keys - catalog.keys():
            invalid.append(f"{code}: provenance key absent from catalog {key!r}")
        for key, value in catalog.items():
            if not isinstance(value, str) or not value.strip():
                invalid.append(f"{code}: invalid string {key!r}")
            elif key in audited_keys:
                source = SEMANTIC_KEYS.get(key, key)
                if numeric_values(source, "vi") != numeric_values(value, code):
                    invalid.append(f"{code}: numeric values not preserved in {key!r}")
                if Counter(re.findall(r"\{\{[^{}]+\}\}|\{[^{}]+\}", source)) != Counter(
                    re.findall(r"\{\{[^{}]+\}\}|\{[^{}]+\}", value)
                ):
                    invalid.append(f"{code}: placeholder not preserved in {key!r}")
        missing = sum(key not in catalog and not any(
            source == key and semantic in catalog
            for semantic, source in SEMANTIC_KEYS.items()
        ) for key in english)
        untranslated_review = len(read_json(ROOT / f"locales/drafts/{code}.json")) if (
            ROOT / f"locales/drafts/{code}.json"
        ).exists() else 0
        print(
            f"{code}: {len(catalog)} catalog entries; {missing} of {len(english)} English reference keys "
            f"have no direct entry; {len(audited_keys)} additions checked; {untranslated_review} drafts"
        )
    for item in invalid:
        print(item)
    return int(bool(invalid))


if __name__ == "__main__":
    raise SystemExit(main())
