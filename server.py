"""Arabic in a Week - local server (port 8797).
Serves the app and proxies translation + Arabic speech so the browser has no CORS problems."""
import asyncio, http.server, json, os, re, shutil, subprocess, urllib.parse, urllib.request

PORT = 8797
ROOT = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "Mozilla/5.0"}


def fetch(url, timeout=10):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def translate(text, sl, tl):
    url = ("https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=rm"
           f"&sl={sl}&tl={tl}&q={urllib.parse.quote(text)}")
    data = json.loads(fetch(url).decode("utf-8"))
    out, src_rom, dst_rom = "", "", ""
    for seg in data[0] or []:
        if seg[0]:
            out += seg[0]
        else:  # romanization segment
            if len(seg) > 2 and seg[2]:
                dst_rom = seg[2]
            if len(seg) > 3 and seg[3]:
                src_rom = seg[3]
    return {"text": out, "src_rom": src_rom, "dst_rom": dst_rom}


def chunks(text, n=180):
    words, cur, res = text.split(), "", []
    for w in words:
        if len(cur) + len(w) + 1 > n and cur:
            res.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    if cur:
        res.append(cur)
    return res


VOICES = {"ar": "ar-SA-ZariyahNeural", "eg": "ar-EG-SalmaNeural", "en": "en-US-AriaNeural"}
_cache = {}


def edge(text, voice):
    import edge_tts

    async def run():
        b = b""
        async for ch in edge_tts.Communicate(text, voice, rate="-10%").stream():
            if ch["type"] == "audio":
                b += ch["data"]
        return b
    return asyncio.run(run())


def speech(text, lang):
    key = (text, lang)
    if key not in _cache:
        try:
            _cache[key] = edge(text, VOICES.get(lang, VOICES["ar"]))  # natural voices, Egyptian accent for "eg"
        except Exception:
            _cache[key] = tts(text, "en" if lang == "en" else "ar")  # fallback: Google voice
        if len(_cache) > 500:
            _cache.pop(next(iter(_cache)))
    return _cache[key]


def egyptian(text, sl):
    """Ask Claude (through the Claude Code CLI on this PC) for Egyptian Arabic."""
    exe = shutil.which("claude") or os.path.join(os.path.expanduser("~"), ".local", "bin", "claude.exe")
    if sl == "en":
        task = "Translate this English into natural, everyday spoken Egyptian Arabic (Masri) as people in Cairo say it."
    else:
        task = "Rewrite this Arabic as natural, everyday spoken Egyptian Arabic (Masri) as people in Cairo say it."
    system = (task + ' Reply with ONLY a JSON object: {"eg": "<Egyptian Arabic in Arabic script>", '
              '"tr": "<easy Latin transliteration, Egyptian pronunciation, e.g. g for ج, \' for dropped ق>", '
              '"note": "<one short tip for a beginner about a key Egyptian word used, or empty>"}')
    args = [exe, "-p", "--output-format", "json", "--system-prompt", system, "--tools", "",
            "--strict-mcp-config", "--setting-sources", "project", "--no-session-persistence",
            "--disable-slash-commands", "--model", "sonnet"]
    work = os.path.join(ROOT, "workdir")
    os.makedirs(work, exist_ok=True)
    proc = subprocess.run(args, input=text.encode("utf-8"), capture_output=True, cwd=work, timeout=120,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    out = json.loads(proc.stdout.decode("utf-8", "replace"))
    if out.get("is_error"):
        raise RuntimeError(str(out.get("result"))[:200])
    m = re.search(r"\{.*\}", out.get("result", ""), re.S)
    return json.loads(m.group(0))


def tts(text, lang="ar"):
    audio = b""
    for c in chunks(text):
        url = ("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob"
               f"&tl={lang}&q={urllib.parse.quote(c)}")
        audio += fetch(url)
    return audio


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def send(self, code, body, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "max-age=86400" if ctype == "audio/mpeg" else "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        try:
            if u.path == "/api/translate":
                text = q.get("q", "")[:4000]
                res = translate(text, q.get("sl", "ar"), q.get("tl", "en")) if text.strip() else {"text": ""}
                return self.send(200, json.dumps(res, ensure_ascii=False).encode("utf-8"), "application/json")
            if u.path == "/api/tts":
                text = q.get("q", "")[:1000]
                return self.send(200, speech(text, q.get("lang", "ar")), "audio/mpeg")
            if u.path == "/api/egyptian":
                text = q.get("q", "")[:2000]
                return self.send(200, json.dumps(egyptian(text, q.get("sl", "en")), ensure_ascii=False).encode("utf-8"),
                                 "application/json")
        except Exception as e:
            return self.send(502, json.dumps({"error": str(e)}).encode(), "application/json")
        return super().do_GET()


if __name__ == "__main__":
    print(f"Arabic in a Week running at http://localhost:{PORT}  (close this window to stop)")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
