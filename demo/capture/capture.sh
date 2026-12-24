#!/usr/bin/env bash
# VM 증빙(docs/evidence)에 없는 장면을 Ubuntu 26.04 컨테이너에서 실제로 실행해 기록한다.
#   bash demo/capture/capture.sh        # demo/capture/rotation.txt, port-closed.txt 를 다시 만든다
# monitor.sh 는 저장소의 제출본을 그대로 쓰고, 앱은 테스트 대역(scripts/mock/agent_app.py)을 띄운다.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

if [[ "${1:-}" != "--inside" ]]; then
  docker run --rm -v "$PWD:/repo:ro" -v "$PWD/demo/capture:/out" "${E2E_IMAGE:-ubuntu:26.04}" \
    bash /repo/demo/capture/capture.sh --inside
  exit
fi

# 아래부터는 패키지, 계정, 로그를 바꾼다. 실제 서버에서 실행되지 않도록 컨테이너인지 먼저 확인한다.
if [[ ! -e /.dockerenv && ! -e /run/.containerenv ]] || [[ ! -d /out ]]; then
  echo "[ERROR] --inside 는 capture.sh 가 띄운 컨테이너 안에서만 씁니다." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
{ apt-get update -qq && apt-get install -y -qq openssh-server ufw acl cron iproute2 python3 procps; } >/dev/null 2>&1
bash scripts/setup/02-users-groups-dirs.sh >/dev/null
bash scripts/setup/03-env-keyfile.sh >/dev/null
bash scripts/setup/04-install-scripts.sh >/dev/null 2>&1

LOG=/var/log/agent-app
as_admin() { su - agent-admin -c "$1" 2>&1 || true; }
show() { echo "\$ $1"; as_admin "$1"; }   # 명령을 보여 주고 agent-admin 으로 실행한다

# 1) 프로세스는 있는데 포트가 닫힌 상태: 이름만 같고 포트를 열지 않는 프로세스를 띄운다
as_admin "bash -c 'exec -a agent-app-linux-arm64 sleep 600' >/dev/null 2>&1 &"
sleep 1
{
  show 'pgrep -af agent-app-linux | grep -v pgrep | grep -v bash'
  show '$AGENT_HOME/bin/monitor.sh; echo exit=$?'
  show "tail -n 1 $LOG/monitor.error.log"
} > /out/port-closed.txt
pkill -f agent-app-linux || true

# 2) 회전: 10MB 로그 1개와 예전 회전본 9개가 있는 상태에서 한 번 실행한다
as_admin "AGENT_USE_MOCK=1 nohup bash /repo/scripts/setup/run-app.sh >/tmp/app.out 2>&1 &"
for _ in $(seq 1 15); do sleep 1; grep -q 'Agent READY' /tmp/app.out && break; done
as_admin "head -c 10485760 /dev/zero | tr '\\0' 'x' > $LOG/monitor.log
for i in 1 2 3 4 5 6 7 8 9; do f=$LOG/monitor.2026111\${i}_000000.log; echo old > \$f; touch -d \"2026-11-1\$i\" \$f; done"
{
  show "ls -1t $LOG | grep '^monitor' | grep -v error"
  show "wc -c < $LOG/monitor.log"
  show 'MONITOR_SKIP_REPORT=1 $AGENT_HOME/bin/monitor.sh; echo exit=$?'
  show "ls -1t $LOG | grep '^monitor' | grep -v error"
  show "cat $LOG/monitor.log"
} > /out/rotation.txt
