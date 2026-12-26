"""stage.html을 evaluation.mp4로 녹화하고 소리를 입힌다. Playwright(Chromium), numpy, ffmpeg가 필요하다.

    python3 demo/evaluation/record_evaluation.py           # 화면과 소리를 모두 만든다
    python3 demo/evaluation/record_evaluation.py --audio   # 이미 있는 evaluation.mp4의 소리만 바꾼다

녹화와 소리 합성은 가이드 영상의 demo/video/record_guide.py, sound.py를 함께 쓴다.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for folder in (HERE, os.path.join(os.path.dirname(HERE), "video")):
    sys.path.insert(0, folder)

import record_guide  # noqa: E402
import script  # noqa: E402
import sound  # noqa: E402

# 장면별 악기 크기 (sound.LAYERS 순서). 항목이 바뀔 때마다 조금씩 달라진다.
OPENING, ENDING = (0.8, 0.0, 0.0, 0.0, 0.0, 0.6), (1.0, 0.5, 0.7, 0.0, 0.0, 1.0)
GROUP_MIX = {"1": (0.8, 0.6, 0.6, 0.0, 0.0, 0.0), "2": (0.8, 0.8, 0.8, 0.5, 0.3, 0.0),
             "3": (1.0, 0.4, 0.6, 0.0, 0.0, 0.5), "4": (0.8, 0.9, 0.9, 0.6, 0.4, 0.0)}


def mix():
    return {"intro": OPENING, **{number: GROUP_MIX[number[0]] for number in script.ITEMS}, "outro": ENDING}


def write_sound(film, path):
    sound.write(film, path, script.placed_voices(script.timeline()), mix())


if __name__ == "__main__":
    record_guide.make(os.path.join(HERE, "stage.html"), os.path.join(HERE, "evaluation.mp4"), write_sound)
