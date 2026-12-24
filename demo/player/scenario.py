"""시연 시나리오. 평가 항목마다 명령, 실제 출력, 단계별 화면 상태를 적는다.

출력은 evidence.py로 증빙 원본에서 가져온다. 여기서 직접 쓰는 글은 설명(cap, why)뿐이다.
상태는 장면이 그릴 값만 담은 dict이고, 단계는 바로 앞 상태에 바뀐 값만 덮어쓴 새 dict를 만든다.
"""

import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from evidence import EvidenceError, block, parse_log, pick, read_questions  # noqa: E402

UBUNTU, ADMIN, MAC = "ubuntu@linux:~$", "agent-admin@linux:~$", "macOS ❯"
HOME = "/home/agent-admin/agent-app"
MONITOR_CMD = "$AGENT_HOME/bin/monitor.sh; echo exit=$?"
CAPTURE_NOTE = "컨테이너 기록"


def step(op, cap, why, at=(), upto=None, **patch):
    """cap: 지금 일어나는 일, why: 쉬운 설명, at: 볼 곳 [(영역, 이름표)],
    upto: 출력을 이 글자가 있는 줄까지만 보여 준다, patch: 바뀐 상태."""
    return {"op": op, "cap": cap, "why": why, "at": [list(a) for a in at], "upto": upto, "patch": patch}


def shown_lines(item, out, is_last):
    """이 단계에서 터미널에 보여 줄 출력 줄 수. 입력과 이동 단계는 결과가 나오기 전이다."""
    if is_last:
        return len(out)
    if item["upto"] is None:
        return 0 if item["op"] in ("input", "move") else len(out)
    hits = [i for i, line in enumerate(out) if item["upto"] in line]
    if not hits:
        raise EvidenceError("출력에 '{}'이(가) 없습니다.".format(item["upto"]))
    return hits[0] + 1


def command(prompt, line, out, src, *steps, cut=""):
    timed = [{**{k: v for k, v in item.items() if k != "upto"}, "n": shown_lines(item, out, i == len(steps) - 1)}
             for i, item in enumerate(steps)]
    return {"prompt": prompt, "line": line, "out": "\n".join(out), "src": src,
            "note": ", ".join(filter(None, [CAPTURE_NOTE if src.startswith(("capture/", "sample-")) else "", cut])), "steps": timed}


def chapter(number, title, desc, scene, start, *commands, cid=None, label=None):
    """명령마다 단계의 patch를 이어 붙여 완성된 상태로 바꾼다."""
    state, done = start, []
    for cmd in commands:
        steps = []
        for item in cmd["steps"]:
            state = {**state, **item["patch"]}
            steps.append({**{k: v for k, v in item.items() if k != "patch"}, "s": state})
        done.append({**cmd, "steps": steps})
    return {"id": cid or "q" + number, "no": number, "label": label or number, "title": title, "desc": desc,
            "scene": scene, "cmds": done}


# ---------------------------------------------------------------------------
# 1-1, 1-2: 문지기
# ---------------------------------------------------------------------------
def visit(who, port, stop, result, ok):
    """stop: 요청이 멈추는 곳(0 출발, 1 방화벽, 2 sshd 또는 앱)"""
    return {"id": who + str(port), "who": who, "port": port, "stop": stop, "result": result, "ok": ok}


