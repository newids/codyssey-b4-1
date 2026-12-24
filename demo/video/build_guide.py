"""수행 가이드 모션 그래픽 생성기.

    python3 demo/video/build_guide.py      # demo/video/index.html 을 다시 만든다

docs/guide/00-수행-가이드.md의 순서(보안 → 권한 → 앱 → monitor.sh → cron)를 영상처럼 이어 보여 준다.
화면의 숫자와 출력은 재생기와 같은 증빙 원본(docs/evidence, demo/capture)에서 읽는다.
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "player"))

import scenario  # noqa: E402
from evidence import parse_log, pick  # noqa: E402

SCRIPTS = ("kit.js", "steps.js", "shots.js", "timeline.js")
TARGET = os.path.join(HERE, "index.html")


def log_rows():
    """증빙의 줄 수 확인(4줄 → 5줄) 때 monitor.log에 있던 다섯 줄. 앞의 두 줄은 손으로 실행한 기록이다."""
    manual = pick("13-monitor-log.txt", "[2026-11-19 13:34:36]", "[2026-11-19 13:36:24]")
    cron = pick("15-cron-growth.txt", "[2026-11-19 13:46:02]", "[2026-11-19 13:47:02]", "[2026-11-19 13:48:02]")
    pick("15-cron-growth.txt", "4 /var/log/agent-app/monitor.log", "5 /var/log/agent-app/monitor.log")
    return [{**parse_log(line), "by": by} for by, lines in (("직접 실행", manual), ("cron", cron)) for line in lines]


def proofs():
    """미션이 요구한 필수 증거 8가지와 원본에서 뽑은 핵심 한 줄"""
    def first(name, wanted):
        return " ".join(pick(name, wanted)[0].split())
    port, root = pick("01-sshd-config.txt", "port 20022", "permitrootlogin no")
    _, stats, samples = scenario.read_report()
    grown = pick("15-cron-growth.txt", "4 /var/log", "5 /var/log")
    return [
        {"name": "SSH 포트와 root 차단", "line": port + ", " + root},
        {"name": "방화벽", "line": first("03-firewall.txt", "Status: active") + ", 20022/tcp, 15034/tcp"},
        {"name": "계정과 그룹", "line": first("04-users-groups.txt", "agent-core:")},
        {"name": "폴더 권한", "line": "{0} {3} {8}".format(*first("05-directories.txt", "drwxrws---+ 2 agent-admin agent-core   4096 Nov 19 12:42").split())},
        {"name": "앱 부팅", "line": "[5/5] [OK], " + first("09a-app-boot.txt", "Agent READY")},
        {"name": "monitor.sh 실행", "line": first("12-monitor-run.txt", "exit=0") + ", 앱 종료 시 " + first("12a-monitor-fail.txt", "exit=1")},
        {"name": "monitor.log 누적", "line": "{} samples, CPU 평균 {}%".format(samples, stats[0]["avg"])},
        {"name": "cron 매분 실행", "line": "65초 뒤 {}줄에서 {}줄".format(*(line.split()[0] for line in grown))},
    ]


def build():
    rows = log_rows()
    before, after = scenario.rotated_names(1), scenario.rotated_names(2)
    return {"boot": scenario.boot_checks(), "run": rows[1], "rows": rows, "proofs": proofs(),
            "rotate": {"before": before, "after": after},
            "denied": pick("03a-root-denied.txt", "Permission denied")[0],
            "timeout": pick("03a-root-denied.txt", "ssh: connect to host")[0].split(": ")[-1],
            "fail": pick("12a-monitor-fail.txt", "[FAIL]")[0]}


def read(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as fh:
        return fh.read()


def render():
    data = json.dumps(build(), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return read("template.html").replace("/*SCRIPT*/", "".join(read(name) for name in SCRIPTS)).replace("/*CUES*/", read("cues.js")).replace("/*DATA*/{}", data)


def main():
    html = render()
    with open(TARGET, "w", encoding="utf-8") as fh:
        fh.write(html)
    print("{} ({:,} bytes)".format(TARGET, len(html.encode("utf-8"))))


if __name__ == "__main__":
    main()
