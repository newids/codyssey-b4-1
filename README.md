# codyssey-b4-1 — 컴퓨터가 알아서 자기 상태를 점검하게 만들기

Ubuntu 26.04 LTS 서버(실습: UTM VM, 26.04.1 live server arm64)에 **SSH 포트 변경·Root 차단 → UFW 최소 허용 → 역할 기반 계정/그룹/ACL → 환경 변수 고정 → 제공 앱 실행 → monitor.sh 관제 → cron 매분 자동화 → 로그 보존** 을 구축하는 미션 제출물이다.

## 제출물

| # | 결과물 | 경로 |
|---|---|---|
| 1 | 요구사항 수행 내역서 | [`docs/수행-내역서.md`](docs/수행-내역서.md) (증빙 원본: `docs/evidence/`, 캡처: `docs/screenshots/`) |
| 2 | monitor.sh 소스코드 | [`scripts/monitor.sh`](scripts/monitor.sh) |
| 보너스 1 | report.sh | [`scripts/report.sh`](scripts/report.sh) |
| 보너스 2 | 로그 보존 정책 | [`scripts/log_retention.sh`](scripts/log_retention.sh) |

## 문서

| 문서 | 내용 |
|---|---|
| [`docs/guide/00-수행-가이드.md`](docs/guide/00-수행-가이드.md) | 단계별 절차(수동 명령 + 스크립트), 각 단계의 증빙 목록 |
| [`docs/guide/01-평가-대비-체크리스트.md`](docs/guide/01-평가-대비-체크리스트.md) | 요구사항 ↔ 증빙 파일 매핑 |
| [`docs/guide/02-보너스-가이드.md`](docs/guide/02-보너스-가이드.md) | report.sh, 로그 보존 정책, logrotate 대안 |
| [`docs/guide/03-트러블슈팅.md`](docs/guide/03-트러블슈팅.md) | 12가지 흔한 문제의 증상·원인·조치 |
| [`docs/qa/문제와-답변.md`](docs/qa/문제와-답변.md) | 과제 목표 6문항 + 심화·오개념·시나리오 Q&A |

## 빠른 실행 (Ubuntu 26.04, root)

```bash
sudo scripts/setup/01-ssh-firewall.sh        # SSH 20022, PermitRootLogin no, UFW 20022/15034
sudo scripts/setup/02-users-groups-dirs.sh   # 계정/그룹/디렉토리/ACL
sudo scripts/setup/03-env-keyfile.sh         # /etc/profile.d/agent-env.sh, api_keys/secret.key
sudo scripts/setup/04-install-scripts.sh     # $AGENT_HOME/bin/{monitor,report,log_retention}.sh (agent-dev:agent-core 750)
# 제공 앱(agent-app.zip)을 저장소의 agent-app/ 에 풀어 두면, 호스트 아키텍처(uname -m)에 맞는 버전만 $AGENT_HOME 에 배치
sudo scripts/setup/install-app.sh            # x86_64 → agent-app-linux-x86, aarch64 → agent-app-linux-arm64
# agent-admin 으로 실행 (별도 터미널, Ctrl+C 로 종료). 실행할 버전도 아키텍처를 보고 자동 선택
sudo su - agent-admin -c 'bash ~/codyssey-b4-1/scripts/setup/run-app.sh'
sudo scripts/setup/05-cron.sh                # agent-admin crontab: monitor 매분, log_retention 매일 03:00
sudo scripts/setup/collect-evidence.sh       # docs/evidence/01~17-*.txt 생성 (약 70초)
```

## 테스트

```bash
bash tests/run_all.sh                    # 단위 테스트 (macOS/Linux, root 불필요)
bash tests/integration/docker-e2e.sh     # Ubuntu 26.04 컨테이너 E2E (설정→앱→monitor→cron→증빙)
```

## 시연

평가 때 쓰는 화면입니다. 제출물(Bash 스크립트)과는 별개이며, Python은 화면 파일을 만들 때만 씁니다.
웹 글꼴을 인터넷에서 받아 오고, 연결이 없으면 시스템 글꼴로 표시합니다.

### 재생기

