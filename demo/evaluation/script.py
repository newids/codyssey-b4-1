"""평가 항목 답변 영상의 대본과 시간표, 나레이션 음성 생성기.

    python3 demo/evaluation/script.py      # voice/ 를 다시 만든다 (pip install supertonic, ffmpeg 필요)

질문은 docs/평가항목.md에서 그대로 읽는다. 답변은 스크립트와 증빙으로 확인한 사실만 적는다.
음성 파일 이름은 읽는 문장에서 정해지므로, 대본만 고치고 음성을 만들지 않으면 timeline()이 오류를 낸다.
장면 시간은 음성 길이와 읽는 속도로 계산한다.
"""

import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "voice")
MANIFEST = os.path.join(VOICE_DIR, "clips.json")
for folder in (os.path.dirname(HERE), os.path.join(os.path.dirname(HERE), "video")):
    if folder not in sys.path:
        sys.path.insert(0, folder)

import narration  # noqa: E402
from evidence import read_questions  # noqa: E402

GROUPS = {"1": "구현 결과 확인", "2": "구현 방식 설명", "3": "원리 이해", "4": "응용과 장애 대응"}
READ_SPEED = 13.0  # 화면 글자를 1초에 읽는 수
CARD_IN, CARD_REST = 0.6, 0.9  # 질문 카드에서 말하기 전과 말한 뒤의 여유
LINE_GAP, TAIL = 0.45, 1.3  # 답변 문장 사이, 마지막 문장 뒤의 여유

MONITOR, SETUP, PROOF = "scripts/monitor.sh", "scripts/setup/", "docs/evidence/"

