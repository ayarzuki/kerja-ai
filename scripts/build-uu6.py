#!/usr/bin/env python3
"""Parse the labour cluster of UU 6/2023 (Pasal 81, items 1–71).

The Kemnaker excerpt is an amending law: each numbered item says which article
of UU 13/2003 it replaces and then quotes the new text. Parsing by "Pasal N" is
wrong here (the nested headings belong to UU 13, not UU 6), so items become the
unit of retrieval and the citation names both laws.

Output: corpus/regulations/uu6-2023.json
"""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "corpus" / "raw" / "uu6-2023.pdf"
OUT = ROOT / "corpus" / "regulations" / "uu6-2023.json"

ITEM_RE = re.compile(r"^\s{0,24}(\d{1,2})\.\s+(.*)$")
HEADING_RE = re.compile(r"^\s*Pasal\s+81\s*$")
END_RE = re.compile(r"^\s*(Bagian\s+Ketiga|Pasal\s+82)\s*$")
TARGET_RE = re.compile(r"(?:Ketentuan\s+)?Pasa[l1I]\s*(\d{1,3}[A-Z]?)\b")
BETWEEN_RE = re.compile(r"Di antara Pasal (\d{1,3}[A-Z]?) dan Pasal (\d{1,3}[A-Z]?)")
OCR_DIGITS = str.maketrans({"O": "0", "o": "0", "I": "1", "l": "1", "L": "1", "T": "7", "t": "7", "S": "5", "s": "5", "B": "8", "b": "8", "Z": "2", "z": "2"})
DIGIT_CLASS = {
    "0": "[0Oo]", "1": "[1IlL]", "2": "[2Zz]", "3": "3", "4": "4",
    "5": "[5Ss]", "6": "6", "7": "[7Tt]", "8": "[8Bb]", "9": "9",
}


def num_pattern(n: int) -> str:
    return "".join(DIGIT_CLASS.get(c, c) for c in str(n))
NOISE = re.compile(r"^\s*(?:-\s*\d+\s*-|PRES[Ii]DEN|REPUBLIK INDONESIA|REPUELIK INDONESIA|SK No[ 0-9A-Za-z]+)\s*$")


def text() -> str:
    out = subprocess.run(["pdftotext", "-layout", str(PDF), "-"], capture_output=True, text=True)
    if out.returncode != 0:
        raise SystemExit(out.stderr[:400])
    return out.stdout


def normalize(t: str) -> str:
    t = t.replace("\u00ad", "")
    t = re.sub(r"^(\s*)\((\d)1(\s+)", r"\1(\2)\3", t, flags=re.M)
    t = re.sub(r"\((\d)1(?=[;.\)])", r"(\1)", t)
    t = t.replace("2O2I", "2021").replace("2O2O", "2020").replace("2O23", "2023")
    t = re.sub(r"([a-z])- ([a-z])", r"\1\2", t)  # hyphenated line breaks
    t = re.sub(r"[ \t]{2,}", " ", t)
    return t


def main():
    raw = text()
    lines = raw.splitlines()
    start = next((i for i, l in enumerate(lines) if HEADING_RE.match(l)), None)
    if start is None:
        raise SystemExit("Pasal 81 heading not found")
    end = next((i for i, l in enumerate(lines[start + 1:], start + 1) if END_RE.match(l)), len(lines))
    section = normalize("\n".join(lines[start + 1:end]))

    # Find item headings by number, not by strict sequence: the scan sometimes
    # drops a dot or renders '1' as 'L'. Keep the FIRST occurrence of each
    # number so numbered lists inside an article cannot become items.
    lines2 = section.splitlines()
    cands: dict[int, int] = {}
    for idx, line in enumerate(lines2):
        if NOISE.match(line):
            continue
        m = re.match(
            r"^\s{0,24}(" + "[0-9OIlLTSsBbZz]{1,2}" + r")(?:\.|\s)\s*"
            r"((?:Ketentuan|Pasa[l1I]|Di antara|Judul|Ayat|Penjelasan|Dalam|Pada|Yang)\b.*)$",
            line,
        )
        if not m:
            continue
        tok = m.group(1).translate(OCR_DIGITS)
        if not tok.isdigit():
            continue
        n = int(tok)
        if 1 <= n <= 71 and n not in cands:
            cands[n] = idx
    ordered = sorted(cands.items(), key=lambda kv: kv[1])
    items = []
    for pos, (n, idx) in enumerate(ordered):
        end_idx = ordered[pos + 1][1] if pos + 1 < len(ordered) else len(lines2)
        body_lines = [re.sub(r"^\s{0,24}" + re.escape(lines2[idx].split()[0]) + r"[\.,]?\s*", "", lines2[idx])]
        body_lines += lines2[idx + 1:end_idx]
        items.append({"no": str(n), "lines": body_lines})

    arts = []
    for it in items:
        body = re.sub(r"\n{3,}", "\n\n", "\n".join(it["lines"])).strip()
        body = re.sub(r"\bPasa[l1I]\b", "Pasal", body)
        body = re.sub(r"(\d)(dihapus)", r"\1 dihapus", body)
        if len(body) < 8:
            continue
        first = body.split("\n", 1)[0]
        between = BETWEEN_RE.search(first)
        target_re = TARGET_RE.search(first)
        if between:
            target = f"{between.group(1).translate(OCR_DIGITS)}–{between.group(2).translate(OCR_DIGITS)}"
        elif target_re:
            target = target_re.group(1).translate(OCR_DIGITS)
        else:
            target = ""
        label = f"Pasal 81 angka {it['no']}"
        prefix = f"UU 6/2023 {label}"
        if target:
            prefix += f" (mengubah UU 13/2003 Pasal {target})"
        arts.append(
            {
                "bab": "IX",
                "bab_title": "Ketenagakerjaan",
                "pasal": f"81 angka {it['no']}",
                "target": target,
                "ayat": [],
                "text": f"{prefix}\n{body}",
            }
        )

    payload = {
        "slug": "uu6-2023",
        "kind": "UU",
        "number": "6",
        "year": 2023,
        "title": "Penetapan Perppu 2/2022 tentang Cipta Kerja menjadi Undang-Undang — klaster ketenagakerjaan (Pasal 81)",
        "short": "UU 6/2023",
        "source": "https://jdih.kemnaker.go.id/asset/data_puu/2023UU06_Naker.pdf",
        "status": "partial",
        "note": "Hanya Pasal 81 (perubahan UU 13/2003). Pasal lain dari UU 6/2023 tidak termasuk.",
        "articles": arts,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=1))
    print(f"uu6-2023: {len(arts)} item Pasal 81, targets={sum(1 for a in arts if a['target'])}")


if __name__ == "__main__":
    main()
