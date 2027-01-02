#!/usr/bin/env python3
"""#2020 Personal portfolio: resolve src/data/portfolio.json (the declared content) against the published data files.

  gen-portfolio.py            write src/data/portfolio-data.json + its data-*.json.js companions, and the portrait when missing
  gen-portfolio.py --check    exit 1 when the committed outputs differ from what the sources give (CI)

A reference is an object with `file` (a JSON file of src/data) and `path` (keys joined by "/", "*" spreads over a list),
or `html` (a page of src/) and `pattern` (one capture group, per line). `len` turns the value into a count; an object that
also names `title` is a collection (a list of rows, mapped field by field). Everything else is copied as declared.

ORBITS (#2538): src/data/cloudme-pers.json, copied by Cloud Me from its Pers rows, names the orbits in order, their labels and their
pages. Every such page must have an entry here and every entry must be such a page. portfolio.json declares only how each orbit looks
(`groups`: numeral, line, hue, radius, tilt). A chapter block's `ids` may be "*": the orbit's pages.

PRIVACY: the private schemas and the mock feed are refused as sources, a `device` entry may carry no link, collection or
feed, and the output is scanned for contact details before it is written.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "src", "data")
CONFIG = os.path.join(DATA, "portfolio.json")
OUT = os.path.join(DATA, "portfolio-data.json")
CLOUDME = os.path.join(DATA, "cloudme-pers.json")
REFUSED = {"profile-health.json", "profile-dd.json", "strava.json"}
CONTACT = [r"[\w.+-]+@[\w-]+\.[\w.]+", r"wa\.me", r"t\.me/", r"viber:", r"mailto:", r"\+?\d[\d ()-]{8,}\d"]
ROW_FIELDS = ("title", "by", "year", "color", "color2", "count")

_cache = {}


def die(msg):
    sys.exit("gen-portfolio: " + msg)


def source(name):
    if name in REFUSED:
        die("%s is private or mock data and may not feed the public portfolio" % name)
    if name not in _cache:
        with open(os.path.join(DATA, name), encoding="utf-8") as f:
            _cache[name] = json.load(f)
    return _cache[name]


def walk(doc, parts):
    if not parts:
        return doc
    head, rest = parts[0], parts[1:]
    if head == "*":
        out = []
        for item in doc:
            got = walk(item, rest)
            out.extend(got if isinstance(got, list) else [got])
        return out
    return walk(doc[int(head)] if isinstance(doc, list) else doc[head], rest)


def lookup(ref):
    if "html" in ref:
        with open(os.path.join(HERE, "src", ref["html"]), encoding="utf-8") as f:
            return re.findall(ref["pattern"], f.read(), re.M)
    return walk(source(ref["file"]), [p for p in ref["path"].split("/") if p])


def is_ref(v):
    return isinstance(v, dict) and ("file" in v or "html" in v)


def collection(ref):
    rows = []
    for item in lookup(ref):
        if isinstance(item, str):
            rows.append({"title": item})
            continue
        row = {}
        for field in ROW_FIELDS:
            if field in ref and ref[field] in item:
                value = item[ref[field]]
                row[field] = len(value) if field == "count" else value
        rows.append(row)
    return rows


def resolve(v, key=""):
    if is_ref(v):
        if key == "collection":
            return collection(v)
        got = lookup(v)
        return len(got) if v.get("len") else got
    if isinstance(v, dict):
        return {k: resolve(x, k) for k, x in v.items()}
    if isinstance(v, list):
        return [resolve(x, key) for x in v]
    return v


def orbit(cfg):
    """`cfg` with its groups, entries and "*" chapter blocks in Cloud Me's order: one source, checked both ways."""
    with open(CLOUDME, encoding="utf-8") as f:
        rows = json.load(f)["groups"]
    styles = {g["id"]: g for g in cfg["groups"]}
    if sorted(styles) != sorted(r["id"] for r in rows):
        die("portfolio.json draws the orbits %s, Cloud Me has the rows %s" % (sorted(styles), [r["id"] for r in rows]))
    by_id = {e["id"]: e for e in cfg["entries"]}
    groups, entries = [], []
    for row in rows:
        groups.append({**styles[row["id"]], "label": row["label"]})
        for page in row["pages"]:
            if page["id"] not in by_id:
                die("Cloud Me's page %s (%s) has no entry in portfolio.json" % (page["id"], row["label"]))
            e = by_id.pop(page["id"])
            entries.append({"id": e["id"], "group": row["id"], "label": page["label"], **{k: v for k, v in e.items() if k != "id"}})
    if by_id:
        die("portfolio.json has entries that are no page of a Cloud Me row: %s" % ", ".join(by_id))
    chapters = sorted(cfg["chapters"], key=lambda c: [r["id"] for r in rows].index(c["id"]))
    for ch in chapters:
        pages = [e["id"] for e in entries if e["group"] == ch["id"] and e.get("visibility") != "here"]
        for b in ch["blocks"]:
            if b.get("ids") == "*":
                b["ids"] = pages
        shown = [i for b in ch["blocks"] for i in b.get("ids", []) + ([b["entry"]] if b["kind"] == "collection" else [])]
        if [p for p in pages if p not in shown]:
            die("chapter %s does not show %s" % (ch["id"], [p for p in pages if p not in shown]))
    return {**cfg, "groups": groups, "entries": entries, "chapters": chapters}


