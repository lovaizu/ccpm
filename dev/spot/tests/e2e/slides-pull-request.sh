#!/bin/sh
set -e
sh "$(dirname "$0")/pull-request.sh" "$1"
cd "$1"
git apply <<'PATCH'
--- a/docs/slides.html
+++ b/docs/slides.html
@@ -7,6 +7,7 @@
       body { margin: 0; font-family: system-ui, sans-serif; background: #10141c; color: #e8ecf4; }
       section { display: none; min-height: 100vh; box-sizing: border-box; padding: 14vh 10vw; }
       section.shown { display: block; }
+      a { color: #9cc4ff; }
       h1 { font-size: 4em; margin: 0 0 0.3em; }
       h2 { font-size: 2.4em; margin: 0 0 0.8em; }
       li, p { font-size: 1.5em; line-height: 1.6; }
@@ -16,7 +17,7 @@
   <body>
     <section id="1">
       <h1>tidy</h1>
-      <p>Clean ends for your text files.</p>
+      <p>Clean ends for every text file that you keep.</p>
     </section>
     <section id="2">
       <h2>What it trims</h2>
@@ -28,7 +29,7 @@
     </section>
     <section id="3">
       <h2>Try it</h2>
-      <pre>pip install tidy
+      <pre>pipx install tidy
 tidy notes.txt</pre>
     </section>
     <script>
PATCH
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q -am "Say on the slides to install tidy with pipx"
git push -q origin install-with-pipx
