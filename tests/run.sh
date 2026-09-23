#!/usr/bin/env bash
# รันเทสทั้งหมดของ LearnKit  ใช้: tests/run.sh   หรือ ORIGIN=https://patcharasitp.github.io tests/run.sh (เว็บจริง)
set -u; cd "$(dirname "$0")/.."; PY="${PY:-../.venv/bin/python}"; rc=0
for t in tests/*.test.mjs; do node "$t" >/tmp/lk-$(basename $t).log 2>&1 && echo "  ✅ $t" || { echo "  ❌ $t (log /tmp/lk-$(basename $t).log)"; rc=1; }; node "$t" --selftest >/dev/null 2>&1 || { echo "  ❌ $t --selftest"; rc=1; }; done
for t in tests/browser_*.py; do "$PY" "$t" >/tmp/lk-$(basename $t).log 2>&1 && echo "  ✅ $t" || { echo "  ❌ $t (log /tmp/lk-$(basename $t).log)"; rc=1; }; [ -n "${ORIGIN:-}" ] || "$PY" "$t" --selftest >/dev/null 2>&1 || { echo "  ❌ $t --selftest"; rc=1; }; done
[ $rc = 0 ] && echo "━━ ผ่านทุกชุด" || echo "━━ มีชุดที่ไม่ผ่าน"; exit $rc
