#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
PORT=8765
URL="http://127.0.0.1:${PORT}/"

echo ""
echo "================================================"
echo "  厨房之路 · 料理卡集  本地预览启动器"
echo "================================================"
echo "访问地址: ${URL}"
echo "提示: 按 Ctrl+C 或关闭此终端窗口即可停止服务。"
echo ""

if command -v python3 >/dev/null 2>&1; then
  (sleep 1 && open "${URL}") >/dev/null 2>&1 &
  exec python3 -m http.server "${PORT}" --bind 127.0.0.1
elif command -v python >/dev/null 2>&1; then
  (sleep 1 && open "${URL}") >/dev/null 2>&1 &
  exec python -m http.server "${PORT}" --bind 127.0.0.1
else
  echo "未检测到 Python3，请安装 Python3 或通过在线平台一键部署。"
  read -r -p "按回车键退出..."
fi