# 번호: (짧은 이름, 질문을 읽는 말, [(자막, 읽는 말), ...], [근거 파일, ...])
ITEMS = {
    "1-1": ("SSH 포트와 root 차단", "일 다시 일. 에스에스에이치 포트가 이만 이십이 번으로 변경되었고, 루트 원격 접속이 차단되는가?", [
        ("SSH 포트를 20022로, root 로그인을 no로 바꿨습니다.", "에스에스에이치 포트 번호를 바꾸고, 루트 로그인을 막았습니다."),
        ("먼저 백업하고, sshd -t로 문법을 검사한 뒤 재시작합니다.", "설정 파일을 백업하고, 문법을 검사한 뒤에 재시작합니다."),
        ("일반 계정은 20022번으로 들어오고, root는 거부됩니다.", "일반 계정은 새 포트로 접속되고, 루트는 거부됩니다."),
    ], [SETUP + "01-ssh-firewall.sh", PROOF + "01-sshd-config.txt", PROOF + "03a-root-denied.txt"]),
    "1-2": ("방화벽 허용 포트", "일 다시 이. 방화벽이 활성화되어 있고, 이만 이십이번과 만 오천삼십사번 포트만 허용되는가?", [
        ("UFW를 켜고, 들어오는 연결은 기본으로 막았습니다.", "유에프더블유를 켜고, 들어오는 연결은 기본으로 막았습니다."),
        ("허용한 포트는 SSH용 20022와 앱용 15034, 두 개입니다.", "허용한 포트는 접속용과 앱용, 두 개입니다."),
        ("22번 규칙은 새 포트가 열린 것을 확인한 뒤에만 지웁니다.", "이십이번 규칙은, 바뀐 포트가 열린 것을 확인한 뒤에만 지웁니다."),
        ("먼저 지우면 서버에 다시 들어올 수 없기 때문입니다.", None),
    ], [SETUP + "01-ssh-firewall.sh", PROOF + "03-firewall.txt"]),
    "1-3": ("계정과 그룹", "일 다시 삼. 운영, 개발, 테스트 계정과, 커먼, 코어 그룹이 요구사항대로 구성되어 있는가?", [
        ("agent-common에는 세 계정이 모두 들어갑니다.", "커먼 그룹에는 계정 세 개가 모두 들어갑니다."),
        ("agent-core에는 admin과 dev만 들어갑니다.", "코어 그룹에는 운영 계정과 개발 계정만 들어갑니다."),
        ("그래서 test는 공유 폴더에 쓸 수 있지만, 키와 로그는 열지 못합니다.", "그래서 테스트 계정은 공유 폴더에 쓸 수 있지만, 키와 로그는 열지 못합니다."),
    ], [SETUP + "02-users-groups-dirs.sh", PROOF + "04-users-groups.txt", PROOF + "07-permission-test.txt"]),
    "1-4": ("앱 부팅 5단계", "일 다시 사. 앱이 부트 시퀀스 다섯 단계를 통과하고, 에이전트 레디가 출력되는가?", [
        ("앱은 계정, 환경 변수, 키 파일, 포트, 로그 권한을 차례로 검사합니다.", "앱은 계정, 환경 변수, 키 파일, 포트, 로그 권한을 차례로 검사합니다."),
        ("다섯 단계가 모두 OK로 끝나고 Agent READY가 나왔습니다.", "다섯 단계를 모두 통과하고, 에이전트 레디가 나왔습니다."),
        ("미션 문서의 키 이름과 달리, 앱은 secret.key를 찾습니다.", "미션 문서의 키 이름과 달리, 앱은 시크릿 키 파일을 찾습니다."),
        ("앱에 맞춰 secret.key를 만들었고, 15034 포트가 LISTEN 상태입니다.", "그래서 앱에 맞춰 파일을 만들었고, 포트도 열려 있습니다."),
    ], [SETUP + "03-env-keyfile.sh", PROOF + "09a-app-boot.txt", PROOF + "09-keyfile.txt", PROOF + "10-app-listen.txt"]),
    "1-5": ("비정상이면 exit 1", "일 다시 오. 모니터 스크립트가 프로세스와 포트 상태를 점검하고, 비정상 상태에서 실패 코드 일로 끝나는가?", [
        ("앱 프로세스를 먼저 찾고, 그다음 15034 포트를 확인합니다.", "앱의 프로세스를 먼저 찾고, 그다음 포트를 확인합니다."),
        ("둘 중 하나라도 실패하면 바로 exit 1로 끝납니다.", "둘 중 하나라도 실패하면, 바로 실패 코드 일로 끝납니다."),
        ("실패 이유는 monitor.log가 아니라 monitor.error.log에 남습니다.", "실패 이유는 모니터 로그가 아니라, 에러 로그에 따로 남습니다."),
    ], [MONITOR, PROOF + "12a-monitor-fail.txt", "demo/capture/port-closed.txt"]),
    "1-6": ("로그 형식과 누적", "일 다시 육. 모니터 로그가 지정 포맷으로 누적 기록되는가?", [
        ("한 번 실행할 때마다 한 줄이 추가됩니다.", None),
        ("시각, PID, CPU, 메모리, 디스크 사용률이 늘 같은 순서로 들어갑니다.", "시각, 프로세스 번호, 씨피유, 메모리, 디스크 사용률이 늘 같은 순서로 들어갑니다."),
        ("이어 쓰기 때문에 이전 기록은 지워지지 않습니다.", None),
    ], [MONITOR, PROOF + "13-monitor-log.txt", PROOF + "15-cron-growth.txt"]),
    "1-7": ("cron 매분 실행", "일 다시 칠. 크론의 매분 실행으로, 모니터 로그가 자동 증가하는가?", [
        ("agent-admin의 crontab에 매분 실행으로 등록했습니다.", "운영 계정의 크론탭에, 매분 실행으로 등록했습니다."),
        ("cron은 로그인 환경을 물려받지 않아 환경 변수 파일부터 읽습니다.", "크론은 로그인 환경을 물려받지 않아서, 환경 변수 파일부터 읽습니다."),
        ("65초를 기다리자 monitor.log가 4줄에서 5줄로 늘었습니다.", "육십오 초를 기다리자, 네 줄이던 로그가 다섯 줄로 늘었습니다."),
    ], [SETUP + "05-cron.sh", PROOF + "14-crontab.txt", PROOF + "15-cron-growth.txt"]),
    "1-8": ("로그 용량 관리", "일 다시 팔. 모니터 로그의 용량 관리가 설정되어 있고, 동작을 설명할 수 있는가?", [
        ("monitor.sh가 로그를 쓰기 직전에 파일 크기를 잽니다.", "모니터 스크립트가 로그를 쓰기 직전에 파일 크기를 잽니다."),
        ("10MB 이상이면 이름에 날짜와 시각을 붙여 옮기고, 새 파일에 씁니다.", "십 메가바이트 이상이면, 이름에 날짜와 시각을 붙여 옮기고 새 파일에 씁니다."),
        ("옮긴 파일은 최신 9개만 남겨, 현재 파일까지 최대 10개입니다.", "옮긴 파일은 최신 아홉 개만 남겨서, 현재 파일까지 최대 열 개입니다."),
    ], [MONITOR, "demo/capture/rotation.txt"]),
    "2-1": ("프로세스와 포트 명령", "이 다시 일. 프로세스 식별과 포트 확인에 사용한 명령과, 선택 이유를 설명할 수 있는가?", [
        ("프로세스는 pgrep -f로 명령줄 전체에서 앱 이름을 찾습니다.", "프로세스는 피그렙으로, 명령줄 전체에서 앱 이름을 찾습니다."),
        ("자기 자신은 빼고, 앱 포트를 열고 있는 PID를 먼저 고릅니다.", "자기 자신은 빼고, 실제로 포트를 열고 있는 프로세스를 먼저 고릅니다."),
        ("포트는 ss로 LISTEN 목록을 뽑아 주소 칸의 끝자리를 비교합니다.", "포트는 에스에스 명령으로 대기 중인 목록을 뽑아, 주소의 끝자리를 비교합니다."),
        ("ss가 없으면 netstat, 그것도 없으면 /dev/tcp로 확인합니다.", "이 명령이 없으면 넷스탯, 그것도 없으면 직접 연결해 확인합니다."),
    ], [MONITOR, PROOF + "10-app-listen.txt"]),
    "2-2": ("수집 방식과 로그 형식", "이 다시 이. 씨피유, 메모리, 디스크 값을 어떻게 추출했고, 로그 포맷을 왜 그 형태로 고정했는지 설명할 수 있는가?", [
        ("CPU는 /proc/stat을 1초 간격으로 두 번 읽어 차이로 계산합니다.", "씨피유는 누적값을 일 초 간격으로 두 번 읽어, 그 차이로 계산합니다."),
        ("메모리는 MemAvailable로, 디스크는 df -P의 사용률 칸으로 구합니다.", "메모리는 사용할 수 있는 양으로, 디스크는 디에프의 사용률 칸으로 구합니다."),
        ("모두 출력 모양이 일정해서 awk로 안정적으로 뽑을 수 있습니다.", "모두 출력 모양이 일정해서, 안정적으로 뽑을 수 있습니다."),
        ("로그는 한 줄 키:값으로 고정해 report.sh가 바로 통계를 냅니다.", "로그는 한 줄로 고정해서, 리포트 스크립트가 바로 통계를 냅니다."),
    ], [MONITOR, "scripts/report.sh", PROOF + "12-monitor-run.txt", PROOF + "16-report.txt"]),
    "2-3": ("소유자와 실행자", "이 다시 삼. 소유자와 실행자의 권한 정책을 어떻게 만족시켰는지 설명할 수 있는가?", [
        ("소유자는 agent-dev, 그룹은 agent-core, 권한은 750입니다.", "소유자는 개발 계정, 그룹은 코어, 권한은 칠백오십입니다."),
        ("dev는 고칠 수 있고, admin은 그룹 권한으로 읽고 실행만 합니다.", "개발 계정은 고칠 수 있고, 운영 계정은 그룹 권한으로 읽고 실행만 합니다."),
        ("core에 없는 test는 읽지도 실행하지도 못합니다.", "코어에 없는 테스트 계정은, 읽지도 실행하지도 못합니다."),
        ("cron도 agent-admin으로 돌기 때문에 같은 권한을 따릅니다.", "크론도 운영 계정으로 돌기 때문에, 같은 권한을 따릅니다."),
    ], [SETUP + "04-install-scripts.sh", PROOF + "11-monitor-script.txt", PROOF + "14-crontab.txt"]),
    "2-4": ("로그 회전 구현", "이 다시 사. 용량 기반 로그 관리를 어떤 방식으로 구현했는지 설명할 수 있는가?", [
        ("logrotate 대신 monitor.sh 안의 함수로 구현했습니다.", "로그로테이트 대신, 모니터 스크립트 안의 함수로 구현했습니다."),
        ("logrotate는 보통 하루 한 번 돌지만, 이 함수는 매분 크기를 봅니다.", "로그로테이트는 보통 하루 한 번 돌지만, 이 함수는 매분 크기를 봅니다."),
        ("wc로 재고, mv로 옮기고, ls로 정렬해 10번째부터 지웁니다.", "크기를 재고, 이름을 바꾸고, 최신순으로 정렬해 열 번째부터 지웁니다."),
        ("flock으로 잠가, 수동 실행과 cron이 동시에 회전하지 않게 했습니다.", "잠금을 걸어서, 수동 실행과 크론이 동시에 회전하지 않게 했습니다."),
    ], [MONITOR]),
    "3-1": ("SSH 보안과 위협 모델", "삼 다시 일. 포트 변경과 루트 접속 차단이 왜 보안에 효과적인지, 위협 모델 관점에서 설명할 수 있는가?", [
        ("가장 흔한 위협은 22번 포트에 비밀번호를 넣어 보는 자동화 봇입니다.", "가장 흔한 위협은, 이십이번 포트에 비밀번호를 넣어 보는 자동 프로그램입니다."),
        ("포트를 바꾸면 이런 시도가 줄지만, 포트 스캔까지 막지는 못합니다.", None),
        ("root는 이름이 알려져 있어, 비밀번호만 뚫리면 서버 전체를 잃습니다.", "루트는 이름이 알려져 있어서, 비밀번호만 뚫리면 서버 전체를 잃습니다."),
        ("root를 막으면 계정 이름과 sudo 권한까지 따로 뚫어야 합니다.", "루트를 막으면, 계정 이름과 관리자 권한까지 따로 뚫어야 합니다."),
    ], [SETUP + "01-ssh-firewall.sh", PROOF + "03a-root-denied.txt", "docs/qa/문제와-답변.md"]),
    "3-2": ("최소 권한 원칙", "삼 다시 이. 키 폴더와 로그 디렉토리를 코어 그룹으로 제한한 이유를, 최소 권한 원칙으로 설명할 수 있는가?", [
        ("최소 권한 원칙은 맡은 일에 꼭 필요한 권한만 주는 것입니다.", None),
        ("키와 로그가 필요한 계정은 운영하는 admin과 개발하는 dev뿐입니다.", "키와 로그가 필요한 계정은, 운영 계정과 개발 계정뿐입니다."),
        ("그래서 test가 뚫려도 키와 로그까지 피해가 번지지 않습니다.", "그래서 테스트 계정이 뚫려도, 키와 로그까지 피해가 번지지 않습니다."),
        ("setgid와 기본 ACL로 새로 생기는 파일도 같은 제한을 물려받습니다.", "폴더에 기본 권한을 걸어서, 새로 생기는 파일도 같은 제한을 물려받습니다."),
    ], [SETUP + "02-users-groups-dirs.sh", PROOF + "06-acl.txt", PROOF + "07-permission-test.txt"]),
    "3-3": ("경고와 장애의 분리", "삼 다시 삼. 경고는 출력하지만 종료하지 않는 항목을 분리한, 운영상의 이유를 설명할 수 있는가?", [
        ("프로세스나 포트가 죽은 것은 서비스가 멈춘 장애라서 exit 1입니다.", "프로세스나 포트가 죽은 것은, 서비스가 멈춘 장애라서 바로 끝냅니다."),
        ("방화벽 비활성이나 임계값 초과는, 돌아가지만 주의할 상태입니다.", "방화벽이 꺼졌거나 기준값을 넘은 것은, 돌아가지만 주의할 상태입니다."),
        ("이때 종료하면 정작 문제가 생긴 순간의 수치가 남지 않습니다.", None),
        ("그래서 경고만 출력하고, 기록까지 마친 뒤 exit 0으로 끝냅니다.", "그래서 경고만 출력하고, 기록까지 마친 뒤 정상 종료합니다."),
    ], [MONITOR, PROOF + "12-monitor-run.txt", PROOF + "12a-monitor-fail.txt"]),
    "3-4": ("> 와 >> 의 차이", "삼 다시 사. 꺾쇠 하나와 꺾쇠 두 개의 차이를 설명하고, 로그 누적에 두 개가 필요한 이유를 설명할 수 있는가?", [
        (">는 파일을 비우고 처음부터 새로 씁니다.", "꺾쇠 하나는, 파일을 비우고 처음부터 새로 씁니다."),
        (">>는 기존 내용을 두고 맨 끝에 덧붙입니다.", "꺾쇠 두 개는, 기존 내용을 두고 맨 끝에 덧붙입니다."),
        ("매분 >로 쓰면 언제 열어 봐도 마지막 한 줄뿐입니다.", "매분 하나로 쓰면, 언제 열어 봐도 마지막 한 줄뿐입니다."),
        ("그래서 >>로 쌓고, 크기는 10MB 회전으로 관리합니다.", "그래서 두 개로 쌓고, 크기는 회전으로 관리합니다."),
    ], [MONITOR, PROOF + "13-monitor-log.txt"]),
    "4-1": ("웹 서버로 바꾼다면", "사 다시 일. 모니터링 대상이 웹 서버로 바뀐다면, 모니터 스크립트에서 바꿔야 할 핵심 포인트를 설명할 수 있는가?", [
        ("프로세스 이름과 로그 경로는 환경 변수로 바꿀 수 있습니다.", None),
        ("포트 변수는 하나라서, 80과 443을 함께 보려면 검사를 늘려야 합니다.", "포트 변수는 하나라서, 두 포트를 함께 보려면 검사를 늘려야 합니다."),
        ("임계값은 스크립트 안의 상수이니, 평소 부하에 맞춰 직접 고칩니다.", "기준값은 스크립트 안에 고정돼 있으니, 평소 부하에 맞춰 직접 고칩니다."),
        ("curl로 HTTP 200까지 확인하면 응답이 멈춘 상태도 잡을 수 있습니다.", "웹 응답까지 확인하면, 응답이 멈춘 상태도 잡을 수 있습니다."),
    ], [MONITOR, "docs/평가항목.md"]),
    "4-2": ("포트가 안 열릴 때", "사 다시 이. 프로세스는 살아 있는데 포트가 안 열리는 상황을 발견했다면, 원인 후보와 확인 순서를 설명할 수 있는가?", [
        ("이 상황에서 monitor.sh는 포트 검사에 실패하고 exit 1을 냅니다.", "이 상황에서 모니터 스크립트는, 포트 검사에서 멈추고, 실패 코드 일로 끝납니다."),
        ("초기화 지연, 포트 선점, 잘못된 포트 값, 권한 오류를 의심합니다.", None),
        ("포트, 앱 로그, 환경 변수, 프로세스 상태 순서로 확인합니다.", None),
        ("방화벽은 LISTEN 상태를 바꾸지 않으니 앱 쪽에서 찾습니다.", "방화벽은 포트가 열린 상태를 바꾸지 않으니, 앱 쪽에서 찾습니다."),
    ], [MONITOR, "demo/capture/port-closed.txt", "docs/평가항목.md"]),
    "4-3": ("디스크가 찰 위험", "사 다시 삼. 로그가 급증해 디스크가 가득 찰 위험이 있다면, 운영자가 취할 단기와 중기 대응을 설명할 수 있는가?", [
        ("단기로는 df와 du로 커진 파일을 찾고, 급증한 원인을 멈춥니다.", "단기로는, 커진 파일부터 찾고 급증한 원인을 멈춥니다."),
        ("쓰고 있는 로그는 rm이 아니라 truncate로 비워야 공간이 돌아옵니다.", "쓰고 있는 로그는, 지우지 말고 내용을 비워야 공간이 돌아옵니다."),
        ("중기로는 7일 지난 로그를 압축하고, 30일 지난 압축본을 지웁니다.", "중기로는 칠 일이 지난 로그를 압축하고, 삼십 일이 지난 압축본을 지웁니다."),
        ("80% 경고는 구현했고, 알림 연결과 별도 파티션은 앞으로 할 일입니다.", "팔십 퍼센트 경고는 구현했고, 알림 연결과 별도 파티션은 앞으로 할 일입니다."),
    ], ["scripts/log_retention.sh", MONITOR, SETUP + "05-cron.sh", PROOF + "17-log-retention.txt"]),
}
INTRO = [("평가 항목 19개에 실제 코드와 실행 기록으로 답합니다.", "비 사 다시 일 평가 항목 열아홉 개에, 실제 코드와 실행 기록으로 답합니다.")]
OUTRO = [("답변의 근거는 모두 저장소에서 확인할 수 있습니다.", None)]


