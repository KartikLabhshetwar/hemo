import json, os, re, statistics, subprocess, sys, tempfile, time

ROUNDS = 5
ORIGIN, PUBLIC, CONTROL = 38000, 38080, 38035
HERE = os.path.dirname(os.path.abspath(__file__))
SHUNT = os.path.join(HERE, "..", "shunt")
HOST = "Host: demo.tunnel.test"
SIDES = {"direct": ORIGIN, "tunnel": PUBLIC}
ENV = {**os.environ, "SHUNT_TOKEN": "benchmark-token-0123"}


def start(*command, env=ENV):
    return subprocess.Popen(command, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def cpu_seconds(pid):
    text = subprocess.check_output(["ps", "-o", "time=", "-p", str(pid)], text=True).strip()
    total = 0.0
    for part in re.split("[:-]", text):
        total = total * 60 + float(part)
    return total


def small(port, clients, requests):
    text = subprocess.check_output(
        ["ab", "-q", "-k", "-r", "-n", str(requests), "-c", str(clients), "-H", HOST, f"http://127.0.0.1:{port}/"],
        text=True, stderr=subprocess.DEVNULL)
    pick = lambda pattern: float(re.search(pattern, text).group(1))
    assert pick(r"Complete requests:\s+(\d+)") == requests, text
    assert pick(r"Failed requests:\s+(\d+)") == 0 and "Non-2xx" not in text, text
    assert pick(r"HTML transferred:\s+(\d+)") == requests * 1024, text
    return {"rps": pick(r"Requests per second:\s+([\d.]+)"), "mean_us": 1000 * pick(r"Time per request:\s+([\d.]+) \[ms\] \(mean\)"),
            "p99_ms": pick(r"99%\s+(\d+)")}


def big(port):
    text = subprocess.check_output(["curl", "-sS", "-o", "/dev/null", "-H", HOST, "-w", "%{http_code} %{size_download} %{speed_download}",
                                    f"http://127.0.0.1:{port}/big"], text=True)
    code, size, speed = text.split()
    assert code == "200" and int(size) == 1 << 30, text
    return {"mb_s": float(speed) / 1e6}


def main():
    running = {
        "origin": start("node", os.path.join(HERE, "origin.js"), str(ORIGIN)),
        "relay": start(SHUNT, "server", "--domain", "tunnel.test", "--http", f"127.0.0.1:{PUBLIC}", "--control", f"127.0.0.1:{CONTROL}"),
    }
    time.sleep(0.5)
    running["client"] = start(SHUNT, "http", str(ORIGIN), "--server", f"127.0.0.1:{CONTROL}", "--subdomain", "demo")
    time.sleep(0.7)
    try:
        for port in SIDES.values():
            small(port, 64, 20000)
        print("load average", os.getloadavg(), "binary bytes", os.path.getsize(SHUNT))
        for name, job in [
            ("1 connection", lambda port: small(port, 1, 12000)),
            ("64 connections", lambda port: small(port, 64, 60000)),
            ("1 GiB download", big),
        ]:
            seen = {side: [] for side in SIDES}
            busy = {side: [] for side in SIDES}
            for _ in range(ROUNDS):
                for side, port in SIDES.items():
                    before, at = {k: cpu_seconds(p.pid) for k, p in running.items()}, time.time()
                    seen[side].append(job(port))
                    took = time.time() - at
                    busy[side].append({k: 100 * (cpu_seconds(p.pid) - before[k]) / took for k, p in running.items()})
            for side in SIDES:
                parts = []
                for key in seen[side][0]:
                    values = [run[key] for run in seen[side]]
                    parts.append(f"{key} {statistics.median(values):.0f} ({min(values):.0f} to {max(values):.0f})")
                cores = " ".join(f"{k} {statistics.median(b[k] for b in busy[side]):.0f}%" for k in running)
                print(f"{name:15} {side:7} {', '.join(parts)} | cpu {cores}")
        print("resident KiB", {k: int(subprocess.check_output(["ps", "-o", "rss=", "-p", str(p.pid)])) for k, p in running.items()})
    finally:
        for process in running.values():
            process.kill()


main()