def ssh_chapter():
    conf = pick("01-sshd-config.txt", "35:Port", "54:PermitRootLogin", "port 20022", "permitrootlogin no")
    listen = pick("02-sshd-listen.txt", "LISTEN 0      4096         0.0.0.0:20022")
    timeout = pick("03a-root-denied.txt", "ssh: connect to host")
    login = pick("03a-root-denied.txt", "ubuntu@192.168.64.2's password:", "Welcome to Ubuntu")
    denied = pick("03a-root-denied.txt", "root@192.168.64.2's password:", "Permission denied")
    start = {"port": "22", "root": "기본값", "fw": None, "listen": None, "visits": []}
    first = visit("ubuntu", 22, 1, "시간 초과", False)
    second = visit("ubuntu", 20022, 2, "접속 성공", True)
    third = visit("root", 20022, 2, "거부", False)
    return chapter(
        "1-1", "SSH 포트 20022, root 차단", "설정값을 확인한 뒤 다른 컴퓨터에서 세 가지 방법으로 접속해 봅니다.", "gate", start,
        command(UBUNTU, "grep -nE '^(Port|PermitRootLogin)' /etc/ssh/sshd_config", conf[:2], "01-sshd-config.txt",
                step("input", "설정 파일에서 포트와 root 로그인 값을 찾습니다.", "sshd_config는 SSH 서버의 설정 파일입니다. 고치기 전에 백업해 두었습니다.", [("cmd", "설정 확인")]),
                step("ok", "포트는 20022, root 로그인은 no입니다.", "자동 공격 프로그램은 대부분 22번 포트와 root 계정을 먼저 노립니다. 두 가지를 모두 바꿨습니다.",
                     [("conf", "바뀐 설정")], port="20022", root="no")),
        command(UBUNTU, "sudo sshd -T | grep -Ei '^(port|permitrootlogin) '", conf[2:], "01-sshd-config.txt",
                step("ok", "sshd가 실제로 쓰는 값도 같습니다.", "설정 파일이 여러 개면 먼저 읽힌 값이 우선합니다. sshd -T는 최종 적용값을 보여 주므로 이 값까지 봐야 확실합니다.",
                     [("conf", "최종 적용값")])),
        command(UBUNTU, "sudo scripts/setup/01-ssh-firewall.sh", listen, "02-sshd-listen.txt",
                step("ok", "sshd가 20022번에서 연결을 기다립니다.", "LISTEN은 연결을 받을 준비가 됐다는 뜻입니다. 0.0.0.0은 모든 네트워크 주소에서 받는다는 뜻입니다.",
                     [("sshd", "20022 LISTEN")], listen=20022)),
        command(MAC, "ssh ubuntu@192.168.64.2", timeout, "03a-root-denied.txt",
                step("move", "예전 포트 22번으로 접속해 봅니다.", "포트를 적지 않으면 ssh는 22번으로 연결합니다.", [("visits", "22번으로 시도")],
                     visits=[visit("ubuntu", 22, 0, "", None)]),
                step("fail", "방화벽에서 막혀 응답이 없습니다.", "방화벽이 요청을 버리기 때문에 거절 메시지도 오지 않고 시간 초과로 끝납니다.",
                     [("visits", "방화벽에서 멈춤")], visits=[first])),
        command(MAC, "ssh -p 20022 ubuntu@192.168.64.2", login, "03a-root-denied.txt",
                step("move", "이번에는 20022번으로 접속합니다.", "일반 계정 ubuntu를 씁니다.", [("visits", "20022번으로 시도")],
                     visits=[first, visit("ubuntu", 20022, 1, "", None)]),
                step("ok", "일반 계정은 접속됩니다.", "방화벽이 허용한 포트이고, sshd가 비밀번호를 확인한 뒤 접속을 허용합니다.",
                     [("visits", "sshd까지 통과")], visits=[first, second])),
        command(MAC, "ssh -p 20022 root@192.168.64.2", denied, "03a-root-denied.txt",
                step("move", "같은 포트에 root로 접속해 봅니다.", "root는 모든 리눅스에 있는 최고 권한 계정이라 공격자가 이름을 맞힐 필요가 없습니다.",
                     [("visits", "root로 시도")], visits=[first, second, visit("root", 20022, 1, "", None)]),
                step("fail", "방화벽은 지나지만 sshd가 거부합니다.", "PermitRootLogin no 때문에 비밀번호가 맞아도 들어올 수 없습니다. 관리자는 일반 계정으로 들어와 sudo를 씁니다.",
                     [("visits", "sshd에서 거부")], visits=[first, second, third])))


def firewall_chapter():
    status = block("03-firewall.txt", "Status: active", "15034/tcp (v6)")
    start = {"port": "20022", "root": "no", "fw": None, "listen": 20022, "visits": []}
    http, app = visit("외부", 80, 1, "차단", False), visit("외부", 15034, 2, "허용", True)
    ssh = visit("ubuntu", 20022, 2, "허용", True)
    return chapter(
        "1-2", "방화벽은 두 포트만 허용", "UFW를 켜고, 꼭 필요한 20022와 15034만 엽니다.", "gate", start,
        command(UBUNTU, "sudo ufw status verbose", status, "03-firewall.txt",
                step("input", "방화벽 상태를 확인합니다.", "UFW는 Ubuntu에 기본으로 들어 있는 방화벽 도구입니다.", [("cmd", "상태 확인")]),
                step("ok", "방화벽이 켜져 있고, 들어오는 연결은 기본 차단입니다.", "deny (incoming)은 따로 허용하지 않은 연결을 모두 막는다는 뜻입니다. 여는 포트만 적으면 되므로 빠뜨릴 위험이 적습니다.",
                     [("fw", "기본 차단")], fw=[]),
                step("ok", "20022/tcp와 15034/tcp 두 개만 허용합니다.", "20022는 SSH, 15034는 앱이 씁니다. (v6)은 같은 규칙을 IPv6 주소에 적용한 줄입니다.",
                     [("fw", "허용 규칙 2개")], fw=[20022, 15034]),
                step("move", "규칙대로라면 요청은 이렇게 갈립니다.", "목록에 없는 포트는 방화벽에서 막히고, 허용한 두 포트만 서버 안으로 들어옵니다. 80번은 이해를 돕기 위한 예입니다.",
                     [("visits", "규칙이 적용된 모습")], visits=[http, ssh, app])))