def voices(lines):
    return [spoken or shown for shown, spoken in lines]


def spoken():
    """음성으로 만들 문장 전체"""
    return [*voices(INTRO), *(text for _, question, lines, _ in ITEMS.values() for text in (question, *voices(lines))), *voices(OUTRO)]


def clip_name(text):
    key = "{}|{}|{}".format(narration.VOICE, narration.SPEED, text)
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:12] + ".ogg"


def load_clips():
    if not os.path.exists(MANIFEST):
        return {}
    with open(MANIFEST, encoding="utf-8") as fh:
        return json.load(fh)["clips"]


def seconds_of(clips, text):
    name = clip_name(text)
    if name not in clips or not os.path.exists(os.path.join(VOICE_DIR, name)):
        raise ValueError("대본과 음성이 다릅니다. python3 demo/evaluation/script.py 를 다시 실행하세요: " + text)
    return clips[name]["seconds"]


def schedule(lines, clips, start):
    """답변 문장을 순서대로 놓는다. 말하는 시간과 읽는 시간 가운데 긴 쪽을 쓴다."""
    placed, at = [], start
    for (shown, _), voice in zip(lines, voices(lines)):
        length = seconds_of(clips, voice)
        placed.append({"at": round(at, 3), "text": shown, "voice": clip_name(voice), "seconds": length})
        at += max(length, len(shown) / READ_SPEED) + LINE_GAP
    return placed, at


