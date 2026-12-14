#!/usr/bin/env python3
"""
Build a zero-dependency, single-file standalone HTML presentation by inlining:
  - CSS (web/styles.css)
  - JS (web/topology3d.js, web/app.js)
  - All local image assets (web/assets/*) as base64 data URIs
  - Subsetting and embedding Display Serif, Body Sans (Regular/Medium/Bold),
    and Math Serif (Regular/Italic/Bold/BoldItalic) fonts as base64 WOFF data URIs.

Usage:
  python web/build_standalone.py
Output:
  化学拓扑学课堂演示-单文件版.html
"""

import base64
import html
import io
import mimetypes
import os
import re
from pathlib import Path

from fontTools.subset import Subsetter, Options, load_font, save_font


ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
OUT_HTML = ROOT / "化学拓扑学课堂演示-单文件版.html"


def collect_used_chars(*paths: Path) -> str:
    chunks = []
    for p in paths:
        raw = p.read_text(encoding="utf-8")
        chunks.append(raw)
        chunks.append(html.unescape(raw))

    # Safety character pool: ASCII, Latin-1 accents, Greek, super/subscripts, math/chem symbols, CJK punctuation
    safety = (
        "".join(chr(c) for c in range(0x20, 0x7F))
        + "éèêâäöüçÉÈÊÂÄÖÜÇÅ°±×÷·•…–—−′″"
        + "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω"
        + "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎"
        + "→←↔⇌≈≠≤≥∞∼↑↓ⅠⅡⅢⅣⅤ"
        + "，。、；：！？“”‘’（）【】《》—…·｜"
    )
    chunks.append(safety)
    chars = sorted(set("".join(chunks)))
    return "".join(chars)


def subset_font_to_woff_b64(font_path: str, text: str, font_number: int = -1) -> tuple[str, int]:
    opts = Options()
    opts.flavor = "woff"
    opts.layout_features = ["*"]
    opts.glyph_names = False
    opts.symbol_cmap = True
    opts.legacy_cmap = False
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.recalc_timestamp = False
    opts.drop_tables += ["DSIG"]
    if font_number >= 0:
        opts.font_number = font_number

    font = load_font(font_path, opts, dontLoadGlyphNames=True)
    subsetter = Subsetter(options=opts)
    subsetter.populate(text=text)
    subsetter.subset(font)

    buf = io.BytesIO()
    save_font(font, buf, opts)
    data = buf.getvalue()
    font.close()
    return base64.b64encode(data).decode("ascii"), len(data)


def find_font_file(*candidates: str) -> str:
    for c in candidates:
        expanded = os.path.expandvars(c)
        if os.path.isfile(expanded):
            return expanded
    raise FileNotFoundError(f"None of the candidate font files exist: {candidates}")


def build_font_faces(used_chars: str) -> str:
    serif_vf = find_font_file(
        r"C:\Windows\Fonts\NotoSerifSC-VF.ttf",
        r"%LOCALAPPDATA%\Microsoft\Windows\Fonts\NotoSerifSC-VF.ttf",
    )
    sans_ttc = find_font_file(
        r"%LOCALAPPDATA%\Microsoft\Windows\Fonts\NotoSansCJK.ttc",
        r"C:\Windows\Fonts\NotoSansCJK.ttc",
    )
    cambria_ttc = find_font_file(r"C:\Windows\Fonts\cambria.ttc")
    cambria_b = find_font_file(r"C:\Windows\Fonts\cambriab.ttf")
    cambria_i = find_font_file(r"C:\Windows\Fonts\cambriai.ttf")
    cambria_z = find_font_file(r"C:\Windows\Fonts\cambriaz.ttf")

    # ASCII + math/Greek subset for Cambria (keeps math fonts tiny)
    math_chars = "".join(ch for ch in used_chars if ord(ch) < 0x3000)

    specs = [
        # (css_family, weight, style, path, ttc_index, charset)
        ("EmbeddedDisplaySerif", "200 900", "normal", serif_vf, -1, used_chars),
        ("EmbeddedBodySans", "400", "normal", sans_ttc, 27, used_chars),
        ("EmbeddedBodySans", "500", "normal", sans_ttc, 17, used_chars),
        ("EmbeddedBodySans", "600 700", "normal", sans_ttc, 37, used_chars),
        ("EmbeddedMathSerif", "400", "normal", cambria_ttc, 0, math_chars),
        ("EmbeddedMathSerif", "700", "normal", cambria_b, -1, math_chars),
        ("EmbeddedMathSerif", "400", "italic", cambria_i, -1, math_chars),
        ("EmbeddedMathSerif", "700", "italic", cambria_z, -1, math_chars),
    ]

    blocks = []
    total_bytes = 0
    for family, weight, style, path, idx, charset in specs:
        b64, raw_len = subset_font_to_woff_b64(path, charset, idx)
        total_bytes += raw_len
        print(f"  Font {family:22s} w={weight:7s} {style:6s} -> {raw_len/1024:7.1f} KB (woff)")
        blocks.append(
            f"@font-face {{\n"
            f"  font-family: '{family}';\n"
            f"  font-weight: {weight};\n"
            f"  font-style: {style};\n"
            f"  font-display: block;\n"
            f"  src: url('data:font/woff;base64,{b64}') format('woff');\n"
            f"}}"
        )
    print(f"  Total raw embedded font bytes: {total_bytes/1024:.1f} KB")
    return "\n".join(blocks)


