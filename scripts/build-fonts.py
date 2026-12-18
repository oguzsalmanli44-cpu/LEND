# Copies the fonts LEND uses from node_modules/@fontsource into public/fonts,
# so the site loads them from its own domain (no Google Fonts requests).
# Run: python3 scripts/build-fonts.py
import re, shutil, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
out = root / "public" / "fonts"
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
WANT = {
  "fraunces": ["300", "400", "600", "700", "300-italic", "400-italic", "600-italic"],
  "dm-sans":  ["300", "400", "500", "600", "300-italic"],
  "lora":     ["400", "600", "700", "400-italic", "600-italic"],
  "inter":    ["300", "400", "500", "600", "700"],
}
SUBSETS = ("latin", "latin-ext", "cyrillic", "cyrillic-ext")
css = []
for fam, styles in WANT.items():
  pkg = root / "node_modules" / "@fontsource" / fam
  for st in styles:
    for block in re.findall(r"/\* (.*?) \*/\n(@font-face \{.*?\n\})", (pkg / f"{st}.css").read_text(), re.S):
      name, face = block
      if not any(re.search(rf"-{s}-\d", name) for s in SUBSETS) or re.search(r"-(vietnamese|greek|math|symbols)", name):
        continue
      if not re.search(rf"^{fam}-({'|'.join(SUBSETS)})-\d", name):
        continue
      f = re.search(r"url\(\./files/([^)]+\.woff2)\)", face).group(1)
      shutil.copy(pkg / "files" / f, out / f)
      face = re.sub(r"src: [^;]+;", f"src: url(/fonts/{f}) format('woff2');", face)
      css.append(f"/* {name} */\n{face}\n")
(out / "fonts.css").write_text("\n".join(css))
print(len(css), "font faces,", sum(p.stat().st_size for p in out.glob("*.woff2")) // 1024, "KB total")
