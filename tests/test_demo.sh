#!/usr/bin/env bash
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
# 시연 화면(demo/)이 증빙 원본과 같은 내용인지 확인한다. 화면 생성기가 Python이라 python3가 필요하다.

echo "# demo"
if ! command -v python3 >/dev/null; then
  echo "  - python3가 없어 건너뜀"
  summary; exit
fi
OUT="$(cd "$REPO_ROOT" && PYTHONDONTWRITEBYTECODE=1 python3 tests/demo_test.py 2>&1)"; RC=$?
echo "$OUT"
assert_eq 0 "$RC" "재생기와 모션 그래픽이 증빙과 일치"
OUT="$(cd "$REPO_ROOT" && PYTHONDONTWRITEBYTECODE=1 python3 tests/demo_sound_test.py 2>&1)"; RC=$?
echo "$OUT"
assert_eq 0 "$RC" "나레이션과 효과음이 장면 시각과 일치"
OUT="$(cd "$REPO_ROOT" && PYTHONDONTWRITEBYTECODE=1 python3 tests/demo_evaluation_test.py 2>&1)"; RC=$?
echo "$OUT"
assert_eq 0 "$RC" "평가 항목 답변 영상이 원본 질문, 코드, 음성과 일치"
if command -v node >/dev/null; then
  for page in player/index.html video/index.html evaluation/index.html evaluation/stage.html; do
    sed -n '/^<script>/,/^<\/script>/p' "$REPO_ROOT/demo/$page" | sed '1d;$d' > "$TMP_ROOT/page.js"
    assert_eq 1 "$([[ -s "$TMP_ROOT/page.js" ]] && echo 1)" "$page 스크립트 추출"
    node --check "$TMP_ROOT/page.js"; assert_eq 0 "$?" "$page 스크립트 문법"
  done
fi
summary