# ---------------------------------------------------------------------------
# 1-3: 계정과 권한
# ---------------------------------------------------------------------------
def account_chapter():
    ids = pick("04-users-groups.txt", "uid=1001", "uid=1002", "uid=1003")
    groups = pick("04-users-groups.txt", "agent-common:", "agent-core:")
    dirs = block("05-directories.txt", "drwxr-x---+", "drwxrws---+ 2 agent-admin agent-core   4096 Nov 19 12:42")
    lines = [line.split("   ")[0].rstrip() for line in pick(
        "07-permission-test.txt", "sudo su - agent-test  -c 'touch", "sudo su - agent-test  -c 'cat", "sudo su - agent-test  -c 'ls")]
    denied = pick("07-permission-test.txt", "OK", "cat: ", "ls: cannot open directory")
    write = pick("07-permission-test.txt", "sudo su - agent-admin -c 'touch")[0].split("   ")[0].rstrip()
    wrote = pick("07-permission-test.txt", "OK", "cat: ", "ls: ", "cat: ", "OK")[-1:]
    key = pick("09-keyfile.txt", "agent-admin@linux:~/agent-app$ cat ./api_keys/secret.key", "agent_api_key_test")
    dev = pick("sample-docker-e2e.txt", "dev->api_keys read OK")
    everyone, core = ["agent-admin", "agent-dev", "agent-test"], ["agent-admin", "agent-dev"]
    start = {"users": [], "common": [], "core": [], "acl": False, "tests": {}, "now": ""}
    t1 = {"agent-test/upload_files": True}
    t2 = {**t1, "agent-test/api_keys": False}
    t3 = {**t2, "agent-test/logs": False}
    t4 = {**t3, "agent-admin/api_keys": True}
    t4b = {**t4, "agent-admin/logs": True}
    t5 = {**t4b, "agent-dev/api_keys": True}
    return chapter(
        "1-3", "계정 3개, 그룹 2개", "역할에 따라 그룹을 나누고, 그룹마다 열 수 있는 폴더를 다르게 정합니다.", "access", start,
        command(UBUNTU, "id agent-admin; id agent-dev; id agent-test", ids, "04-users-groups.txt",
                step("input", "세 계정의 소속 그룹을 확인합니다.", "admin은 운영, dev는 개발, test는 품질 확인을 맡습니다.", [("users", "계정 3개")], upto="uid=1003", users=everyone),
                step("ok", "세 명 모두 agent-common에 속합니다.", "common은 함께 쓰는 폴더를 위한 그룹입니다.", [("common", "3명")], common=everyone),
                step("ok", "agent-core에는 admin과 dev만 들어갑니다.", "core는 키와 로그를 다루는 그룹입니다. test는 넣지 않았습니다.", [("core", "2명")], core=core)),
        command(UBUNTU, "getent group agent-common agent-core", groups, "04-users-groups.txt",
                step("ok", "그룹 쪽에서 봐도 구성이 같습니다.", "getent는 그룹 이름으로 구성원 목록을 보여 줍니다.", [("common", "admin, dev, test"), ("core", "admin, dev")])),
        command(UBUNTU, "ls -ld " + HOME + " " + HOME + "/{api_keys,bin,upload_files} /var/log/agent-app", dirs, "05-directories.txt",
                step("ok", "폴더마다 담당 그룹이 정해져 있습니다.", "s는 새 파일이 폴더의 그룹을 물려받는다는 표시이고, 끝의 +는 더 자세한 권한(ACL)이 있다는 표시입니다.",
                     [("matrix", "폴더별 담당 그룹")], acl=True)),
        command(UBUNTU, lines[0], denied[:1], "07-permission-test.txt",
                step("ok", "test 계정이 공유 폴더에 파일을 만듭니다. 성공입니다.", "upload_files는 common 그룹에 읽기와 쓰기를 열어 두었습니다.",
                     [("matrix", "공유 폴더는 열림")], tests=t1, now="agent-test/upload_files")),
        command(UBUNTU, lines[1], denied[1:2], "07-permission-test.txt",
                step("fail", "test 계정은 키 파일을 읽을 수 없습니다.", "키는 새어 나가면 바로 악용될 수 있으므로 core 그룹만 읽게 했습니다. 거부되는 것이 정상입니다.",
                     [("matrix", "키 폴더는 닫힘")], tests=t2, now="agent-test/api_keys")),
        command(UBUNTU, lines[2], denied[2:], "07-permission-test.txt",
                step("fail", "로그 폴더도 열 수 없습니다.", "일에 꼭 필요한 권한만 주는 것을 최소 권한 원칙이라고 합니다. test 계정이 뚫려도 키와 로그는 안전합니다.",
                     [("matrix", "로그 폴더도 닫힘")], tests=t3, now="agent-test/logs")),
        command(ADMIN, key[0].split("$ ", 1)[1], key[1:], "09-keyfile.txt",
                step("ok", "admin은 키를 읽을 수 있습니다.", "core 그룹에 속하기 때문입니다.", [("matrix", "core 그룹은 열림")], tests=t4, now="agent-admin/api_keys")),
        command(UBUNTU, write, wrote, "07-permission-test.txt",
                step("ok", "admin은 로그 폴더에 쓸 수 있습니다.", "앱과 monitor.sh가 admin 계정으로 실행되어 이 폴더에 기록을 남깁니다.", [("matrix", "로그 쓰기 가능")], tests=t4b, now="agent-admin/logs")),
        command("root@container:~#", "su - agent-dev -c 'cat " + HOME + "/api_keys/secret.key' | grep -q agent_api_key_test && echo \"dev->api_keys read OK\"",
                dev, "sample-docker-e2e.txt",
                step("ok", "dev도 키를 읽을 수 있습니다.", "이 줄은 같은 설정을 Ubuntu 컨테이너에서 자동으로 검사한 기록입니다.", [("matrix", "core 그룹은 열림")], tests=t5, now="agent-dev/api_keys")))


