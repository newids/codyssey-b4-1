"""시연 재생기 생성기.

    python3 demo/player/build_player.py      # demo/player/index.html 을 다시 만든다

scenario.py가 증빙 원본에서 만든 재생 자료와 scenes.js, player.js를 template.html에 넣어
파일 하나로 열리는 HTML을 만든다. 표준 라이브러리만 쓴다.
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import scenario  # noqa: E402

TARGET = os.path.join(HERE, "index.html")


def read(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as fh:
        return fh.read()


def render():
    data = json.dumps(scenario.build(), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    script = read("scenes.js") + read("player.js")
    return read("template.html").replace("/*SCRIPT*/", script).replace("/*DATA*/{}", data)


def main():
    html = render()
    with open(TARGET, "w", encoding="utf-8") as fh:
        fh.write(html)
    print("{} ({:,} bytes)".format(TARGET, len(html.encode("utf-8"))))


if __name__ == "__main__":
    main()