def inline_assets(html_text: str) -> str:
    def repl(match: re.Match) -> str:
        rel_path = match.group(1)
        asset_file = WEB_DIR / rel_path
        if not asset_file.is_file():
            raise FileNotFoundError(f"Asset not found: {asset_file}")
        raw = asset_file.read_bytes()
        mime, _ = mimetypes.guess_type(str(asset_file))
        if asset_file.suffix.lower() == ".svg":
            mime = "image/svg+xml"
        elif not mime:
            mime = "application/octet-stream"
        b64 = base64.b64encode(raw).decode("ascii")
        print(f"  Asset {rel_path:36s} -> {len(raw)/1024:7.1f} KB ({mime})")
        return f'src="data:{mime};base64,{b64}"'

    return re.sub(r'src="(assets/[^"]+)"', repl, html_text)


def main() -> None:
    index_path = WEB_DIR / "index.html"
    css_path = WEB_DIR / "styles.css"
    topo_path = WEB_DIR / "topology3d.js"
    app_path = WEB_DIR / "app.js"

    used_chars = collect_used_chars(index_path, css_path, topo_path, app_path)
    print(f"Collected {len(used_chars)} unique characters across presentation files.")

    font_css = build_font_faces(used_chars)

    css_text = css_path.read_text(encoding="utf-8")
    css_text = css_text.replace(
        '--font-display: "Noto Serif SC"',
        '--font-display: "EmbeddedDisplaySerif", "Noto Serif SC"',
    )
    css_text = css_text.replace(
        '--font-sans: "Noto Sans SC"',
        '--font-sans: "EmbeddedBodySans", "Noto Sans SC"',
    )
    css_text = css_text.replace(
        '--font-math: "STIX Two Text"',
        '--font-math: "EmbeddedMathSerif", "STIX Two Text"',
    )

    topo_js = topo_path.read_text(encoding="utf-8")
    topo_js = topo_js.replace(
        '"Noto Sans SC", "Microsoft YaHei", sans-serif',
        '"EmbeddedBodySans", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    )
    topo_js = topo_js.replace(
        '"Noto Sans SC", "Microsoft YaHei", serif',
        '"EmbeddedDisplaySerif", "Noto Sans SC", "Microsoft YaHei", serif',
    )

    app_js = app_path.read_text(encoding="utf-8")
    # Ensure active 3D canvas re-renders once embedded base64 fonts finish decoding
    font_ready_hook = (
        "\n  if (document.fonts && document.fonts.ready) {\n"
        "    document.fonts.ready.then(() => {\n"
        "      const v = viewers[currentIndex + 1];\n"
        "      if (v) { v.resize(); v.render(); }\n"
        "    });\n"
        "  }\n"
    )
    app_js = app_js.replace("  goToSlide(currentIndex, false);", "  goToSlide(currentIndex, false);" + font_ready_hook)

    html_text = index_path.read_text(encoding="utf-8")
    html_text = inline_assets(html_text)

    css_tag = '<link rel="stylesheet" href="styles.css" />'
    assert css_tag in html_text, "Could not locate styles.css link tag"
    html_text = html_text.replace(css_tag, f"<style>\n{font_css}\n\n{css_text}\n</style>", 1)

    topo_tag = '<script src="topology3d.js"></script>'
    app_tag = '<script src="app.js"></script>'
    assert topo_tag in html_text and app_tag in html_text, "Could not locate script tags"
    html_text = html_text.replace(topo_tag, f"<script>\n{topo_js}\n</script>", 1)
    html_text = html_text.replace(app_tag, f"<script>\n{app_js}\n</script>", 1)

    # Sanity check: verify no leftover relative asset/css/js links
    leftovers = re.findall(r'(?:src|href)="(?!data:|#)[^"]+"', html_text)
    if leftovers:
        raise RuntimeError(f"Found external/relative references left in standalone HTML: {leftovers}")

    OUT_HTML.write_text(html_text, encoding="utf-8")
    size_mb = OUT_HTML.stat().st_size / (1024 * 1024)
    print(f"\nWrote standalone presentation: {OUT_HTML} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