# ---------------------------------------------------------------------------
# 1-4: 앱 부팅
# ---------------------------------------------------------------------------
def boot_checks():
    """Boot Sequence 5단계를 [(이름, 설명), ...]로 읽는다."""
    lines = block("09a-app-boot.txt", "[1/5]", "[5/5]") + pick("09a-app-boot.txt", "... Log directory")
    names = [re.match(r"\[\d/5\] (.+?)\s+\[OK\]$", line).group(1) for line in lines[::2]]
    return [{"name": name, "detail": detail.strip().lstrip(". ")} for name, detail in zip(names, lines[1::2])]


BOOT_TEXT = [
    ("서비스 계정으로 실행했는지 확인합니다.", "uid 1001은 agent-admin입니다. root로 실행하면 앱이 뚫렸을 때 서버 전체가 위험해집니다."),
    ("환경 변수 5개를 확인합니다.", "앱의 위치, 포트, 폴더를 환경 변수로 고정했습니다. 사람과 cron과 앱이 같은 값을 씁니다."),
    ("키 파일의 내용을 확인합니다.", "앱은 AGENT_KEY_PATH 폴더 안의 secret.key를 읽습니다. 미션 문서의 파일 이름과 달라서 앱의 동작에 맞췄습니다."),
    ("15034 포트가 비어 있는지 확인합니다.", "다른 프로그램이 먼저 쓰고 있으면 앱이 이 포트를 열 수 없습니다."),
    ("로그 폴더에 쓸 수 있는지 확인합니다.", "agent-admin이 core 그룹에 속하므로 쓸 수 있습니다."),
]


def boot_chapter():
    env = [line for line in pick("08-env.txt", "AGENT_UPLOAD", "AGENT_PORT", "AGENT_KEY", "AGENT_HOME", "AGENT_LOG")]
    out = block("09a-app-boot.txt", ">>> Starting", "Agent READY")
    listen = pick("10-app-listen.txt", "ubuntu@linux:~$ sudo ss -tulnp | grep 15034", "tcp   LISTEN 0      1 ")
    checks = boot_checks()
    start = {"env": [], "checks": checks, "done": 0, "ready": False, "listen": ""}
    walk = [step("ok", "[{}/5] {}".format(i + 1, cap), why, [("boot", "{}단계 통과".format(i + 1))], upto="[{}/5]".format(i + 1), done=i + 1)
            for i, (cap, why) in enumerate(BOOT_TEXT)]
    return chapter(
        "1-4", "앱 부팅 5단계", "앱은 시작할 때 다섯 가지 조건을 스스로 검사합니다. 모두 통과해야 실행됩니다.", "boot", start,
        command(ADMIN, "env | grep AGENT", env, "08-env.txt",
                step("ok", "앱이 쓸 환경 변수 5개가 준비되어 있습니다.", "/etc/profile.d/agent-env.sh에 적어 두어 로그인할 때마다 자동으로 적용됩니다.",
                     [("env", "변수 5개")], env=[line.split("=", 1) for line in env])),
        command(ADMIN, "./agent-app-linux-arm64", out, "09a-app-boot.txt",
                step("input", "agent-admin 계정으로 앱을 실행합니다.", "앱이 시작 검사를 순서대로 진행합니다.", [("boot", "검사 시작")]),
                *walk,
                step("ok", "다섯 단계를 모두 통과해 Agent READY가 출력됩니다.", "하나라도 실패하면 이 문구가 나오지 않습니다.", [("ready", "실행 준비 완료")], ready=True)),
        command(UBUNTU, listen[0].split("$ ", 1)[1], listen[1:], "10-app-listen.txt",
                step("ok", "앱이 15034 포트에서 연결을 기다립니다.", "users 부분의 agent-app-linux가 포트를 연 프로그램입니다.",
                     [("listen", "0.0.0.0:15034")], listen="0.0.0.0:15034")))


# ---------------------------------------------------------------------------
# 1-5, 1-6: monitor.sh
# ---------------------------------------------------------------------------
IDLE = {"proc": "", "port": "", "fw": "", "res": "", "log": "", "pid": None, "cpu": None, "mem": None, "disk": None,
        "exit": None, "last": ""}


