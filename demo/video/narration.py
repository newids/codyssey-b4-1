"""가이드 영상의 한국어 나레이션 대본과 음성 생성기.

    python3 demo/video/narration.py      # demo/video/voice/ 를 다시 만든다 (pip install supertonic, ffmpeg 필요)

음성은 공개 모델 Supertonic 3(OpenRAIL-M)으로 만든 AI 음성이다. 처음 실행할 때 모델(약 400MB)을 받는다.
만든 음성은 저장소에 두므로, 대본을 고칠 때만 다시 실행하면 된다. 고친 문장만 새로 만든다.
"""

import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "voice")
MANIFEST = os.path.join(VOICE_DIR, "clips.json")
VOICE = "F1"
SPEED = 1.08
STEPS = 10
MIN_GAP = 0.15  # 문장 사이에 두는 최소 간격(초)

# (장면, 장면 안에서 시작하는 시각, 읽을 문장). 영어와 숫자는 소리 나는 대로 적는다.
SCRIPT = (
    ("소개", 0.6, "서버 상태를, 사람이 매번 볼 수는 없습니다."),
    ("소개", 4.1, "그래서 스스로 점검하는 서버를 만듭니다."),
    ("Step 1", 0.4, "에스에스에이치 포트 번호를 바꾸고, 루트 로그인을 막습니다."),
    ("Step 1", 5.1, "방화벽은 두 포트만 엽니다."),
    ("Step 1", 7.1, "예전 포트로 오면, 방화벽에서 막힙니다."),
    ("Step 1", 10.1, "일반 계정은 바뀐 포트로 들어옵니다."),
    ("Step 1", 12.3, "루트는 방화벽을 지나도, 접속이 거부됩니다."),
    ("Step 1", 15.2, "앱은 만오천삼십사번으로 연결을 받습니다."),
    ("Step 2", 0.4, "역할이 다른 계정 세 개를 만듭니다."),
    ("Step 2", 2.7, "커먼 그룹은 함께 쓰고, 코어 그룹은 키와 로그를 다룹니다."),
    ("Step 2", 6.8, "테스트 계정은 공유 폴더에 파일을 만들 수 있습니다."),
    ("Step 2", 10.2, "하지만 키 폴더와 로그 폴더는 열 수 없습니다."),
    ("Step 2", 14.4, "코어에 속한 두 계정은 키를 읽습니다."),
    ("Step 2", 18.4, "필요한 만큼만 권한을 줍니다."),
    ("Step 3", 0.5, "서비스 계정으로 앱을 실행합니다."),
    ("Step 3", 3.9, "앱이 다섯 가지 조건을 차례로 검사합니다."),
    ("Step 3", 9.9, "모두 통과하면, 준비가 끝났다고 알려 줍니다."),
    ("Step 3", 13.2, "이제 앱이 연결을 기다립니다."),
    ("Step 4", 0.4, "관제 스크립트는 먼저, 앱이 살아 있는지, 포트가 열려 있는지 봅니다."),
    ("Step 4", 5.1, "메모리가 기준을 넘으면, 경고만 하고 계속합니다."),
    ("Step 4", 8.5, "측정한 값을 로그에 한 줄 남기고, 정상 종료합니다."),
    ("Step 4", 12.2, "이번에는 앱을 끄고 다시 실행해 봅니다."),
    ("Step 4", 14.6, "장애로 판단해, 뒤 단계를 건너뛰고 바로 끝냅니다."),
    ("둘러보기", 0.4, "지금까지 만든 서버를 가까이에서 봅니다."),
    ("둘러보기", 2.9, "열린 포트는 둘, 계정은 셋입니다."),
    ("둘러보기", 5.2, "다섯 가지 검사를 통과한 앱이 돌고 있습니다."),
    ("둘러보기", 7.9, "그 상태가 로그에 한 줄씩 쌓입니다."),
    ("둘러보기", 10.6, "이제 이 일을 자동으로 돌립니다."),
    ("Step 5", 0.4, "별표 다섯 개는, 매분 실행한다는 뜻입니다."),
    ("Step 5", 3.2, "앞의 두 줄은 직접 실행한 기록입니다."),
    ("Step 5", 5.6, "그 뒤로는 크론이 일 분마다 한 줄씩 쌓습니다."),
    ("Step 5", 8.8, "육십오 초를 기다렸더니, 네 줄이 다섯 줄이 됐습니다."),
    ("로그 회전", 0.4, "로그가 끝없이 커지면, 디스크가 가득 찹니다."),
    ("로그 회전", 3.4, "십 메가바이트가 되면, 이름에 날짜를 붙여 보관합니다."),
    ("로그 회전", 7.0, "가장 오래된 파일은 지웁니다."),
    ("로그 회전", 8.7, "그래서 로그는 최대 열 개까지만 남습니다."),
    ("연결", 0.3, "가이드의 다섯 단계를 모두 마쳤습니다."),
    ("연결", 3.1, "다섯 단계가 이어져, 스스로 점검하는 서버가 됩니다."),
    ("결과", 0.4, "미션에서 요구한 증거를 하나씩 확인합니다."),
    ("결과", 6.9, "여덟 가지를 모두 모았습니다."),
    ("요약", 0.4, "이 서버는 허락 없는 접속을 막고,"),
    ("요약", 3.2, "문제가 생기면 알리고,"),
    ("요약", 6.0, "매분 상태를 기록합니다."),
    ("완성", 4.7, "직접 만든 서버 운영 환경이 완성됐습니다."),
)