[웹에서 바로 보기](https://newids.github.io/codyssey-b4-1/)

`demo/player/index.html`을 브라우저로 열면 평가 항목 1-1~1-8이 명령 하나씩 자동으로 재생됩니다.
왼쪽은 실제 터미널 출력, 오른쪽은 그때 서버에서 바뀐 상태입니다. 위쪽 단추로 장애 대응과 보너스 시연을 고릅니다.
주소 끝에 `#q1-5`처럼 붙이면 그 항목부터 열립니다.

| 조작 | 동작 |
| --- | --- |
| Space | 재생 / 일시 정지 |
| ← → | 이전 / 다음 단계 |
| Enter | 다음 명령 (`명령마다 멈춤`을 켜면 명령이 끝날 때마다 멈춤) |
| A | 평가 항목의 답안 보기 (`docs/평가항목.md`의 내용) |

### 모션 그래픽

`demo/video/index.html`은 [수행 가이드](docs/guide/00-수행-가이드.md)의 다섯 단계와 결과를 2분 39초로 보여 줍니다.
Space로 재생하거나 멈추고, ← →로 장면을 옮깁니다. [웹에서 바로 보기](https://newids.github.io/codyssey-b4-1/video/)

영상은 [`walkthrough.mp4`](https://newids.github.io/codyssey-b4-1/video/walkthrough.mp4)입니다. 용량이 커서 저장소에 넣지 않습니다.
`main`에 푸시하면 GitHub Actions(`.github/workflows/pages.yml`)가 녹화해 GitHub Pages에 배포하고, 내용이 그대로면 전에 녹화한 영상을 씁니다.

소리는 `walkthrough.mp4`에만 들어 있습니다. `demo/video/index.html`은 소리를 내지 않습니다.

- **배경 음악과 효과음**: 외부 음원 없이 `sound.py`가 합성합니다. 효과음 시각은 `cues.js`가 화면 연출과 같은 값에서 계산합니다.
- **나레이션**: 공개 모델 [Supertonic 3](https://huggingface.co/Supertone/supertonic-3)(OpenRAIL-M)으로 만든 **AI 음성**입니다. 대본은 `narration.py`에 있습니다.

### 평가 항목 답변 영상

[웹에서 바로 보기](https://newids.github.io/codyssey-b4-1/evaluation/), 영상 파일은 [`evaluation.mp4`](https://newids.github.io/codyssey-b4-1/evaluation/evaluation.mp4)

`docs/평가항목.md`의 질문 19개를 하나씩 보여 주고, 실제 스크립트와 실행 기록으로 답합니다(약 8분 40초, 한국어 AI 나레이션).
`demo/evaluation/index.html`은 영상 플레이어입니다. 질문별로 이동하고 답변을 글로 읽을 수 있으며, 주소 끝에 `#2-3`처럼 붙이면 그 질문부터 시작합니다.
질문은 원본 문서에서 그대로 읽고, 화면의 기록과 코드는 `docs/evidence`, `demo/capture`, `scripts`에서 가져옵니다. 예시, 개념 그림, 변경 계획에는 따로 표시를 붙였습니다.
`evaluation.mp4`도 저장소에 넣지 않으며, `walkthrough.mp4`와 같은 방식으로 배포할 때 녹화합니다.

### 출처와 다시 만들기

화면의 출력과 측정값은 `docs/evidence`의 원본에서 읽습니다. 원본에 없는 줄이 있으면 파일을 만들 때 오류가 납니다.
포트 장애(4-2)와 로그 회전(1-8)은 `demo/capture/capture.sh`가 Ubuntu 컨테이너에서 제출한 `monitor.sh`를 실행해 기록했고, 재생기에 `컨테이너 기록`으로 표시합니다.

```bash
python3 demo/player/build_player.py     # 재생기 (index.html)
python3 demo/video/build_guide.py       # 모션 그래픽 (index.html)
python3 demo/video/record_guide.py      # 영상 (walkthrough.mp4), 내 컴퓨터에서 확인할 때만. Playwright, numpy, ffmpeg 필요, --audio를 붙이면 소리만 교체
python3 demo/video/narration.py         # 나레이션 음성 (voice/), 대본을 고쳤을 때만, supertonic 필요
python3 demo/evaluation/build_evaluation.py   # 평가 항목 답변 화면 (stage.html, index.html)
python3 demo/evaluation/record_evaluation.py  # 평가 항목 답변 영상 (evaluation.mp4)
python3 demo/evaluation/script.py             # 평가 항목 답변 음성 (voice/), 대본을 고쳤을 때만
bash demo/capture/capture.sh            # 컨테이너 기록, Docker 필요
```

장면 연출은 [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)(Apache-2.0)의 레시피 문서를 참고해 `demo/video/`에 새로 구현했습니다.

| 장면 | 참고한 레시피 |
| --- | --- |
| 소개 | typewriter-moves |
| Step 2 계정과 권한 | element-body-moves |
| Step 3 앱 실행 | glass-pill-dictation-typing |
| 둘러보기 | graze-face-tour |
| Step 5 cron | list-stack-press |
| 연결 | integration-hub-map |
| 요약 | word-relay-filmstrip |
| 완성 | vertical-word-roll-blur-cycle |

## 저장소 구조

```
scripts/monitor.sh            제출 스크립트
scripts/report.sh             보너스 1
scripts/log_retention.sh      보너스 2
scripts/setup/                설정 자동화 (01~05), install-app.sh·run-app.sh(아키텍처별 앱 선택), collect-evidence.sh
scripts/mock/agent_app.py     제공 앱 없는 환경용 테스트 대역 (제출용 아님)
config/logrotate/agent-app    logrotate 대안 설정 (참고용, 기본 구성에서는 미설치)
tests/                        단위 테스트 + Docker E2E
demo/                         평가용 재생기, 모션 그래픽, 컨테이너 기록
docs/                         미션 원문, 가이드, 수행 내역서, Q&A, 증빙
```
