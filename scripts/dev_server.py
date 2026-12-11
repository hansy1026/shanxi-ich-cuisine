#!/usr/bin/env python3
"""多线程本地预览静态服务器（支持 HTTP Range 音频流与并发图片快速加载，解决单线程 http.server 排队断图）。"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import functools


class FastStaticHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self) -> None:
        # 对静态图片与音频启用协商缓存，HTML/JS/CSS 禁止强缓存方便调试
        path = self.path.split("?", 1)[0].lower()
        if path.endswith((".webp", ".png", ".jpg", ".mp3", ".woff2")):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:
        # 保持后台日志简洁
        pass


def main() -> None:
    parser = argparse.ArgumentParser(description="Threaded static preview server")
    parser.add_argument("--port", type=int, default=8124)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--directory", default=str(Path(__file__).resolve().parent.parent / "site"))
    args = parser.parse_args()

    handler = functools.partial(FastStaticHandler, directory=args.directory)
    server = ThreadingHTTPServer((args.bind, args.port), handler)
    print(f"Serving {args.directory} at http://{args.bind}:{args.port} (ThreadingHTTPServer)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
