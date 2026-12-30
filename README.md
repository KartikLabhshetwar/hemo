# shunt

shunt gives a port on your machine a public URL, through a relay that you host yourself. It does the job of ngrok with one 1 MB binary and no account. It is written in [Blood](https://github.com/anomalyco/blood).

```
$ shunt http 3000 --server relay.example.com --subdomain demo
inspect at http://localhost:4040
https://demo.tunnel.example.com -> localhost:3000
GET / 200 4ms
```

- `shunt server` is the relay. It runs on a machine with a public address.
- `shunt http` exposes a local HTTP service, including streaming responses, server-sent events, and WebSockets.
- `shunt tcp` exposes any local TCP port on a public port.
- A page at `http://localhost:4040` lists recent requests and replays them.

shunt is young, and so is Blood. Read [Security](#security) before you expose anything that matters.

## Install

There are no prebuilt binaries yet. Install Clang (on macOS, the Xcode Command Line Tools), then install Blood and build shunt:

```
curl -fsSL https://blood-lang.org/install.sh | sh
export PATH="$HOME/.blood/bin:$PATH"
git clone https://github.com/KartikLabhshetwar/shunt
cd shunt
blood build -o shunt
sudo install shunt /usr/local/bin/shunt
```

The same binary is both the client and the relay. shunt needs Blood 0.0.28, which `package.blood` pins. Blood supports macOS 15 or later on Apple Silicon, and Linux with glibc 2.27 or later. On x86-64 it targets Intel Haswell, AMD Zen, or newer. For an older server CPU, build with `BLOOD_CPU=generic`.

## Try it on one machine

Start a relay in one terminal. It prints a random token because you did not give it one.

```
shunt server --domain localhost
```

Expose port 3000 in a second terminal:

```
shunt http 3000 --subdomain demo --token <the printed token>
```

Send a request from a third:

```
curl -H "Host: demo.localhost" http://127.0.0.1:8080/
```

## Host your own relay

You need a Linux server, a domain, and a proxy that terminates HTTPS. shunt does not serve HTTPS itself. This guide uses `tunnel.example.com` for the tunnels, `relay.example.com` for the clients, and Caddy as the proxy.

1. Add two DNS records that point to the server: `*.tunnel.example.com` and `relay.example.com`.

2. Build shunt on the server, or build it on another Linux machine with the same architecture and copy it to `/usr/local/bin/shunt`.

3. Write the domain and a random token to `/etc/shunt.env`:

   ```
   printf 'SHUNT_DOMAIN=tunnel.example.com\nSHUNT_TOKEN=%s\n' "$(openssl rand -hex 24)" | sudo install -m 600 /dev/stdin /etc/shunt.env
   ```

4. Install the service from [`deploy/shunt.service`](deploy/shunt.service):

   ```
   sudo cp deploy/shunt.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now shunt
   ```

5. Put Caddy in front, with [`deploy/Caddyfile`](deploy/Caddyfile) as the starting point. A wildcard certificate needs the DNS challenge, so Caddy must include a module for your DNS provider. The sample uses [the Cloudflare module](https://github.com/caddy-dns/cloudflare) and reads an API token from `CLOUDFLARE_API_TOKEN`.

6. Open these ports in the firewall: 443 for visitors, 7835 for clients, and 20000 to 20999 if you want TCP tunnels. Keep 8080 closed. The relay listens for public HTTP on `127.0.0.1` only.

7. On your own machine, set the relay and the token once:

   ```
   export SHUNT_SERVER=relay.example.com
   export SHUNT_TOKEN=<the token from /etc/shunt.env>
   shunt http 3000
   ```

### Use Cloudflare instead of Caddy

Run `cloudflared` on the server and send `*.example.com` to `http://127.0.0.1:8080`. Cloudflare's free certificate covers one level of subdomain, so use `--domain example.com` and not a deeper name. Clients and TCP tunnels do not speak HTTP. Keep `relay.example.com` as a DNS-only record so that they reach the server directly. This setup is untested.

## Commands

Run `shunt <command> --help` for the full list of options.

| Command | Option | Default | Meaning |
| --- | --- | --- | --- |
| `server` | `--domain` | required, or `SHUNT_DOMAIN` | Tunnels become subdomains of this name |
| | `--token` | random, or `SHUNT_TOKEN` | At least 16 characters |
| | `--http` | `127.0.0.1:8080` | Address for public HTTP |
| | `--control` | `0.0.0.0:7835` | Address for clients. TCP tunnels use the same IP |
| | `--https` | off | Print `https` URLs, for a relay behind a proxy |
| | `--tcp-ports` | `20000-20999` | Public ports for TCP tunnels |
| | `--max-streams` | 256 | Open requests or connections per tunnel |
| `http`, `tcp` | `--server` | `localhost`, or `SHUNT_SERVER` | Relay host, with an optional `:port` |
| | `--token` | `SHUNT_TOKEN` | The relay's token |
| `http` | `--subdomain` | random | Name to ask for |
| | `--inspect-port` | 4040 | Port of the inspector. 0 turns it off |
| `tcp` | `--remote-port` | assigned | Public port to ask for |

If the link drops, the client reconnects and asks for the same name or port. It waits about 1 second at first and at most 30 seconds later. The client exits with an error when the relay refuses it, for example because the token is wrong or the name is taken.

## The inspector

`shunt http` serves a page at `http://localhost:4040` with the last 100 requests. If port 4040 is busy, it tries the next nine ports.

shunt keeps the first 96 KiB of each request and each response in memory, which is at most about 19 MiB. It can replay a request that it kept whole. A replay goes straight to your local service and not through the relay. WebSocket traffic is not recorded.

The page listens on `127.0.0.1` and refuses requests for any other host name. Another website that is open in your browser cannot read it or start a replay.

## Security

**The Blood runtime is unaudited.** The Blood team says not to use its cryptography and TLS in production. shunt does not use Blood's TLS. It does use Blood's HMAC-SHA256 and random numbers for authentication.

**HTTPS ends outside shunt.** Caddy or Cloudflare holds the certificate and decrypts visitor traffic. The relay sees plain HTTP on the loopback interface.

**The link between client and relay is not encrypted.** The client and the relay each prove that they know the token with an HMAC challenge, so the token never crosses the network. After that, request and response bytes cross the link in the clear. Anyone on the path can read them, and an active attacker can change them. We chose this over Blood's TLS because an unaudited TLS stack gives false confidence. If your traffic is sensitive, encrypt the link with a tool you trust:

- For HTTP tunnels, use SSH. Start the relay with `--control 127.0.0.1:7835`, run `ssh -N -L 7835:127.0.0.1:7835 you@relay.example.com`, and point the client at `--server localhost`.
- For HTTP and TCP tunnels, put the client and the relay on a WireGuard network. Allow port 7835 only from that network.

**Use a long random token.** Someone who records a handshake can test guesses against it offline. `openssl rand -hex 24` is long enough to make guessing useless. Prefer `SHUNT_TOKEN` to `--token`, because other users on the machine can see command-line arguments.

**Everyone with the token is trusted equally.** Any of them can open tunnels. None of them can take a name or port that another client holds. A name stays reserved for 120 seconds after its client disconnects.

**A tunnel is public.** shunt adds no login in front of your service. Anyone who knows the URL can reach it.

The relay also enforces these limits:

| Limit | Value |
| --- | --- |
| Request or response head | 32 KiB and 128 fields |
| Time to send a request head | 10 seconds |
| Stalled request body or stalled reader | 60 seconds |
| Unread data per stream and direction | 256 KiB |
| Open streams per tunnel | 256, set with `--max-streams` |
| Tunnels | 1024 |
| Sockets | 8192 |

The relay parses every request and response head and refuses ambiguous ones, such as a message with both `Content-Length` and `Transfer-Encoding`. One visitor's bytes therefore cannot become part of another visitor's request. [The protocol page](docs/protocol.md) describes the frames and the handshake.

## Performance

These numbers come from `python3 bench/run.py` on an Apple M4 Pro with 12 cores, macOS 27.3.1, and Node 26.9.0. The load generator, the relay, the client, and the local service all ran on that machine, so no real network is included. Each value is the median of 5 runs, with the range in parentheses. No request failed. Another process used about one core during the runs.

| Test | Direct to the service | Through shunt |
| --- | --- | --- |
| Mean latency, 1 connection | 21 µs (20 to 21) | 61 µs (61 to 61) |
| Requests per second, 1 connection | 48,687 (47,119 to 49,651) | 16,402 (16,313 to 16,480) |
| Requests per second, 64 connections | 123,416 (118,236 to 124,065) | 85,819 (84,562 to 86,110) |
| Mean latency, 64 connections | 519 µs (516 to 541) | 746 µs (743 to 757) |
| 1 GiB download | 12.4 GB/s (9.4 to 12.7) | 3.6 GB/s (3.5 to 3.8) |

shunt adds about 40 µs to a request on loopback. In real use, the network distance to your relay decides the latency.

At 64 connections, the Node service limits the direct test at 98% of a core. The shunt client and the Node service are both at 96% of a core in the tunnelled test. The relay and the client each use one thread.

| Size | Value |
| --- | --- |
| Binary, macOS arm64 | 1,082,610 bytes |
| Binary, Linux arm64 | 1,004,400 bytes |
| Binary, Linux x86-64 | 1,141,192 bytes |
| Relay memory after the benchmark | 10.5 MiB |
| Client memory after the benchmark | 3.8 MiB |

## Limits

- The public side speaks HTTP/1.1. Caddy translates HTTP/2 and HTTP/3 for visitors.
- shunt does not add `X-Forwarded-For`, because Blood's network API does not expose the peer address. Caddy adds it.
- Trailing slashes, paths, and headers reach your service unchanged, including the public `Host` header. A development server that checks `Host` must allow your domain.

## Develop

```
blood test
blood lint
python3 bench/run.py
```

The tests start a relay, a client, and a local HTTP server in one process. Some use real sockets. The rest use Blood's simulated network and clock, which makes reconnects and timeouts repeatable.

## License

[Apache-2.0](LICENSE)