def monitor_chapter():
    good = block("12-monitor-run.txt", "====== SYSTEM MONITOR", "[INFO] Log appended") + pick("12-monitor-run.txt", "exit=0")
    bad = block("12a-monitor-fail.txt", "====== SYSTEM MONITOR", "exit=1", nth=3)
    entry = parse_log(pick("12-monitor-run.txt", "[2026-11-19 13:36:24]")[0])
    return chapter(
        "1-5", "정상이면 기록, 장애면 exit 1", "앱이 켜져 있을 때와 꺼져 있을 때 monitor.sh를 한 번씩 실행합니다.", "monitor", IDLE,
        command(UBUNTU, "sudo su - agent-admin -c '" + MONITOR_CMD + "'", good, "12-monitor-run.txt",
                step("input", "앱이 켜진 상태에서 monitor.sh를 실행합니다.", "관제 스크립트는 다섯 단계를 순서대로 거칩니다.", [("flow", "점검 시작")]),
                step("ok", "앱 프로세스를 찾았습니다. PID는 21857입니다.", "pgrep -f로 명령줄에서 앱 이름을 찾습니다. PID는 실행 중인 프로그램의 번호입니다.",
                     [("proc", "프로세스 확인")], upto="Checking process", proc="ok", pid=entry["pid"]),
                step("ok", "15034 포트가 LISTEN 상태입니다.", "프로세스가 있어도 포트를 열지 못하면 서비스는 멈춘 것입니다. 그래서 따로 확인합니다.", [("port", "포트 확인")], upto="Checking port", port="ok"),
                step("ok", "방화벽도 켜져 있습니다.", "꺼져 있으면 경고만 출력하고 계속 진행합니다.", [("fw", "방화벽 확인")], upto="ufw is active", fw="ok"),
                step("warn", "메모리 21.2%가 기준 10%를 넘어 경고가 나옵니다.", "CPU는 20%, 메모리는 10%, 디스크는 80%가 기준입니다. 경고가 떠도 서비스가 멈춘 것은 아니므로 종료하지 않습니다.",
                     [("gauges", "메모리 기준 초과")], upto="MEM threshold", res="warn", cpu=entry["cpu"], mem=entry["mem"], disk=entry["disk"]),
                step("ok", "결과를 monitor.log에 한 줄 남기고 exit 0으로 끝납니다.", "0은 정상 종료를 뜻하는 번호입니다.", [("log", "한 줄 기록"), ("exit", "정상 종료")],
                     log="ok", last=entry["line"], exit=0), cut="통계 보고서 생략"),
        command(UBUNTU, "sudo scripts/monitor.sh ; echo exit=$?", bad, "12a-monitor-fail.txt",
                step("input", "앱을 Ctrl+C로 끄고 다시 실행합니다.", "장애 상황을 일부러 만든 것입니다.", [("flow", "다시 점검")], **IDLE),
                step("fail", "프로세스를 찾지 못했습니다.", "[FAIL]을 출력하고 실패 이유를 monitor.error.log에 적습니다.", [("proc", "프로세스 없음")], proc="fail"),
                step("fail", "뒤 단계로 가지 않고 바로 exit 1로 끝납니다.", "0이 아닌 번호는 실패를 뜻합니다. 다른 프로그램이나 알림 도구가 이 번호로 장애를 알아챕니다.",
                     [("exit", "장애 종료")], port="skip", fw="skip", res="skip", log="skip", exit=1)))


def log_rows(*names):
    return [parse_log(line) for line in names]


def format_chapter():
    first = pick("13-monitor-log.txt", "[2026-11-19 13:34:36]", "[2026-11-19 13:36:24]")
    later = pick("16-report.txt", "[2026-11-19 15:27:02]", "[2026-11-19 15:28:02]", "[2026-11-19 15:33:03]")
    a, b = log_rows(*first), log_rows(*later)
    return chapter(
        "1-6", "같은 형식으로 쌓이는 로그", "monitor.sh가 실행될 때마다 한 줄씩 덧붙입니다.", "log", {"rows": [], "hot": [], "part": "", "count": None, "clock": "", "job": False},
        command(UBUNTU, "sudo tail -n 20 /var/log/agent-app/monitor.log", first, "13-monitor-log.txt",
                step("input", "로그 파일의 마지막 줄들을 봅니다.", "monitor.sh를 두 번 실행한 뒤라서 두 줄이 있습니다.", [("rows", "두 줄")], upto="13:36:24", rows=a),
                step("ok", "맨 앞에는 날짜와 시각이 옵니다.", "언제 일어난 일인지 알아야 장애 전후를 비교할 수 있습니다.", [("rows", "날짜와 시각")], part="time"),
                step("ok", "그다음은 PID, CPU, 메모리, 디스크입니다.", "이름:값 형태로 고정했습니다. 그래서 grep이나 awk로 통계를 내기 쉽습니다.", [("rows", "이름:값 형식")], part="values")),
        command(UBUNTU, "sudo tail -n 3 /var/log/agent-app/monitor.log", later, "16-report.txt",
                step("ok", "약 2시간 뒤에도 같은 형식으로 쌓여 있습니다.", ">>로 덧붙이므로 앞의 기록이 지워지지 않습니다. >를 쓰면 매번 한 줄만 남습니다.", [("rows", "계속 누적")], rows=b, part=""),
                step("ok", "앱을 다시 켠 15:33부터 PID가 바뀐 것도 보입니다.", "로그만 보고도 앱이 언제 다시 시작됐는지 알 수 있습니다.", [("rows", "21857에서 27694로")], part="pid", hot=["15:33:03"])))


