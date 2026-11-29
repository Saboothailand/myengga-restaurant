#!/bin/zsh
cd -- "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22 이상을 설치한 뒤 다시 실행해 주세요: https://nodejs.org/"
  read -r "?Enter를 누르면 닫습니다. "
  exit 1
fi
node install.mjs
result=$?
read -r "?Enter를 누르면 닫습니다. "
exit $result
