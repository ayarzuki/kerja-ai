#!/usr/bin/env python3
"""Parse Indonesian regulation PDFs into article-level JSON.

Usage: python3 scripts/build-corpus.py
Reads:  corpus/raw/*.pdf  (+ corpus/regulations.json metadata)
Writes: corpus/regulations/<slug>.json  and  corpus/index.json
"""
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "corpus" / "raw"
OUT = ROOT / "corpus" / "regulations"
OUT.mkdir(parents=True, exist_ok=True)

# slug -> metadata. `status` is honest: 'full' = whole text parsed,
# 'partial' = selected chapters only.
META = {
    "pp35-2021": {
        "slug": "pp35-2021",
        "kind": "PP",
        "number": "35",
        "year": 2021,
        "title": "Perjanjian Kerja Waktu Tertentu, Alih Daya, Waktu Kerja dan Waktu Istirahat, dan Pemutusan Hubungan Kerja",
        "short": "PP 35/2021",
        "source": "https://jdih.kemnaker.go.id/asset/data_puu/PP352021.pdf",
        "status": "full",
    },
    "uu13-2003": {
        "slug": "uu13-2003",
        "kind": "UU",
        "number": "13",
        "year": 2003,
        "title": "Ketenagakerjaan",
        "short": "UU 13/2003",
        "source": "https://luk.staff.ugm.ac.id/atur/tk/UU13-2003Ketenagakerjaan.pdf",
        "status": "full",
    },
    "uu2-2004": {
        "slug": "uu2-2004",
        "kind": "UU",
        "number": "2",
        "year": 2004,
        "title": "Penyelesaian Perselisihan Hubungan Industrial",
        "short": "UU 2/2004",
        "source": "https://jdih.kemnaker.go.id/asset/data_puue/UU_NO_2_TH_2004.pdf",
        "status": "full",
    },
}

PASAL_RE = re.compile(r"^\s*Pasal\s*([0-9OIlTSZ](?:\s?[0-9OIlTSZ]){0,2})\s*[\.\s]*$", re.IGNORECASE)
OCR_DIGITS = str.maketrans({"O": "0", "o": "0", "I": "1", "l": "1", "T": "7", "S": "5", "Z": "2"})
BAB_RE = re.compile(r"^\s*BAB\s+([IVXLCDM]+)\b(.*)$", re.IGNORECASE)
AYAT_RE = re.compile(r"^\s*\((\d+[a-z]?)\)\s*(.*)$")


def pdf_text(path: Path) -> str:
    out = subprocess.run(["pdftotext", "-layout", str(path), "-"], capture_output=True, text=True)
    if out.returncode != 0:
        raise RuntimeError(out.stderr[:400])
    return out.stdout


def clean(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("\u00ad", "")
    text = re.sub(r"\((\d)1(?=[;.\)])", r"(\1)", text)  # OCR: ayat (21 -> (2)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


PAGE_NOISE = re.compile(
    r"^\s*(?:-\s*\d+\s*-|PRES[Ii]DEN|REPUBLIK INDONESIA|SK No [0-9A-Z ]+|SALINAN)\s*$"
)


def normalize_scan(text: str) -> str:
    """Fix recurring OCR artifacts in the official scans we ship."""
    out = []
    for line in text.splitlines():
        # "(21", "(41)" -> "(2)", "(4)": the scan renders ayat numbers with a
        # stray '1' before the closing paren.
        line = re.sub(r"^(\s*)\((\d)1(\s+)", r"\1(\2)\3", line)
        line = re.sub(r"^(\s*)\((\d)1\)(\s+)", r"\1(\2)\3", line)
        if PAGE_NOISE.match(line):
            continue
        out.append(line)
    text = "\n".join(out)
    text = text.replace("2O2I", "2021").replace("2O2O", "2020")
    return text


def parse(text: str):
    """Return list of {bab, pasal, ayat:[{no,text}], text}."""
    # The official PDF carries the explanatory notes (PENJELASAN) after the
    # articles; they repeat "Pasal N" headings and must not be merged in.
    cut = text.rfind("PENJELASAN")
    if cut > len(text) * 0.4:
        text = text[:cut]
    lines = text.splitlines()
    bab = None
    bab_title = None
    items = []
    cur = None

    def flush():
        nonlocal cur
        if cur and cur["text"].strip():
            cur["text"] = clean(cur["text"])
            items.append(cur)
        cur = None

    for raw in lines:
        line = raw.rstrip()
        mb = BAB_RE.match(line)
        if mb and len(line.strip()) < 120:
            flush()
            bab = mb.group(1)
            bab_title = clean(mb.group(2)).strip(" .:")
            continue
        mp = PASAL_RE.match(line)
        if mp:
            flush()
            no = re.sub(r"\s+", "", mp.group(1)).translate(OCR_DIGITS).upper()
            cur = {"bab": bab, "bab_title": bab_title, "pasal": no, "ayat": [], "text": ""}
            continue
        if cur is None:
            continue
        ma = AYAT_RE.match(line)
        if ma:
            cur["ayat"].append({"no": ma.group(1), "text": clean(ma.group(2))})
        cur["text"] += line + "\n"
    flush()

    # merge duplicate pasal blocks (page breaks split them)
    merged = []
    by_key = {}
    for it in items:
        key = (it["bab"], it["pasal"])
        if key in by_key:
            prev = by_key[key]
            prev["text"] = clean(prev["text"] + "\n" + it["text"])
            prev["ayat"].extend(it["ayat"])
        else:
            by_key[key] = it
            merged.append(it)
    return merged


def article_word_count(a):
    return len(a["text"].split())


def main():
    index = []
    for f in sorted(RAW.glob("*.pdf")):
        slug = f.stem
        meta = META.get(slug)
        if not meta:
            print(f"skip {f.name}: no metadata")
            continue
        text = normalize_scan(pdf_text(f))
        if len(text) < 5000:
            print(f"skip {f.name}: text layer too small ({len(text)} chars) — likely scanned")
            continue
        arts = parse(text)
        # drop non-article boilerplate that landed inside the first pasal
        arts = [a for a in arts if article_word_count(a) >= 3]
        payload = {**meta, "articles": arts}
        (OUT / f"{slug}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=1))
        index.append(
            {
                **{k: v for k, v in meta.items() if k != "articles"},
                "articles": len(arts),
                "chars": sum(len(a["text"]) for a in arts),
            }
        )
        print(f"{slug}: {len(arts)} pasal, {sum(len(a['text']) for a in arts)/1000:.1f}k chars")

    (ROOT / "corpus" / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    sys.exit(main())
