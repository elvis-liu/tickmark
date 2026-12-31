#!/bin/sh
# gate:full —— 起步阶段的全量门禁：契约基线与文档骨架完整性检查。
# 项目当前尚无源码与自动化检查（见 CLAUDE.md「开发与验证」），本脚本是
# 最小真实门禁：契约文件齐全即绿。引入真实工具链（构建 / 测试 / lint）
# 后，本脚本应演进为实际的构建 + 测试全量组合，契约完整性检查保留为
# 门禁首步。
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
echo "gate:full passed: contract baseline intact (bootstrap)"