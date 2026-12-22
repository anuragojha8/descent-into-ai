#!/usr/bin/env python3
"""Build: src/ -> content-hashed files at the project root.

Authored sources live in src/ and import each other with ordinary relative paths,
so `node --test tests/core.test.js` runs them directly with no config, no bundler
and no node_modules.

On the way out every file is renamed to <name>.<sha256[:10]>.<ext> and the import
specifiers inside it are rewritten to point at the hashed names of its dependencies.
That is done in topological order, because hashing a file changes the bytes of
everything that imports it.

I had planned to use an import map instead, which avoids that cascade. Relative
imports won + rewriting won because the cascade is only painful when a human has to
chase it, and here the build does it in one pass — while relative imports cost no
new browser feature and let node resolve the same files unmodified.

Usage:  python3 build.py
"""

import hashlib
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
ENTRY = "app.js"
# relative specifiers only: './x.js', '../core/y.js'
IMPORT_RE = re.compile(r"""(from\s*|import\s*)(['"])(\.{1,2}/[^'"]+?\.js)\2""")


def sha10(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:10]


def js_sources():
    return sorted(p for p in SRC.rglob("*.js"))


def deps_of(path: pathlib.Path, text: str):
    """Resolve each relative import to the source file it names."""
    out = []
    for _, _, spec in IMPORT_RE.findall(text):
        target = (path.parent / spec).resolve()
        if not target.exists():
            sys.exit(f"error: {path.relative_to(ROOT)} imports {spec}, which does not exist")
        out.append(target)
    return out


def main():
    if not SRC.is_dir():
        sys.exit("error: no src/ directory")

    sources = {p: p.read_text(encoding="utf-8") for p in js_sources()}
    graph = {p: deps_of(p, t) for p, t in sources.items()}

    # topological order: a file is emitted only once every file it imports has a hash
    emitted: dict[pathlib.Path, str] = {}   # source path -> served path
    order: list[pathlib.Path] = []
    pending = list(sources)
    while pending:
        progressed = False
        for p in list(pending):
            if all(d in emitted or d in order for d in graph[p]):
                order.append(p)
                pending.remove(p)
                progressed = True
        if not progressed:
            sys.exit("error: circular imports in src/ — core must not import upward:\n  "
                     + "\n  ".join(str(p.relative_to(ROOT)) for p in pending))

    # clear the previous build's hashed output
    for old in list(ROOT.glob("app.*.js")) + list(ROOT.glob("style.*.css")):
        old.unlink()
    for name in ("core", "render"):
        if (ROOT / name).is_dir():
            shutil.rmtree(ROOT / name)

    served: list[str] = []
    for p in order:
        text = sources[p]

        def swap(m):
            target = (p.parent / m.group(3)).resolve()
            rel_from = (ROOT / emitted[target]).parent
            here = (ROOT / served_dir_for(p)).resolve()
            import os
            rel = os.path.relpath(ROOT / emitted[target], here)
            if not rel.startswith("."):
                rel = "./" + rel
            return f"{m.group(1)}{m.group(2)}{rel}{m.group(2)}"

        text = IMPORT_RE.sub(swap, text)
        digest = sha10(text.encode("utf-8"))
        rel = p.relative_to(SRC)
        out_name = f"{rel.stem}.{digest}.js"
        out_rel = str(rel.parent / out_name) if str(rel.parent) != "." else out_name
        out_path = ROOT / out_rel
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(text, encoding="utf-8")
        emitted[p] = out_rel
        served.append(out_rel)

    # css has no imports to rewrite
    css_src = (SRC / "style.css").read_text(encoding="utf-8")
    css_name = f"style.{sha10(css_src.encode('utf-8'))}.css"
    (ROOT / css_name).write_text(css_src, encoding="utf-8")
    served.append(css_name)

    entry = emitted[SRC / ENTRY]

    # index.html: point at the hashed entry module and stylesheet
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<script[^>]*src="[^"]*app\.[0-9a-f]+\.js"[^>]*></script>',
                  f'<script type="module" src="{entry}"></script>', html)
    html = re.sub(r'style\.[0-9a-f]+\.css', css_name, html)
    (ROOT / "index.html").write_text(html, encoding="utf-8")

    # service worker: every served file must be precached, modules included
    assets = ["./index.html"] + [f"./{s}" for s in served] + \
             ["./data.json", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"]
    blob = b"".join((ROOT / s).read_bytes() for s in served) + \
        (ROOT / "index.html").read_bytes() + (ROOT / "data.json").read_bytes()
    cache = hashlib.sha256(blob).hexdigest()[:12]
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    sw = re.sub(r"const ASSETS=\[[^\]]*\];",
                "const ASSETS=[" + ", ".join(f'"{a}"' for a in assets) + "];", sw, count=1)
    sw = re.sub(r"descent-[0-9a-f]+", f"descent-{cache}", sw)
    (ROOT / "sw.js").write_text(sw, encoding="utf-8")

    # integrity: every served name must match its bytes and be referenced somewhere
    refs = (ROOT / "index.html").read_text(encoding="utf-8") + sw + \
        "".join((ROOT / s).read_text(encoding="utf-8") for s in served)
    for s in served:
        got = sha10((ROOT / s).read_bytes())
        want = pathlib.Path(s).name.split(".")[-2]
        assert got == want, f"hash mismatch for {s}"
        assert pathlib.Path(s).name in refs, f"{s} is served but nothing references it"

    print(f"built {len(served)} files · entry {entry} · css {css_name} · cache descent-{cache}")
    for s in served:
        print(f"  {s}")


def served_dir_for(p: pathlib.Path) -> str:
    rel = p.relative_to(SRC)
    return str(rel.parent) if str(rel.parent) != "." else "."


if __name__ == "__main__":
    main()
