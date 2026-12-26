"""평가 항목 답변 영상의 화면 생성기.

    python3 demo/evaluation/build_evaluation.py     # stage.html(녹화할 화면)과 index.html(영상 플레이어)을 다시 만든다
    python3 demo/evaluation/record_evaluation.py    # stage.html을 evaluation.mp4로 녹화한다

화면의 기록은 docs/evidence와 demo/capture에서, 코드는 scripts/에서 그대로 읽는다. 원본에 없는 줄을 찾으면 오류가 난다.
그리기 도구는 demo/video/kit.js를 함께 쓴다.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import script  # noqa: E402
from evidence import ROOT, EvidenceError, block, parse_log, pick, read_lines  # noqa: E402

KIT = os.path.join(ROOT, "demo", "video", "kit.js")
CODE = ("frame.js", "part1.js", "part2.js", "part3.js", "part4.js", "stage.js")
PLAYER_KEYS = ("id", "name", "group", "question", "start", "dur", "basis")
RUN, CRON, CLOSED, ROTATION = "12-monitor-run.txt", "14-crontab.txt", "capture/port-closed.txt", "capture/rotation.txt"


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def source_lines(path, first, last):
    """스크립트에서 first로 시작하는 줄부터 last로 시작하는 줄까지 그대로 가져온다(빈 줄 제외)."""
    lines = read(os.path.join(ROOT, path)).split("\n")
    start = next((i for i, line in enumerate(lines) if line.strip().startswith(first)), None)
    end = next((i for i in range(start or 0, len(lines)) if lines[i].startswith(last)), None)
    if start is None or end is None:
        raise EvidenceError("{}에서 '{}' ~ '{}'을(를) 찾지 못했습니다.".format(path, first, last))
    return [line for line in lines[start:end + 1] if line.strip()]


def code_line(path, first):
    return source_lines(path, first, "")[0].strip()


def clean(lines):
    return [" ".join(line.split()) for line in lines]


def number(line):
    """'  CPU Usage : 3.1%' 같은 줄의 값"""
    return re.search(r":\s*([\d.]+)", line).group(1)


def connection_data():
    config = pick("01-sshd-config.txt", "35:Port", "54:PermitRootLogin", "port 20022", "permitrootlogin no")
    return {
        "sshd": [config[0].split(":", 1)[1], config[1].split(":", 1)[1], *config[2:]],
        "ssh": pick("03a-root-denied.txt", "❯ ssh -p 20022 ubuntu", "Welcome to Ubuntu", "❯ ssh -p 20022 root", "Permission denied"),
        "ufw": clean(pick("03-firewall.txt", "Status: active", "Default: deny", "20022/tcp  ", "15034/tcp  ")),
        "groups": pick("04-users-groups.txt", "agent-common:", "agent-core:"),
        "perm": pick("07-permission-test.txt", "OK", "cat: /home", "ls: cannot open directory"),
        "acl": pick("06-acl.txt", "# file: /var/log/agent-app", "# flags: -s-", "group:agent-core:rwx", "default:group:agent-core:rwx", "default:other::---")[1:],
        "keyline": next(line for line in read_lines("09-keyfile.txt") if line.endswith(" secret.key")),
    }


def app_data():
    boot = [line for line in block("09a-app-boot.txt", "[1/5]", "Agent READY") if re.match(r"\[\d/5\]", line)]
    verified, ready = pick("09a-app-boot.txt", "... Verified 'secret.key'", "All Boot Checks Passed!")
    listen = next(line for line in read_lines("10-app-listen.txt") if line.startswith("tcp") and ":15034" in line)
    return {"boot": boot, "verified": verified.strip().lstrip(". "), "ready": ready, "listen": " ".join(listen.split()),
            "fail": pick("12a-monitor-fail.txt", "[FAIL] process", "exit=1"),
            "closed": pick(CLOSED, "[FAIL] TCP port", "exit=1") + [next(line for line in read_lines(CLOSED) if "HEALTH_CHECK_FAIL" in line)],
            "stuck": pick(CLOSED, "$ $AGENT_HOME/bin/monitor.sh", "Checking process", "Checking port", "exit=1")}


def log_data():
    rows = pick("13-monitor-log.txt", "[2026-11-19 13:34:36]", "[2026-11-19 13:36:24]") + pick(
        "15-cron-growth.txt", "[2026-11-19 13:46:02]", "[2026-11-19 13:47:02]", "[2026-11-19 13:48:02]")
    cpu, mem, disk, warning, appended, code = pick(RUN, "CPU Usage", "MEM Usage", "DISK Used", "[WARNING]", "[INFO] Log appended", "exit=0")
    samples = pick("16-report.txt", "[CPU]", "Average", "Maximum", "Data Points")
    return {"log": [parse_log(row)["line"] for row in rows], "cron": pick(CRON, "* * * * *")[0],
            "ticks": [line[11:16] for line in read_lines(CRON) if " CRON[" in line],
            "grown": [line.split()[0] for line in pick("15-cron-growth.txt", "4 /var/log", "5 /var/log")],
            "run": {"cpu": number(cpu), "mem": number(mem), "disk": number(disk), "warning": warning, "appended": appended, "exit": code},
            "stats": {"avg": number(samples[1]) + "%", "max": number(samples[2]) + "%", "n": number(samples[3]) + "줄"}}


def rotation_data():
    new, old = (line.rsplit("/", 1)[1] for line in pick(ROTATION, "[INFO] Log rotated", "[INFO] Old log removed"))
    lines = read_lines(ROTATION)
    after = lines[lines.index("$ cat /var/log/agent-app/monitor.log") - 10:lines.index("$ cat /var/log/agent-app/monitor.log")]
    if after[:2] != ["monitor.log", new] or old in after:
        raise EvidenceError("로그 회전 기록의 파일 목록이 예상과 다릅니다.")
    monitor = "scripts/monitor.sh"
    return {"kept": [*after[1:], old], "rotate": source_lines(monitor, "rotate_log_if_needed() {", "}"),
            "code": {"size": code_line(monitor, "(( size < LOG_MAX_BYTES ))"), "move": code_line(monitor, "mv -f"), "keep": code_line(monitor, "ls -1t")},
            "lock": [code_line(monitor, "{ exec 9>>"), code_line(monitor, "if ! flock"), code_line(monitor, 'echo "[FAIL] another')],
            "script": next(line for line in read_lines("11-monitor-script.txt") if line.endswith(" monitor.sh")),
            "retention": [next(line for line in read_lines("17-log-retention.txt") if part in line) for part in ("no *.log files", "no *.gz archives")]}


def build():
    scenes = [{**scene, "lines": [{"at": line["at"], "text": line["text"]} for line in scene["lines"]]} for scene in script.timeline()]
    return {"scenes": [{key: value for key, value in scene.items() if key != "ask"} for scene in scenes],
            **connection_data(), **app_data(), **log_data(), **rotation_data()}


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def fill(template, data, code=""):
    return read(os.path.join(HERE, template)).replace("/*SCRIPT*/", code).replace("/*DATA*/{}", pack(data))


def render_stage():
    return fill("stage_template.html", build(), "\n".join([read(KIT), *(read(os.path.join(HERE, name)) for name in CODE)]))


def render_player():
    return fill("template.html", [{**{key: scene[key] for key in PLAYER_KEYS}, "lines": [[line["at"], line["text"]] for line in scene["lines"]]}
                                  for scene in script.timeline()])


def render_timing():
    """질문 번호, 짧은 이름, 시작 시각(초). 다른 곳에서 질문별 위치를 쓸 때 읽는다."""
    items = [{"id": scene["id"], "name": scene["name"], "start": round(scene["start"], 2)} for scene in script.timeline() if scene["question"]]
    return json.dumps(items, ensure_ascii=False, indent=1) + "\n"


PAGES = {"stage.html": render_stage, "index.html": render_player, "timing.json": render_timing}


def main():
    for name, render in PAGES.items():
        html = render()
        with open(os.path.join(HERE, name), "w", encoding="utf-8") as fh:
            fh.write(html)
        print("{} ({:,} bytes)".format(name, len(html.encode("utf-8"))))


if __name__ == "__main__":
    main()
