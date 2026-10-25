"""Builds index.html from the source parts.
usage (from the repo root):  python3 src/build.py
Joins shell.html + theory.part.js + gp.part.js + app.part.js, keeps the <head> of the current index.html
(meta tags, manifest, fonts), and writes index.html. Bump CACHE in sw.js before pushing a release."""
import os, re
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
rd = lambda n: open(os.path.join(here, n), encoding="utf-8").read()
s = rd("shell.html").replace("/*__THEORY__*/", rd("theory.part.js")).replace("/*__GP__*/", rd("gp.part.js")).replace("/*__APP__*/", rd("app.part.js"))
old = open(os.path.join(root, "index.html"), encoding="utf-8").read()
head = old[:old.index("</style>") + len("</style>")]
i = s.index("</style>") + len("</style>")
open(os.path.join(root, "index.html"), "w", encoding="utf-8").write(head + "\n" + s[:i] + "\n</head>\n<body>\n" + s[i:] + "\n</body>\n</html>\n")
print("index.html built")