# ---------------------------------------------------------------------------
# 1-7, 1-8: cron과 회전
# ---------------------------------------------------------------------------
def cron_chapter():
    cron = pick("14-crontab.txt", "# b4-1 monitor", "* * * * *")
    grown = block("15-cron-growth.txt", "4 /var/log/agent-app/monitor.log", "[2026-11-19 13:48:02]")
    two = pick("13-monitor-log.txt", "[2026-11-19 13:34:36]", "[2026-11-19 13:36:24]")
    three = pick("15-cron-growth.txt", "[2026-11-19 13:46:02]", "[2026-11-19 13:47:02]", "[2026-11-19 13:48:02]")
    rows = log_rows(*two, *three)
    ran = pick("15-cron-growth.txt", "2026-11-19T13:46:01", "2026-11-19T13:47:01", "2026-11-19T13:48:01")
    base = {"rows": [], "hot": [], "part": "", "count": None, "clock": "", "job": False}
    return chapter(
        "1-7", "cron이 매분 자동 실행", "사람이 실행하지 않아도 로그가 저절로 늘어나는지 확인합니다.", "log", base,
        command(UBUNTU, "crontab -l -u agent-admin", cron, "14-crontab.txt",
                step("ok", "agent-admin의 예약 목록에 monitor.sh가 있습니다.", "별표 다섯 개는 매분 실행한다는 뜻입니다. 순서대로 분, 시, 일, 월, 요일입니다.", [("job", "매분 실행")], job=True),
                step("ok", "실행하기 전에 환경 변수 파일을 먼저 읽습니다.", "cron은 로그인할 때 적용되는 환경 변수를 받지 못합니다. 그래서 명령 앞에서 직접 읽어 줍니다.", [("job", "환경 변수 먼저")])),
        command(UBUNTU, "grep CRON /var/log/syslog | tail -n 10", ran, "15-cron-growth.txt",
                step("ok", "시스템 기록에 1분 간격의 실행이 남아 있습니다.", "13:46, 13:47, 13:48에 agent-admin이 실행했습니다.", [("job", "매분 01초에 실행")], clock="13:46")),
        command(UBUNTU, "sudo wc -l /var/log/agent-app/monitor.log; date; sleep 65; date; sudo wc -l /var/log/agent-app/monitor.log", [line for line in grown if line], "15-cron-growth.txt",
                step("input", "지금 로그는 4줄입니다. 65초를 기다립니다.", "1분보다 조금 길게 기다리면 cron이 적어도 한 번은 실행됩니다.", [("count", "4줄")], upto="01:47:44", rows=rows[:4], count=4, clock="13:47:44"),
                step("ok", "아무것도 하지 않았는데 5줄이 됐습니다.", "13:48:02에 cron이 monitor.sh를 실행해 한 줄을 덧붙였습니다.", [("count", "4줄에서 5줄"), ("rows", "새로 생긴 줄")],
                     rows=rows, count=5, clock="13:48:49", hot=["13:48:02"])))


def rotated_names(nth):
    """회전 기록에서 nth번째 목록(회전 전, 회전 뒤)을 읽는다."""
    lines = block("capture/rotation.txt", "$ ls -1t", "$ wc -c" if nth == 1 else "$ cat", nth=nth)
    return [line for line in lines[1:-1] if line]


