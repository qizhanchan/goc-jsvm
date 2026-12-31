#!/bin/bash
# steady.sh bin [tests...]: time of a later iteration and of the first one, for bin (a build of ./cmd/gocd8) and d8, of
# the tests made with mk.py in the current directory (all q-*.js without arguments), slowest ratio first.
b=$1; shift; H=$(cd "$(dirname "$0")" && pwd); D=$H/../../shell/testdata/d8.js
fs="$*"; [ -z "$fs" ] && fs=$(ls q-*.js | sed 's/^q-//; s/\.js$//')
for t in $fs; do f=q-$t.js
 x=$(perl -e 'alarm 30; exec @ARGV' $b $D $f 2>&1 | grep -o "avg [0-9.]* first [0-9.]*" | head -1); y=$(perl -e 'alarm 30; exec @ARGV' d8 $f 2>&1 | grep -o "avg [0-9.]* first [0-9.]*" | head -1); echo "$t $x $y"
done | awk '{ if($3>0 && $7>0) printf "%.2f %-28s avg %8.2f %8.2f  x%.2f   first %7.1f %7.1f x%.2f\n",$3/$7,$1,$3,$7,$3/$7,$5,$9,$5/$9 }' | sort -rn | cut -d' ' -f2-
