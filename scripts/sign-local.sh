#!/bin/sh
# 用 ad-hoc 签名 + 只按 bundle identifier 的 designated requirement 重新签名。
# 这样每次重新构建虽然签名哈希变了，TCC（输入监控）授权仍然有效，
# 不需要用户反复去系统设置里重新允许，也不需要钥匙串里的签名证书。
set -e

APP="$(cd "$(dirname "$0")/.." && pwd)/src-tauri/target/release/bundle/macos/YIERBUBU.app"
REQUIREMENT='designated => identifier "local.yierbubu.desktop"'

codesign --force --deep --sign - -r="$REQUIREMENT" "$APP"
codesign -d -r- "$APP" 2>&1
