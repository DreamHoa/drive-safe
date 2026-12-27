# take the others' newest scripts, keep my ph.js
cd /tmp/claude-0/s/030704002320/scratchpad/ph/tree; for f in /home/user/drive-safe/site/js/*.js; do b=$(basename $f); [ $b = ph.js ] || cp $f site/js/$b; done