def build():
    with open(CONFIG, encoding="utf-8") as f:
        cfg = orbit(json.load(f))
    out = resolve({k: v for k, v in cfg.items() if not k.startswith("_")})
    out["hero"]["portrait"] = {"src": cfg["hero"]["portrait"]["out"], "alt": cfg["hero"]["portrait"]["alt"]}
    by_id = {}
    for e in out["entries"]:
        if e["id"] in by_id:
            die("entry %s is declared twice" % e["id"])
        by_id[e["id"]] = e
        e["target"] = cfg["app"]["target_prefix"] + e["id"]
        if e["visibility"] == "device":
            for banned in ("href", "collection", "feeds"):
                if banned in e:
                    die("device entry %s may not carry %s" % (e["id"], banned))
        elif e["visibility"] != "here" and not e.get("href"):
            die("public entry %s has no href" % e["id"])
    groups = [g["id"] for g in out["groups"]]
    for e in out["entries"]:
        if e["group"] not in groups:
            die("entry %s names the unknown group %s" % (e["id"], e["group"]))
    for ch in out["chapters"]:
        for b in ch["blocks"]:
            if b["kind"] == "facts":
                rows = {r[b["key"]]: r for r in b.pop("source")}
                b["rows"] = [{"label": rows[k][b["label"]], "value": rows[k][b["value"]]} for k in b["show"] if k in rows]
                for k in ("show", "key", "label", "value"):
                    b.pop(k, None)
            elif b["kind"] == "prompts":
                b["rows"] = [{"q": r[b["q"]], "a": r[b["a"]]} for r in b.pop("source")]
            elif b["kind"] == "chips":
                b["rows"] = b.pop("source")
            for ref in b.get("ids", []) + [b[k] for k in ("entry",) if k in b]:
                if ref not in by_id:
                    die("chapter %s points at the unknown entry %s" % (ch["id"], ref))
    text = json.dumps(out, ensure_ascii=False, indent=1)
    for pattern in CONTACT:
        hit = re.search(pattern, text)
        if hit:
            die("the output carries a contact detail (%s): %r" % (pattern, hit.group(0)))
    return {"_generated": "by gen-portfolio.py from portfolio.json and the published data files. DO NOT EDIT.", **out}


def wrapper(name, body):
    key = name[:-5]
    return ("// GENERATED FROM %s by front-data-json-js-wrapper.sh — DO NOT EDIT BY HAND.\n"
            "// Re-generate with: bash a_Portals/linktree/src/data/build.sh\n"
            "(function () {\n"
            "  var g = (typeof globalThis !== \"undefined\") ? globalThis : (typeof window !== \"undefined\" ? window : this);\n"
            "  g.PORTAL_DATA = g.PORTAL_DATA || {};\n"
            "  g.PORTAL_DATA[\"%s\"] = %s;\n"
            "})();\n") % (name, key, body)


def portrait():
    with open(CONFIG, encoding="utf-8") as f:
        p = json.load(f)["hero"]["portrait"]
    dst = os.path.join(HERE, "src", "media", p["out"])
    if os.path.exists(dst):
        return
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.open(os.path.join(HERE, "src", p["image"])).convert("RGB")
    w, h = im.size
    r = int(min(w, h) * 0.468)
    cx, cy = w // 2, int(h * 0.495)
    im = im.crop((cx - r, cy - r, cx + r, cy + r))
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).ellipse((6, 6, im.size[0] - 6, im.size[1] - 6), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(3))
    im.putalpha(mask)
    im = im.resize((p["size"], p["size"]), Image.LANCZOS)
    im.save(dst, "WEBP", quality=82, method=6)
    print("portrait written:", dst, os.path.getsize(dst), "bytes")


def main():
    data = build()
    body = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    with open(CONFIG, encoding="utf-8") as f:
        raw = f.read()
    files = {
        OUT: body,
        os.path.join(DATA, "data-portfolio-data.json.js"): wrapper("portfolio-data.json", body),
        os.path.join(DATA, "data-portfolio.json.js"): wrapper("portfolio.json", raw),
    }
    if "--check" in sys.argv:
        stale = [os.path.basename(p) for p, want in files.items()
                 if not os.path.exists(p) or open(p, encoding="utf-8").read() != want]
        if stale:
            die("stale, run gen-portfolio.py: " + ", ".join(stale))
        print("gen-portfolio: %d entries, outputs match the sources" % len(data["entries"]))
        return
    for p, want in files.items():
        with open(p, "w", encoding="utf-8") as f:
            f.write(want)
    portrait()
    print("gen-portfolio: %d entries written" % len(data["entries"]))


main()
