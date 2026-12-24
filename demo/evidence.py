"""증빙 원본(docs/evidence, demo/capture)과 평가 문서를 읽는다.

재생기와 모션 그래픽에 나오는 명령 출력은 모두 이 모듈을 거친다.
찾는 줄이 원본에 없으면 바로 실패하므로, 지어낸 출력이 화면에 들어갈 수 없다.
"""

import os
import re

DEMO = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(DEMO)
QUESTIONS = os.path.join(ROOT, "docs", "평가항목.md")
LOG_LINE = re.compile(r"^\[(\S+) (\S+)\] PID:(\d+) CPU:([\d.]+)% MEM:([\d.]+)% DISK_USED:(\d+)%$")


class EvidenceError(ValueError):
    """증빙 원본에서 필요한 줄을 찾지 못했다."""


def path_of(name):
    """'capture/...'는 컨테이너 기록, 나머지는 VM 증빙이다."""
    folder = DEMO if name.startswith("capture/") else os.path.join(ROOT, "docs", "evidence")
    return os.path.join(folder, name)


def read_lines(name):
    with open(path_of(name), encoding="utf-8") as fh:
        return [line.rstrip() for line in fh.read().split("\n")]


def pick(name, *wanted):
    """원본에서 wanted로 시작하는 줄을 순서대로 하나씩 찾는다(앞쪽 공백은 무시)."""
    lines, found, at = read_lines(name), [], 0
    for text in wanted:
        hit = next((i for i in range(at, len(lines)) if lines[i].strip().startswith(text)), None)
        if hit is None:
            raise EvidenceError("{}에 '{}'(으)로 시작하는 줄이 없습니다.".format(name, text))
        found.append(lines[hit])
        at = hit + 1
    return found


def block(name, first, last, nth=1):
    """first로 시작하는 nth번째 줄부터 last로 시작하는 줄까지 그대로 가져온다."""
    lines = read_lines(name)
    starts = [i for i, line in enumerate(lines) if line.strip().startswith(first)]
    if len(starts) < nth:
        raise EvidenceError("{}에 '{}'(으)로 시작하는 줄이 {}개보다 적습니다.".format(name, first, nth))
    start = starts[nth - 1]
    end = next((i for i in range(start, len(lines)) if lines[i].strip().startswith(last)), None)
    if end is None:
        raise EvidenceError("{}에 '{}'(으)로 시작하는 줄이 없습니다.".format(name, last))
    return lines[start:end + 1]


def parse_log(line):
    """monitor.log 한 줄을 읽는다."""
    match = LOG_LINE.match(line.strip())
    if not match:
        raise EvidenceError("monitor.log 형식이 아닙니다: " + line)
    date, time, pid, cpu, mem, disk = match.groups()
    return {"line": line.strip(), "date": date, "time": time, "pid": int(pid),
            "cpu": float(cpu), "mem": float(mem), "disk": int(disk)}


def read_questions():
    """평가항목.md의 질문, 답안, 확인 명령을 {번호: {...}}로 읽는다."""
    with open(QUESTIONS, encoding="utf-8") as fh:
        parts = re.split(r"^### (\d-\d)\. ", fh.read(), flags=re.M)[1:]
    result = {}
    for number, body in zip(parts[::2], parts[1::2]):
        title, _, rest = body.partition("\n")
        rest = re.split(r"^(?:---|## )", rest, flags=re.M)[0]
        answer, _, check = rest.partition("\n확인: ")
        result = {**result, number: {"q": title.strip(), "a": answer.strip().split("\n"), "check": check.strip()}}
    return result
