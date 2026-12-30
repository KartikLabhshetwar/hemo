import base64, concurrent.futures, http.client, http.server, json, os, socket, subprocess, sys, tempfile, threading, time

HEMO = os.path.abspath(sys.argv[1])
TOKEN = "smoke-test-token-0123456789"
RUNNING = []


class Origin(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *_):
        pass

    def reply(self, body, status=200):
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def chunk(self, data):
        self.wfile.write(b"%x\r\n%s\r\n" % (len(data), data))
        self.wfile.flush()

    def do_GET(self):
        if self.path == "/events":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Transfer-Encoding", "chunked")
            self.end_headers()
            for n in range(4):
                self.chunk(b"data: %d\n\n" % n)
                time.sleep(0.3)
            self.chunk(b"")
        elif self.path == "/socket":
            self.wfile.write(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n")
            self.wfile.flush()
            while data := self.connection.recv(65536):
                self.connection.sendall(data)
            self.close_connection = True
        elif self.path == "/head":
            self.reply(json.dumps(self.headers.items()).encode())
        elif self.path == "/slow":
            time.sleep(1)
            self.reply(b"slow")
        else:
            self.reply(f"{self.path} on {self.headers['Host']}".encode())

    do_HEAD = do_GET

    def do_POST(self):
        if self.headers.get("Transfer-Encoding") == "chunked":
            body = b""
            while size := int(self.rfile.readline(), 16):
                body += self.rfile.read(size)
                self.rfile.readline()
            self.rfile.readline()
        else:
            body = self.rfile.read(int(self.headers["Content-Length"]))
        self.reply(body)


def free_port():
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


def start(*arguments, token=TOKEN, **settings):
    log = tempfile.TemporaryFile()
    process = subprocess.Popen([HEMO, *arguments], stdout=log, stderr=log, env={**os.environ, "HEMO_TOKEN": token, **settings})
    process.log = log
    RUNNING.append(process)
    return process


def said(process):
    process.log.seek(0)
    return process.log.read().decode()


def until(process, text, times=1, limit=20):
    deadline = time.time() + limit
    while said(process).count(text) < times:
        assert time.time() < deadline, f"never saw {text!r} in:\n{said(process)}"
        time.sleep(0.05)


def ask(method, path, body=None, name="demo", port=None, **options):
    connection = http.client.HTTPConnection("127.0.0.1", port or PUBLIC, timeout=20)
    headers = {"Host": f"{name}.hemo.test", **options.pop("headers", {})}
    connection.request(method, path, body, headers, **options)
    response = connection.getresponse()
    data = response.read()
    connection.close()
    return response.status, data


def check(name):
    def run(test):
        began = time.time()
        test()
        print(f"ok   {name} ({time.time() - began:.2f}s)", flush=True)
    return run


def seen(**options):
    return [(name.lower(), value) for name, value in json.loads(ask("GET", "/head", **options)[1])]


PUBLIC, CONTROL, REMOTE, INSPECT, OPEN = free_port(), free_port(), 20042, free_port(), free_port()
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Origin)
server.daemon_threads = True
server.request_queue_size = 128
server.socket.listen(128)
LOCAL = server.server_address[1]
threading.Thread(target=server.serve_forever, daemon=True).start()
RELAY = ["server", "--domain", "hemo.test", "--http", f"127.0.0.1:{PUBLIC}", "--control", f"127.0.0.1:{CONTROL}"]
TO = ["--server", f"127.0.0.1:{CONTROL}"]

