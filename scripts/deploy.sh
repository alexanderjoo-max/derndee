#!/bin/bash
# Publishes the site: checks, builds, then adds one commit to the gh-pages branch, which GitHub Pages serves.
# Usage: npm run deploy            the demo
#        npm run deploy -- live    the live build (needs support contacts)
set -euo pipefail
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first, so the live site matches a commit."; exit 1; }
npm run check --silent & c=$!; npm test --silent & t=$!; wait $c; wait $t
if [ "${1:-demo}" = live ]; then dir=dist-live; npm run build:live; else dir=dist; npm run build; fi
[ -f "$dir/.nojekyll" ] && [ -f "$dir/th/index.html" ] || { echo "The build looks incomplete. Nothing was published."; exit 1; }
index=$(mktemp -u)
trap 'rm -f "$index"' EXIT
GIT_INDEX_FILE=$index git --work-tree="$dir" add -A -f .
tree=$(GIT_INDEX_FILE=$index git write-tree)
git fetch -q origin gh-pages 2>/dev/null && parent=(-p FETCH_HEAD) || parent=()
commit=$(git commit-tree "$tree" ${parent[@]+"${parent[@]}"} -m "Publish $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
echo "Published. It takes a minute or two to appear."
