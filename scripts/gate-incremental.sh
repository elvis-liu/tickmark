#!/bin/sh
# gate:incremental —— 当前与 gate:full 等价：项目规模尚小，增量与全量
# 之间暂未分化差分面；后续按「先跑窄范围测试，再跑受影响范围」分化。
set -eu
exec sh scripts/gate-full.sh