def timeline(clips=None):
    """장면 목록: id, name, group, question, basis, start(전체 기준), q(답변이 시작되는 시각), dur, ask(질문 음성), lines"""
    clips = load_clips() if clips is None else clips
    questions, scenes, start = read_questions(), [], 0.0
    if list(questions) != list(ITEMS):
        raise ValueError("docs/평가항목.md의 항목과 대본의 항목이 다릅니다.")

    def add(scene, lines, first, tail):
        nonlocal start
        placed, end = schedule(lines, clips, first)
        scenes.append({**scene, "start": round(start, 3), "dur": round(end + tail, 3), "lines": placed})
        start += scenes[-1]["dur"]

    blank = {"group": "", "question": "", "basis": [], "q": 0, "ask": None}
    add({**blank, "id": "intro", "name": "소개"}, INTRO, 1.0, 2.6)
    for number, (name, ask, lines, basis) in ITEMS.items():
        question, length = questions[number]["q"], seconds_of(clips, ask)
        q = round(CARD_IN + max(length, len(question) / READ_SPEED) + CARD_REST, 3)
        add({"id": number, "name": name, "group": GROUPS[number[0]], "question": question, "basis": basis, "q": q,
             "ask": {"at": CARD_IN, "voice": clip_name(ask), "seconds": length}}, lines, q + 0.35, TAIL)
    add({**blank, "id": "outro", "name": "마무리"}, OUTRO, 0.8, 4.4)
    return scenes


