"""Writes the English lists from scripts/english_lists.py into the app's data files.

words.json and charades.json keep each topic's Bangla and English words as two
separate lists; clues.json gets an "en:<topic>" entry per topic for English games.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from english_lists import CHARADES, GENERIC, WORDS  # noqa: E402

DATA = ROOT / "src" / "data"


def bn_list(words):
    """Bangla words, whether the file still holds {bn, en} pairs or already split lists."""
    return words["bn"] if isinstance(words, dict) else [w["bn"] for w in words]


def save(name, obj, compact=False):
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, ensure_ascii=False, indent=2) + "\n"
    (DATA / name).write_text(text, encoding="utf-8")


words = json.loads((DATA / "words.json").read_text(encoding="utf-8"))
for cat in words["categories"]:
    cat["words"] = {"bn": bn_list(cat["words"]), "en": list(WORDS[cat["id"]])}
save("words.json", words)

charades = json.loads((DATA / "charades.json").read_text(encoding="utf-8"))
for cat in charades["categories"]:
    cat["words"] = {"bn": bn_list(cat["words"]), "en": CHARADES[cat["id"]]}
save("charades.json", charades)

clues = json.loads((DATA / "clues.json").read_text(encoding="utf-8"))
clues = {k: v for k, v in clues.items() if not k.startswith("en:")}
for cid, ws in WORDS.items():
    clues[f"en:{cid}"] = {
        "generic": [[c, c] for c in GENERIC[cid]],
        "words": {w: [[c, c] for c in cl] for w, cl in ws.items()},
    }
save("clues.json", clues, compact=True)
print("ok", {c["id"]: (len(c["words"]["bn"]), len(c["words"]["en"])) for c in words["categories"]})
