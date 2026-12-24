"""Builds src/data/trains.json (Word Train) from the links in train_links.py.

Each train is a path of words where every neighbour pair is a real link. For
each hidden word it also picks a few extra tiles, checked so the tiles can't
spell a different word that would fit just as well. The links go in too: the
duel offers them as cards to build a train from.

Run: python3 scripts/build_trains.py [--print]
"""
import json, random, re, sys, unicodedata
from collections import Counter
from pathlib import Path

from train_links import BN, EN

PER_LEVEL = 60
LENGTH = {"easy": 4, "hard": 5}
EXTRA = {"easy": 2, "hard": 3}
C = "[ক-হৎ]়?"
AKSHARA = re.compile(f"{C}(?:্{C})*[া-ৌৗঁংঃ]*|[অ-ঔ][ঁংঃ]*")


def tiles(word, lang):
    if lang == "en":
        return list(word.upper())
    out = AKSHARA.findall(word)
    assert "".join(out) == word, (word, out)
    return out


def parse(text, lang):
    links = {}
    for line in unicodedata.normalize("NFC", text).strip().splitlines():
        a, rest = line.split(":")
        a = a.strip()
        assert a not in links, f"listed twice: {a}"
        links[a] = {}
        for b in rest.split(","):
            b = b.strip()
            joined = b.startswith("+")
            b = b.lstrip("+").strip()
            label = a + ("" if joined else " ") + b
            links[a][b] = label if lang == "bn" else label[0].upper() + label[1:]
    return links


def can_spell(word_tiles, bank):
    return not (Counter(word_tiles) - Counter(bank))


def decoys(word, prev, nxt, links, lang, level, pool, rng):
    t = tiles(word, lang)
    want = EXTRA[level] + (1 if len(t) <= 2 else 0)
    shown = t[0] if level == "easy" else None
    need = t[1:] if shown else t
    rivals = [w for w in links.get(prev, {}) if w != word and len(tiles(w, lang)) == len(t)]
    if shown:
        rivals = [w for w in rivals if tiles(w, lang)[0] == shown]
    for _ in range(300):
        extra = rng.sample([x for x in pool if x not in t], want)
        bank = need + extra + ([shown] if shown else [])
        if not any(can_spell(tiles(w, lang), bank) for w in rivals):
            return extra
    raise SystemExit(f"no safe extra tiles for {word}")


def build(links, lang, level, rng):
    n = LENGTH[level]
    top = 4 if lang == "bn" else 7
    paths = []

    def walk(p):
        if len(p) == n:
            paths.append(tuple(p))
            return
        for b in links.get(p[-1], {}):
            if b not in p:
                walk(p + [b])

    for a in links:
        walk([a])
    ok = [p for p in paths if all((2 if lang == "bn" else 3) <= len(tiles(w, lang)) <= top for w in p[1:-1])]
    # Greedy: always take the path whose words and links have been used least.
    used, seen, out = Counter(), Counter(), []
    rng.shuffle(ok)
    while len(out) < PER_LEVEL and ok:
        best = min(ok, key=lambda p: sum(used[w] ** 2 for w in p) + 3 * sum(seen[x] ** 2 for x in zip(p, p[1:])))
        ok.remove(best)
        out.append(best)
        used.update(best)
        seen.update(zip(best, best[1:]))
    print(lang, level, "paths", len(paths), "kept", len(out), "distinct words", len(used),
          "most used", used.most_common(4), file=sys.stderr)
    pool = sorted({t for w in links for t in tiles(w, lang)})
    if lang == "en":
        pool = list("ABCDEFGHIKLMNOPRSTUWY")
    trains = []
    for p in out:
        trains.append({
            "w": [tiles(w, lang) for w in p],
            "j": [links[a][b] for a, b in zip(p, p[1:])],
            "x": [decoys(p[i], p[i - 1], p[i + 1], links, lang, level, pool, rng) for i in range(1, n - 1)],
        })
    return trains


def main():
    data = {}
    for lang, text in (("bn", BN), ("en", EN)):
        links = parse(text, lang)
        rng = random.Random(2026)
        data[lang] = {"easy": build(links, lang, "easy", rng), "hard": build(links, lang, "hard", rng),
                      # "+b" is written together with the word before it, as in train_links.py.
                      "links": {a: [("" if " " in label else "+") + b for b, label in to.items()] for a, to in links.items()}}
        print(lang, "links", sum(map(len, links.values())), file=sys.stderr)
    out = Path(__file__).parent.parent / "src/data/trains.json"
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    if "--print" in sys.argv:
        for lang in data:
            for lv in ("easy", "hard"):
                print(f"== {lang} {lv}")
                for t in data[lang][lv]:
                    print(" > ".join("".join(w) if lang == "bn" else "".join(w).lower() for w in t["w"]))


main()
