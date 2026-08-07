#!/bin/bash
# Every gate that must pass before a build is handed over. No pipes: piping to
# tail swallows the exit status, which is how a file that failed the syntax
# check once reached the outputs folder.
set -e
F=${1:-../syntax_builder.html}
for g in check_syntax check_refs check_order check_i18n check_integrity regress corpus check_wiring check_examples; do
  node "$g.js" "$F" > "/tmp/$g.out"
  tail -1 "/tmp/$g.out"
done
echo "ALL GATES PASSED"