def rotation_chapter():
    before, after = rotated_names(1), rotated_names(2)
    size = pick("capture/rotation.txt", "$ wc -c", "10485760")
    run = block("capture/rotation.txt", "====== SYSTEM MONITOR", "exit=0")
    moved = next(name for name in after if name not in before)
    ls = "ls -1t /var/log/agent-app | grep '^monitor' | grep -v error"
    return chapter(
        "1-8", "10MB마다 회전, 10개까지 보관", "10MB가 된 로그를 준비하고 monitor.sh를 한 번 실행합니다.", "rotate",
        {"files": before, "full": False, "gone": "", "limit": False, "moved": ""},
        command(ADMIN, ls, before, "capture/rotation.txt",
                step("input", "현재 로그 1개와 보관본 9개가 있습니다.", "시연을 위해 컨테이너에 같은 상태를 만들었습니다. 합쳐서 최대 개수인 10개입니다.", [("files", "모두 10개")])),
        command(ADMIN, "wc -c < /var/log/agent-app/monitor.log", size[1:], "capture/rotation.txt",
                step("warn", "monitor.log가 정확히 10MB입니다.", "10 x 1024 x 1024 = 10,485,760바이트입니다. monitor.sh는 로그를 쓰기 직전에 이 크기를 확인합니다.", [("files", "기준 도달")], full=True)),
        command(ADMIN, "MONITOR_SKIP_REPORT=1 " + MONITOR_CMD, run, "capture/rotation.txt",
                step("move", "가득 찬 파일의 이름에 날짜와 시각을 붙여 옮깁니다.", "이것을 로그 회전이라고 합니다. 기존 내용은 그대로 보관됩니다.", [("files", "이름 변경")], upto="Log rotated",
                     files=[moved] + before[1:], full=False, moved=moved),
                step("fail", "보관본이 10개가 되어 가장 오래된 것을 지웁니다.", "보관본은 최신 9개만 남깁니다.", [("files", "가장 오래된 파일 삭제")], upto="Old log removed", files=[moved] + before[1:-1], gone=before[-1]),
                step("ok", "새 monitor.log를 만들어 첫 줄을 씁니다.", "현재 파일 1개와 보관본 9개, 다시 10개입니다.", [("files", "새 파일로 시작")], files=after, moved="")),
        command(ADMIN, ls, after, "capture/rotation.txt",
                step("ok", "monitor.log는 보관본까지 최대 10개, 약 100MB입니다.", "로그가 끝없이 커져 디스크를 가득 채우는 일을 막습니다.", [("files", "최대 10개")], limit=True)))


# ---------------------------------------------------------------------------
# 장애 대응, 보너스
# ---------------------------------------------------------------------------
def warning_chapter():
    out = block("sample-docker-e2e.txt", "====== SYSTEM MONITOR", "[INFO] Log appended", nth=4) + pick("sample-docker-e2e.txt", "exit=0")
    entry = {name: float(re.search(r": ([\d.]+)%", pick("sample-docker-e2e.txt", "### monitor.sh", label)[1]).group(1))
             for name, label in (("cpu", "CPU Usage"), ("mem", "MEM Usage"), ("disk", "DISK Used"))}
    return chapter(
        "3-3", "경고와 장애를 나누는 이유", "방화벽이 꺼진 컨테이너에서 monitor.sh를 실행합니다.", "monitor", IDLE,
        command("root@container:~#", "su - agent-admin -c '. /etc/profile.d/agent-env.sh; " + HOME + "/bin/monitor.sh; echo exit=$?'", out, "sample-docker-e2e.txt",
                step("ok", "프로세스와 포트는 정상입니다.", "서비스는 돌아가고 있습니다.", [("proc", "정상"), ("port", "정상")], upto="Checking port", proc="ok", port="ok", pid=4912),
                step("warn", "방화벽이 꺼져 있어 경고가 나옵니다.", "주의가 필요하지만 서비스가 멈춘 것은 아닙니다. 그래서 종료하지 않습니다.", [("fw", "경고만 출력")], upto="INACTIVE", fw="warn"),
                step("warn", "메모리도 기준을 넘었지만 계속 진행합니다.", "여기서 끝내 버리면 문제가 생긴 순간의 수치가 로그에 남지 않습니다.", [("gauges", "수치는 기록해야 합니다")], upto="MEM threshold", res="warn", **entry),
                step("ok", "경고가 두 개 있어도 기록을 마치고 exit 0입니다.", "종료 번호 1은 진짜 장애에만 씁니다. 알림이 너무 자주 울려 무시당하는 일을 막습니다.", [("log", "기록 완료"), ("exit", "정상 종료")],
                     log="ok", exit=0), cut="통계 보고서 생략"))


def port_chapter():
    ps = pick("capture/port-closed.txt", "$ pgrep")[0][2:]
    found = next(line for line in block("capture/port-closed.txt", "$ pgrep", "$ $AGENT_HOME")[1:] if line)
    pid = int(found.split()[0])
    out = block("capture/port-closed.txt", "====== SYSTEM MONITOR", "exit=1")
    tail = pick("capture/port-closed.txt", "$ tail", "[")
    return chapter(
        "4-2", "프로세스는 있는데 포트가 닫힘", "앱 이름만 같고 포트를 열지 않는 프로세스를 띄워 상황을 재현합니다.", "monitor", IDLE,
        command(ADMIN, ps, [found], "capture/port-closed.txt",
                step("input", "앱 이름으로 찾으면 프로세스가 보입니다.", "여기까지만 확인하면 정상으로 착각하기 쉽습니다.", [("proc", "겉보기에는 정상")], pid=pid)),
        command(ADMIN, MONITOR_CMD, out, "capture/port-closed.txt",
                step("ok", "프로세스 확인은 통과합니다.", "같은 이름의 프로세스가 있기 때문입니다.", [("proc", "프로세스 있음")], upto="Checking process", proc="ok"),
                step("fail", "포트 확인에서 실패합니다.", "15034 포트에서 연결을 기다리는 프로그램이 없습니다. 사용자에게는 서비스가 멈춘 것과 같습니다.", [("port", "포트 닫힘")], port="fail"),
                step("fail", "바로 exit 1로 끝납니다.", "원인은 ss -tlnp, 앱 로그, 실행 당시의 AGENT_PORT, 프로세스 상태 순으로 확인합니다. 방화벽은 LISTEN 상태와 관계가 없습니다.",
                     [("exit", "장애 종료")], fw="skip", res="skip", log="skip", exit=1)),
        command(ADMIN, tail[0][2:], tail[1:], "capture/port-closed.txt",
                step("ok", "실패 이유는 별도 파일에 남습니다.", "monitor.log의 형식을 지키려고 실패 기록은 monitor.error.log에 따로 씁니다.", [("exit", "이유는 error.log에")])))


