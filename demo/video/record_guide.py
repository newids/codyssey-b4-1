"""index.html을 영상(walkthrough.mp4)으로 녹화하고 소리를 입힌다. Playwright(Chromium), numpy, ffmpeg가 필요하다.

    python3 demo/video/record_guide.py           # 화면과 소리를 모두 만든다
    python3 demo/video/record_guide.py --audio   # 이미 있는 walkthrough.mp4의 소리만 바꾼다

실시간으로 찍지 않고 프레임마다 시각을 지정해 그리므로 끊김이 없다.
전체를 구간으로 나눠 동시에 녹화한 뒤 이어 붙인다. 소리는 sound.py가 만든다.
"""

import base64
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor

from playwright.sync_api import sync_playwright

import sound

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, "index.html")
FPS = 30
WORKERS = 4
BATCH = 15  # 한 번에 받아 오는 프레임 수
GRAB = """([first, count, fps]) => Array.from({length: count}, (_, i) => {
  film.render((first + i) / fps);
  return document.getElementById('c').toDataURL('image/jpeg', 0.95).split(',')[1];
})"""


def open_page(playwright, path):
    page = playwright.chromium.launch().new_page()
    page.goto("file://" + path + "#still")
    page.evaluate("film.ready")
    if not page.evaluate("[...document.fonts].some(f => f.status === 'loaded')"):
        raise RuntimeError("글꼴을 불러오지 못했습니다. 인터넷 연결을 확인하세요.")
    return page


def record(job):
    source, first, last, path = job
    encoder = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(FPS), "-i", "-",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "fast", "-crf", "18",
         "-threads", "2", path], stdin=subprocess.PIPE)
    with sync_playwright() as playwright:
        page = open_page(playwright, source)
        for start in range(first, last, BATCH):
            for frame in page.evaluate(GRAB, [start, min(BATCH, last - start), FPS]):
                encoder.stdin.write(base64.b64decode(frame))
        page.context.browser.close()
    encoder.stdin.close()
    if encoder.wait() != 0:
        raise RuntimeError("ffmpeg 인코딩에 실패했습니다: " + path)
    return path


def read_film(source=PAGE):
    """소리를 만들 때 필요한 장면 시각, 효과음 목록, 길이를 읽는다."""
    with sync_playwright() as playwright:
        page = open_page(playwright, source)
        film = page.evaluate("({duration: film.duration, cues: film.cues, finale: film.finale, scenes: film.scenes.map(({name, at}) => ({name, at}))})")
        page.context.browser.close()
    return film


def record_picture(total, folder, source=PAGE):
    """구간을 나눠 녹화하고 소리 없는 영상 하나로 이어 붙인다."""
    edges = [total * i // WORKERS for i in range(WORKERS + 1)]
    jobs = [(source, edges[i], edges[i + 1], os.path.join(folder, "{}.mp4".format(i))) for i in range(WORKERS)]
    with ProcessPoolExecutor(WORKERS) as pool:
        parts = list(pool.map(record, jobs))
    listing, picture = os.path.join(folder, "list.txt"), os.path.join(folder, "picture.mp4")
    with open(listing, "w", encoding="utf-8") as fh:
        fh.writelines("file '{}'\n".format(part) for part in parts)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", picture], check=True)
    return picture


def make(source, target, write_sound):
    """source 화면을 녹화해 target에 저장한다. write_sound(film, path)가 소리를 만든다."""
    film = read_film(source)
    total = round(film["duration"] * FPS)
    with tempfile.TemporaryDirectory() as folder:
        # 대본이 어긋나면 오래 걸리는 녹화보다 먼저 알 수 있게 소리부터 만든다.
        audio, result = os.path.join(folder, "sound.m4a"), os.path.join(folder, "result.mp4")
        write_sound(film, audio)
        picture = target if "--audio" in sys.argv[1:] else record_picture(total, folder, source)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", picture, "-i", audio, "-map", "0:v", "-map", "1:a",
                        "-c", "copy", "-movflags", "+faststart", result], check=True)
        shutil.move(result, target)
    print("{} ({:,} bytes, {}프레임)".format(target, os.path.getsize(target), total))


def main():
    make(PAGE, os.path.join(HERE, "walkthrough.mp4"), sound.write)


if __name__ == "__main__":
    sys.exit(main())
