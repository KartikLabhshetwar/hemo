import argparse, json, os, re, statistics, subprocess, sys, time

ap = argparse.ArgumentParser(description="Compare tunnels on one Linux machine, with network namespaces as the visitor, the relay and the home.")
ap.add_argument("--bin", required=True, help="directory with hemo, frps, frpc, bore, chisel and oha")
ap.add_argument("--rounds", type=int, default=5)
ap.add_argument("--seconds", type=int, default=3)
ap.add_argument("--only", help="comma-separated tunnels")
ap.add_argument("--tests", help="comma-separated tests")
ap.add_argument("--json", help="write every run to this file")
args = ap.parse_args()

BIN = os.path.abspath(args.bin)
WORK = "/tmp/hemo-bench"
RELAY, HOME = "10.9.1.2", "10.9.2.1"
TOKEN = "benchmark-token-0123456789"
BIG = 512 << 20
RUNNING = {}


def sh(command):
    subprocess.run(command, shell=True, check=True)


def spawn(where, *command, env={}):
    log = open(f"{WORK}/{os.path.basename(command[0])}.log", "a")
    process = subprocess.Popen(["ip", "netns", "exec", where, *command], stdout=log, stderr=log, env={**os.environ, **env})
    RUNNING[os.path.basename(command[0])] = process


def stop():
    for process in RUNNING.values():
        process.kill()
        process.wait()
    RUNNING.clear()


def write(name, text):
    with open(f"{WORK}/{name}", "w") as f:
        f.write(text)
    return f"{WORK}/{name}"


def network():
    for name in ("visitor", "relay", "home"):
        subprocess.run(["ip", "netns", "del", name], stderr=subprocess.DEVNULL)
        sh(f"ip netns add {name}; ip -n {name} link set lo up; ip netns exec {name} sysctl -qw net.ipv4.tcp_no_metrics_save=1")
    sh("ip link add v0 netns visitor type veth peer name r0 netns relay; ip link add h0 netns home type veth peer name r1 netns relay")
    for where, link, address in (("visitor", "v0", "10.9.1.1"), ("relay", "r0", RELAY), ("home", "h0", HOME), ("relay", "r1", "10.9.2.2")):
        sh(f"ip -n {where} addr add {address}/24 dev {link}; ip -n {where} link set {link} up")
    sh(f"ip -n visitor route add default via {RELAY}; ip -n home route add default via 10.9.2.2; ip netns exec relay sysctl -qw net.ipv4.ip_forward=1")


def shape(visitor_ms, home_ms, mbit):
    for where, link, delay in (("visitor", "v0", visitor_ms), ("relay", "r0", visitor_ms), ("home", "h0", home_ms), ("relay", "r1", home_ms)):
        subprocess.run(["tc", "-n", where, "qdisc", "del", "dev", link, "root"], stderr=subprocess.DEVNULL)
        if mbit:
            sh(f"tc -n {where} qdisc add dev {link} root netem delay {delay}ms rate {mbit}mbit limit 100000")


def origin():
    sh(f"head -c 1024 /dev/urandom > {WORK}/small; head -c {BIG} /dev/urandom > {WORK}/big")
    config = write("nginx.conf", f"""
daemon off; worker_processes 1; pid {WORK}/nginx.pid; error_log {WORK}/nginx.err;
events {{ worker_connections 4096; }}
http {{ access_log off; sendfile on; tcp_nopush on; keepalive_requests 100000000;
server {{ listen {HOME}:8000 backlog=4096; listen 127.0.0.1:8000 backlog=4096; root {WORK}; }} }}
""")
    process = subprocess.Popen(["ip", "netns", "exec", "home", "nginx", "-c", config])
    time.sleep(0.5)
    return process


def direct():
    return HOME, 8000


def hemo():
    env = {"HEMO_TOKEN": TOKEN}
    os.symlink(f"{BIN}/hemo", f"{WORK}/hemo-client")
    spawn("relay", f"{BIN}/hemo", "server", "--domain", "bench.test", "--http", "0.0.0.0:8080", env=env)
    time.sleep(0.3)
    spawn("home", f"{WORK}/hemo-client", "http", "8000", "--server", "10.9.2.2", "--subdomain", "a", env=env)
    return RELAY, 8080


def frp(tls):
    server = write("frps.toml", f'bindPort = 7000\nvhostHTTPPort = 8081\nauth.token = "{TOKEN}"\n')
    client = write("frpc.toml", f'serverAddr = "10.9.2.2"\nserverPort = 7000\nauth.token = "{TOKEN}"\ntransport.tls.enable = {tls}\n'
                                '[[proxies]]\nname = "a"\ntype = "http"\nlocalPort = 8000\ncustomDomains = ["a.bench.test"]\n')
    spawn("relay", f"{BIN}/frps", "-c", server)
    time.sleep(0.3)
    spawn("home", f"{BIN}/frpc", "-c", client)
    return RELAY, 8081


def bore():
    os.symlink(f"{BIN}/bore", f"{WORK}/bore-client")
    spawn("relay", f"{BIN}/bore", "server", "--secret", TOKEN)
    time.sleep(0.3)
    spawn("home", f"{WORK}/bore-client", "local", "8000", "--to", "10.9.2.2", "--port", "8082", "--secret", TOKEN)
    return RELAY, 8082


def chisel():
    os.symlink(f"{BIN}/chisel", f"{WORK}/chisel-client")
    spawn("relay", f"{BIN}/chisel", "server", "--reverse", "--port", "7100", "--auth", f"a:{TOKEN}")
    time.sleep(0.3)
    spawn("home", f"{WORK}/chisel-client", "client", "--auth", f"a:{TOKEN}", "10.9.2.2:7100", "R:8083:127.0.0.1:8000")
    return RELAY, 8083


