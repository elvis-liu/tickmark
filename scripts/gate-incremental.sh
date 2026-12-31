#!/bin/sh
# gate:incremental —— 起步阶段与 gate:full 等价：项目尚无源码，增量与全量
# 之间没有差分面。引入真实工具链后按「先跑窄范围测试，再跑受影响范围」
# 的验证方式分化（见 CLAUDE.md「开发与验证」）。
set -eu
exec sh scripts/gate-full.sh