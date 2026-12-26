#!/usr/bin/env bash
set -euo pipefail
git rev-parse --verify "${HEAD_SHA}^{commit}" >/dev/null
empty_revision_pattern='^0+$'
if [[ -z "${BASE:-}" || "$BASE" =~ $empty_revision_pattern ]] ||
  ! git rev-parse -q --verify "${BASE}^{commit}" >/dev/null; then
  if git rev-parse --verify -q refs/remotes/origin/main >/dev/null &&
    [[ $(git rev-parse origin/main) != "$HEAD_SHA" ]]; then
    BASE=$(git merge-base origin/main "$HEAD_SHA")
  else
    echo "No previous revision available. Checking the head message."
    git log -1 --format=%B "$HEAD_SHA" | bun run commitlint
    exit 0
  fi
fi
bun run commitlint --from "$BASE" --to "$HEAD_SHA"