def read_report():
    out = block("16-report.txt", "====== STATISTICS", "Data Points")
    numbers = [re.search(r": ([\d.]+)%?(?: at \S+ (\S+))?", line).groups() for line in out if ":" in line and "%" in line]
    names = ("CPU", "메모리", "디스크")
    stats = [{"name": name, "avg": float(numbers[i * 3][0]), "max": float(numbers[i * 3 + 1][0]), "maxAt": numbers[i * 3 + 1][1],
              "min": float(numbers[i * 3 + 2][0]), "minAt": numbers[i * 3 + 2][1]} for i, name in enumerate(names)]
    return out, stats, int(re.search(r"\d+", out[-1]).group())


def report_chapter():
    out, stats, samples = read_report()
    return chapter(
        "보너스 1", "로그를 요약하는 report.sh", "monitor.log 전체를 읽어 평균, 최대, 최소를 계산합니다.", "report", {"stats": [], "samples": None, "peak": False},
        command(UBUNTU, "sudo scripts/report.sh", out, "16-report.txt",
                step("input", "쌓인 로그 {}줄을 한 번에 읽습니다.".format(samples), "awk로 파일을 한 번만 훑으므로 줄이 많아도 빠릅니다.", [("samples", "표본 수")], samples=samples),
                step("ok", "CPU, 메모리, 디스크의 범위와 평균이 나옵니다.", "막대는 최소에서 최대까지이고, 세로선이 평균입니다.", [("stats", "최소, 평균, 최대")], stats=stats),
                step("ok", "최댓값이 나온 시각도 함께 보여 줍니다.", "문제가 생긴 시점을 찾을 때 이 시각부터 로그를 봅니다.", [("stats", "최댓값의 시각")], peak=True)),
        cid="b1", label="보너스 1")


def retention_chapter():
    archived = pick("sample-docker-e2e.txt", "[2026-11-20 05:03:04] [INFO] archived:")
    vm = [line for line in block("17-log-retention.txt", "[2026-11-19 15:41:15] [INFO] log retention start", "[2026-11-19 15:41:15] [INFO] log retention done")]
    start = {"stage": -1, "file": "", "days": ""}
    return chapter(
        "보너스 2", "오래된 로그를 정리하는 정책", "7일이 지나면 압축해 옮기고, 30일이 지나면 지웁니다.", "retention", start,
        command(UBUNTU, "sudo scripts/log_retention.sh", vm, "17-log-retention.txt",
                step("input", "대상이 없으면 안내만 남기고 안전하게 끝납니다.", "실습 기간이 하루라서 7일이 지난 파일이 없었습니다.", [("retention", "대상 0개")])),
        command("root@container:~#", "su - agent-admin -c '" + HOME + "/bin/log_retention.sh'", archived, "sample-docker-e2e.txt",
                step("move", "8일 전 날짜로 만든 로그로 다시 실행합니다.", "컨테이너에서 파일의 수정 날짜를 과거로 바꿔 시험했습니다.", [("retention", "7일 경과")], stage=0,
                     file="monitor.20260101_000000.log", days="8일 전"),
                step("ok", "압축해서 보관 폴더로 옮깁니다.", "gz는 압축 파일입니다. 이름 뒤에 보관한 시각을 붙여 같은 이름이 겹치지 않게 합니다.", [("retention", "압축 후 이동")], stage=1,
                     file=archived[0].rsplit("/", 1)[1], days="보관 0일째"),
                step("ok", "보관한 지 30일이 지나면 지웁니다.", "이 정리 작업도 cron에 등록해 매일 03:00에 실행합니다.", [("retention", "30일 뒤 삭제")], stage=2)),
        cid="b2", label="보너스 2")


def build():
    """프로그램 → 장 → 명령 → 단계 순서의 재생 자료"""
    programs = [
        {"name": "평가 시연", "chapters": [ssh_chapter(), firewall_chapter(), account_chapter(), boot_chapter(), monitor_chapter(),
                                       format_chapter(), cron_chapter(), rotation_chapter()]},
        {"name": "장애 대응", "chapters": [warning_chapter(), port_chapter()]},
        {"name": "보너스", "chapters": [report_chapter(), retention_chapter()]}]
    questions = read_questions()
    return {"programs": programs, "questions": questions}
