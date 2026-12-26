#!/bin/sh
# Lance les trois tests (à faire avant chaque mise en ligne). Usage : sh tests/lancer.sh chemin/vers/page-famille.html
F=${1:-/tmp/fam.html}
node "$(dirname "$0")/fusion.test.js" && node "$(dirname "$0")/appli.test.js" "$F" && node "$(dirname "$0")/nouveautes.test.js" "$F" && echo TOUT OK