def load_clips():
    with open(MANIFEST, encoding="utf-8") as fh:
        return json.load(fh)["clips"]


def save_clips(clips):
    with open(MANIFEST, "w", encoding="utf-8") as fh:
        json.dump({"model": "supertonic-3", "clips": clips}, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def timeline(starts):
    """장면별 시작 시각을 받아 [(절대 시각, 음성 정보), ...]를 돌려준다. 말이 겹치면 오류를 낸다."""
    clips = load_clips()
    if [clip["text"] for clip in clips] != [text for _, _, text in SCRIPT]:
        raise ValueError("대본과 음성이 다릅니다. python3 demo/video/narration.py 를 다시 실행하세요.")
    placed = [(starts[scene] + at, clip) for (scene, at, _), clip in zip(SCRIPT, clips)]
    for (start, clip), (following, _) in zip(placed, placed[1:]):
        if start + clip["seconds"] + MIN_GAP > following:
            raise ValueError("나레이션이 겹칩니다({:.2f}초 부족): {}".format(
                start + clip["seconds"] + MIN_GAP - following, clip["text"]))
    return placed


def trim(wav, rate):
    """앞뒤의 조용한 부분을 잘라 시작 시각이 정확히 맞게 한다."""
    import numpy as np
    loud = np.flatnonzero(np.abs(wav) > 0.01 * np.abs(wav).max())
    return wav[max(0, loud[0] - rate // 50):loud[-1] + rate // 12]


def synthesize(tts, style, text, path):
    import numpy as np
    import soundfile
    wav, _ = tts.synthesize(text, voice_style=style, lang="ko", total_steps=STEPS, speed=SPEED)
    wav = trim(np.squeeze(wav), tts.sample_rate)
    with tempfile.TemporaryDirectory() as folder:
        source = os.path.join(folder, "clip.wav")
        soundfile.write(source, wav, tts.sample_rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", source, "-ac", "1", "-c:a", "libopus",
                        "-b:a", "48k", path], check=True)
    return round(len(wav) / tts.sample_rate, 3)


def main():
    from supertonic import TTS
    tts = TTS(model_dir=os.environ.get("SUPERTONIC_MODEL_DIR"))
    style = tts.get_voice_style(VOICE)
    os.makedirs(VOICE_DIR, exist_ok=True)
    made = load_clips() if os.path.exists(MANIFEST) else []
    clips = []
    for number, (_, _, text) in enumerate(SCRIPT, 1):
        clip = {"file": "{:02d}.ogg".format(number), "text": text, "voice": VOICE, "speed": SPEED}
        same = next((old for old in made if {**old, "seconds": 0} == {**clip, "seconds": 0}), None)
        clips.append(same or {**clip, "seconds": synthesize(tts, style, text, os.path.join(VOICE_DIR, clip["file"]))})
        save_clips(clips + made[len(clips):])  # 중간에 멈춰도 이어서 만들 수 있다
    save_clips(clips)
    print("{}: {}개, {:.1f}초".format(VOICE_DIR, len(clips), sum(clip["seconds"] for clip in clips)))


if __name__ == "__main__":
    sys.exit(main())
