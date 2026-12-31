#!/bin/zsh
set -eu
cd "${0:A:h:h}"
mkdir -p .build/cache
for script in 源码/*.js 源码/交付/*.js 源码/交付/*.cjs; do node --check "$script"; done
for test in 目录 阅读规则 格式 图钉 排版 表格编辑 文稿 板报排列 交付样本; do node "测试/$test.js"; done
python3 测试/导入样本.py
for test in 磁盘 包库 导入 恢复 交付; do
  swiftc -module-cache-path .build/cache 源码/{Store,Import,Recovery}.swift "测试/$test.swift" -o ".build/$test"
  if [[ "$test" == 交付 ]]; then
    .build/交付 .build/delivery/{潮汐电台,多页,空包}.json
  else
    ".build/$test"
  fi
done
python3 测试/阅读器.py