def placed_voices(scenes):
    """소리를 섞을 때 쓰는 [(전체 기준 시각, {file, seconds}), ...]"""
    return [(scene["start"] + clip["at"], {"file": os.path.join(VOICE_DIR, clip["voice"]), "seconds": clip["seconds"]})
            for scene in scenes for clip in ([scene["ask"]] if scene["ask"] else []) + scene["lines"]]


def main():
    """새 문장의 음성만 만들고, 대본에서 빠진 음성은 지운다."""
    from supertonic import TTS
    os.makedirs(VOICE_DIR, exist_ok=True)
    old, clips = load_clips(), {}
    tts = TTS(model_dir=os.environ.get("SUPERTONIC_MODEL_DIR"))
    style = tts.get_voice_style(narration.VOICE)
    for text in spoken():
        name = clip_name(text)
        path = os.path.join(VOICE_DIR, name)
        clips[name] = old[name] if name in old and os.path.exists(path) else {
            "text": text, "seconds": narration.synthesize(tts, style, text, path)}
    for name in set(old) - set(clips):
        if os.path.exists(os.path.join(VOICE_DIR, name)):
            os.remove(os.path.join(VOICE_DIR, name))
    with open(MANIFEST, "w", encoding="utf-8") as fh:
        json.dump({"model": "supertonic-3", "voice": narration.VOICE, "speed": narration.SPEED, "clips": clips}, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print("{}개, {:.1f}초, 영상 {:.1f}초".format(len(clips), sum(c["seconds"] for c in clips.values()), sum(s["dur"] for s in timeline())))


if __name__ == "__main__":
    sys.exit(main())
