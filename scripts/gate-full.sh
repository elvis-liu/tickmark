#!/bin/sh
# gate:full —— 全量门禁：契约基线与文档骨架完整性检查 + lint + test + build。
set -eu

status=0
check() {
  if [ ! -f "$1" ]; then
    echo "gate:full FAILED: missing $1" >&2
    status=1
  fi
}

check .cortana/origins.yaml
check .cortana/docs.yaml
check .cortana/environment.yaml
check .cortana/suites.yaml
check CLAUDE.md
check README.md
check docs/architecture/architecture.md
check docs/origins/ideas.md
check docs/origins/issues.md
check docs/origins/requests.md
check docs/origins/future-work.md
check docs/origins/tech-debt.md

if [ "$status" -ne 0 ]; then
  exit 1
fi

npm run lint
npm run test
npm run build
echo "gate:full passed"