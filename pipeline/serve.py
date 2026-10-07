"""Static server with HTTP Range support, so browsers can seek inside the MP4s.

    python pipeline/serve.py site_local 8890
"""
import http.server, os, re, sys


class RangeHandler(http.server.SimpleHTTPRequestHandler):
    _remaining = None

    def send_head(self):
        path = self.translate_path(self.path)
        rng = self.headers.get("Range")
        self._remaining = None
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = re.match(r"bytes=(\d*)-(\d*)", rng)
        size = os.path.getsize(path)
        start = int(m[1]) if m and m[1] else 0
        end = min(int(m[2]) if m and m[2] else size - 1, size - 1)
        if start >= size:
            self.send_error(416)
            return None
        f = open(path, "rb")
        f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        self._remaining = end - start + 1
        return f

    def copyfile(self, src, dst):
        left = self._remaining
        if left is None:
            return super().copyfile(src, dst)
        while left > 0:
            chunk = src.read(min(1 << 16, left))
            if not chunk:
                break
            dst.write(chunk)
            left -= len(chunk)

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()


os.chdir(sys.argv[1])
http.server.ThreadingHTTPServer(("0.0.0.0", int(sys.argv[2])), RangeHandler).serve_forever()