TUNNELS = {"direct": direct, "hemo": hemo, "frp": lambda: frp("true"), "frp-notls": lambda: frp("false"), "bore": bore, "chisel": chisel}


def load(place, *options):
    host, port = place
    out = subprocess.run(["ip", "netns", "exec", "visitor", f"{BIN}/oha", "--no-tui", "--output-format", "json", "-w", "--host", "a.bench.test",
                          *options, f"http://{host}:{port}/small"], capture_output=True, text=True, check=True).stdout
    r = json.loads(out)
    count = sum(r["statusCodeDistribution"].values())
    assert set(r["statusCodeDistribution"]) == {"200"} and not r["errorDistribution"], (r["statusCodeDistribution"], r["errorDistribution"])
    assert r["summary"]["totalData"] == count * 1024, r["summary"]
    p = r["latencyPercentiles"]
    return {"rps": r["summary"]["requestsPerSec"], "p50_ms": p["p50"] * 1e3, "p99_ms": p["p99"] * 1e3}, count


def fetch(place, streams=1):
    host, port = place
    size = BIG if not SHAPED else BIG // 8
    command = ["ip", "netns", "exec", "visitor", "curl", "-sS", "--fail", "-H", "Host: a.bench.test", "-r", f"0-{size - 1}", "-o", "/dev/null",
               "-w", "%{http_code} %{size_download}", f"http://{host}:{port}/big"]
    began = time.time()
    for process in [subprocess.Popen(command, stdout=subprocess.PIPE, text=True) for _ in range(streams)]:
        out = process.communicate()[0]
        assert out == f"206 {size}", out
    return {"MB_s": size * streams / (time.time() - began) / 1e6}, 0


def beside_download(place, *options):
    host, port = place
    bulk = subprocess.Popen(["ip", "netns", "exec", "visitor", "curl", "-sS", "-H", "Host: a.bench.test", "-o", "/dev/null", f"http://{host}:{port}/big"])
    time.sleep(1)
    try:
        result = load(place, *options)
        assert bulk.poll() is None, "the download ended before the test did"
        return result
    finally:
        bulk.kill()
        bulk.wait()


SECONDS = f"{args.seconds}s"
SHAPED = False
TESTS = {
    "lan-1": (False, lambda place: load(place, "-c", "1", "-z", SECONDS)),
    "lan-64": (False, lambda place: load(place, "-c", "64", "-z", SECONDS)),
    "lan-10k-rps": (False, lambda place: load(place, "-c", "64", "-z", SECONDS, "-q", "10000", "--latency-correction")),
    "lan-new-connections": (False, lambda place: load(place, "-c", "64", "-z", SECONDS, "--disable-keepalive")),
    "lan-download": (False, fetch),
    "wan-500-rps": (True, lambda place: load(place, "-c", "128", "-z", SECONDS, "-q", "500", "--latency-correction")),
    "wan-100-rps-busy": (True, lambda place: beside_download(place, "-c", "64", "-z", SECONDS, "-q", "100", "--latency-correction")),
    "wan-download": (True, fetch),
    "wan-download-8": (True, lambda place: fetch(place, 8)),
}


def usage():
    cpu, memory = 0.0, 0
    for process in RUNNING.values():
        with open(f"/proc/{process.pid}/stat") as f:
            fields = f.read().rsplit(")", 1)[1].split()
        cpu += (int(fields[11]) + int(fields[12])) / os.sysconf("SC_CLK_TCK")
        with open(f"/proc/{process.pid}/status") as f:
            memory += int(re.search(r"VmRSS:\s+(\d+)", f.read()).group(1))
    return cpu, memory / 1024


sh(f"rm -rf {WORK}; mkdir -p {WORK}; mountpoint -q {WORK} || mount -t tmpfs tmpfs {WORK}")
network()
web = origin()
names = args.only.split(",") if args.only else list(TUNNELS)
tests = args.tests.split(",") if args.tests else list(TESTS)
runs = {}
try:
    for n in range(args.rounds):
        for name in names if n % 2 == 0 else names[::-1]:
            for SHAPED in (False, True):
                chosen = [test for test in tests if TESTS[test][0] == SHAPED]
                if not chosen:
                    continue
                shape(*((10, 20, 1000) if SHAPED else (0, 0, 0)))
                sh(f"rm -f {WORK}/*-client")
                place = TUNNELS[name]()
                time.sleep(1.5)
                for test in chosen:
                    before, _ = usage()
                    try:
                        result, count = TESTS[test][1](place)
                    except (AssertionError, subprocess.CalledProcessError) as problem:
                        print("FAILED", name, test, str(problem)[:300], file=sys.stderr)
                        continue
                    after, memory = usage()
                    result["cpu_us"] = (after - before) * 1e6 / count if count else 0
                    result["rss_mb"] = memory
                    runs.setdefault(test, {}).setdefault(name, []).append(result)
                stop()
finally:
    stop()
    web.terminate()
    web.wait()
    for name in ("visitor", "relay", "home"):
        sh(f"ip netns del {name}")
    sh(f"umount {WORK}")

for test, sides in runs.items():
    print(f"\n{test}")
    for name, seen in sides.items():
        cells = []
        for key in seen[0]:
            values = [r[key] for r in seen]
            cells.append(f"{key} {statistics.median(values):.4g} ({min(values):.4g}-{max(values):.4g})")
        print(f"  {name:10} n={len(seen)} " + "  ".join(cells))
if args.json:
    with open(args.json, "w") as f:
        json.dump(runs, f, indent=1)