try:
    relay = start(*RELAY)
    until(relay, "relay for")
    client = start("http", str(LOCAL), *TO, "--subdomain", "demo", "--inspect-port", str(INSPECT))
    until(client, "-> localhost")
    tcp = start("tcp", str(LOCAL), *TO, "--remote-port", str(REMOTE))
    until(tcp, "-> localhost")

    @check("GET, HEAD and an unknown name")
    def _():
        assert ask("GET", "/a?b=c") == (200, b"/a?b=c on demo.hemo.test")
        assert ask("HEAD", "/a") == (200, b"")
        assert ask("GET", "/", name="nobody")[0] == 404

    @check("5 MB bodies, sized and chunked")
    def _():
        body = os.urandom(5_000_000)
        assert ask("POST", "/", body) == (200, body)
        assert ask("POST", "/", iter([body[i:i + 70000] for i in range(0, len(body), 70000)]), encode_chunked=True,
                   headers={"Transfer-Encoding": "chunked"}) == (200, body)

    @check("events arrive one by one")
    def _():
        connection = http.client.HTTPConnection("127.0.0.1", PUBLIC, timeout=20)
        connection.request("GET", "/events", headers={"Host": "demo.hemo.test"})
        response = connection.getresponse()
        times = []
        while line := response.readline():
            if line.startswith(b"data"):
                times.append(time.time())
        assert len(times) == 4 and all(b - a > 0.15 for a, b in zip(times, times[1:])), times

    @check("an upgraded connection carries bytes both ways")
    def _():
        with socket.create_connection(("127.0.0.1", PUBLIC), 20) as s:
            s.sendall(b"GET /socket HTTP/1.1\r\nHost: demo.hemo.test\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n")
            stream = s.makefile("rb")
            assert b"101" in stream.readline()
            while stream.readline() != b"\r\n":
                pass
            for size in (1, 100, 100_000):
                data = os.urandom(size)
                s.sendall(data)
                assert stream.read(size) == data

    @check("50 slow requests at once")
    def _():
        began = time.time()
        with concurrent.futures.ThreadPoolExecutor(50) as pool:
            assert set(pool.map(lambda _: ask("GET", "/slow"), range(50))) == {(200, b"slow")}
        assert time.time() - began < 10

    @check("2000 requests from 32 threads, each with its own answer")
    def _():
        def one(n):
            return ask("GET", f"/{n}") == (200, f"/{n} on demo.hemo.test".encode())
        with concurrent.futures.ThreadPoolExecutor(32) as pool:
            assert all(pool.map(one, range(2000)))

    @check("a TCP tunnel")
    def _():
        assert ask("GET", "/tcp", port=REMOTE) == (200, b"/tcp on demo.hemo.test")

    @check("the inspector lists and replays")
    def _():
        local = {"Host": f"localhost:{INSPECT}"}
        ask("POST", "/replayed", b"hello")
        listed = json.loads(ask("GET", "/api/requests", port=INSPECT, headers=local)[1])["requests"][0]
        assert (listed["method"], listed["target"], listed["status"]) == ("POST", "/replayed", 200)
        assert ask("POST", f"/api/replay/{listed['id']}", port=INSPECT, headers=local)[0] == 403
        again = json.loads(ask("POST", f"/api/replay/{listed['id']}", port=INSPECT, headers={**local, "X-Hemo": "1"})[1])["id"]
        time.sleep(0.3)
        detail = json.loads(ask("GET", f"/api/requests/{again}", port=INSPECT, headers=local)[1])
        assert detail["summary"]["replayed"] and base64.b64decode(detail["response"]).endswith(b"hello")
        assert ask("GET", "/api/requests", port=INSPECT, headers={"Host": "evil.example"})[0] == 403

    @check("a password, another host and its own Host header")
    def _():
        login = base64.b64encode(b"ann:open sesame").decode()
        locked = start("http", f"127.0.0.1:{LOCAL}", *TO, "--subdomain", "locked", "--host-header", "rewrite", "--inspect-port", "0", HEMO_BASIC_AUTH="ann:open sesame")
        until(locked, f"-> 127.0.0.1:{LOCAL}, with a password")
        assert ask("GET", "/", name="locked")[0] == 401
        assert ask("POST", "/", b"x" * 5_000_000, name="locked", headers={"Authorization": f"Basic {login}"}) == (200, b"x" * 5_000_000)
        fields = seen(name="locked", headers={"Authorization": f"Basic {login}"})
        assert ("host", f"127.0.0.1:{LOCAL}") in fields and ("x-forwarded-host", "locked.hemo.test") in fields
        assert "authorization" not in dict(fields)
        assert "sesame" not in said(locked) and login not in said(locked)

    @check("the visitor's address, without a proxy and behind one")
    def _():
        forged = {"X-Forwarded-For": "6.6.6.6", "X-Forwarded-Proto": "https", "Forwarded": "for=6.6.6.6"}
        assert ("x-forwarded-for", "6.6.6.6") in seen(headers=forged)
        control = free_port()
        open_relay = start("server", "--domain", "hemo.test", "--http", f"0.0.0.0:{OPEN}", "--control", f"127.0.0.1:{control}")
        until(open_relay, "relay for")
        until(start("http", str(LOCAL), "--server", f"127.0.0.1:{control}", "--subdomain", "demo", "--inspect-port", "0"), "-> localhost")
        fields = seen(port=OPEN, headers=forged)
        assert ("x-forwarded-for", "127.0.0.1") in fields and ("x-forwarded-proto", "http") in fields
        assert "6.6.6.6" not in str(fields)

    @check("bad tokens, taken names and bad flags are refused")
    def _():
        assert start("http", "1", *TO, token="the wrong token here").wait(10) == 1
        assert start("http", "1", *TO, "--subdomain", "demo").wait(10) == 1
        assert start("http", "1", *TO, "--subdomain", "No_Good").wait(10) == 2
        assert start("http", "1", *TO, HEMO_BASIC_AUTH="ann:short").wait(10) == 2
        assert start("http", "1", *TO, HEMO_BASIC_AUTH="").wait(10) == 2
        assert start("http", "1", *TO, "--basic-auth", "").wait(10) == 2
        assert start("http", "http://localhost:1", *TO).wait(10) == 2
        assert start(*RELAY, token="short").wait(10) == 2

    @check("clients come back after the relay is killed")
    def _():
        relay.kill()
        relay.wait()
        until(client, "retrying")
        assert start(*RELAY).poll() is None
        until(client, "-> localhost", times=2)
        until(tcp, "-> localhost", times=2)
        assert ask("GET", "/back") == (200, b"/back on demo.hemo.test")
        assert ask("GET", "/back", port=REMOTE)[0] == 200

    @check("a stopped local service gives 502")
    def _():
        server.shutdown()
        server.server_close()
        time.sleep(2.5)
        assert ask("GET", "/")[0] == 502
except BaseException:
    for process in RUNNING:
        print("----", process.args[1], process.poll(), said(process)[-1500:], file=sys.stderr)
    raise
finally:
    for process in RUNNING:
        process.kill()
