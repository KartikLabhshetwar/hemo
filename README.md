# hemo

Give a port on your machine a public URL, through a relay that you host yourself. hemo does the job of ngrok with one 1 MB program and no account.

```
$ hemo http 3000 --server relay.example.com --subdomain demo
https://demo.tunnel.example.com -> localhost:3000
```

- HTTP, WebSockets, server-sent events and raw TCP
- A password on any HTTP tunnel
- A local page at `localhost:4040` that shows requests and replays them
- Passwords for visitors, `Host` header rewriting and services on other machines
- macOS, Linux and Windows
- Written in [Blood](https://github.com/anomalyco/blood)

## Install

macOS and Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.sh | sh
```

Windows:

```powershell
irm https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.ps1 | iex
```

To build it yourself, install Blood and run `blood build -o hemo`.

## Try it

Start a relay. It prints a token.

```sh
hemo server --domain localhost --control 127.0.0.1:7835
```

Open a tunnel in a second terminal, then visit `http://demo.localhost:8080`.

```sh
hemo http 3000 --subdomain demo --token <token>
```

To get a public link from your own computer, without a server, a domain or an account:

```sh
curl -fsSL https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/share.sh | bash -s 3000
```

The link goes through the free service [localhost.run](https://localhost.run), which is slow. [Share from your computer](https://hemo.kartik-labhshetwar.workers.dev/docs/share) explains it. For something faster and lasting, pick what fits:

| You have | Guide |
| --- | --- |
| A server and a domain | [Host a relay](https://hemo.kartik-labhshetwar.workers.dev/docs/self-host) |
| A server, no domain | [Use a free name or the plain address](https://hemo.kartik-labhshetwar.workers.dev/docs/no-domain) |
| No server, no domain | [Use a Cloudflare quick tunnel](https://hemo.kartik-labhshetwar.workers.dev/docs/no-domain#use-a-cloudflare-quick-tunnel) |

## Set it up with an AI agent

Copy this into Claude Code, Codex, Cursor or another coding agent:

```txt
Set up hemo on this machine, so that I can share a local port at a public URL.
hemo is a self-hosted ngrok alternative. One program is both the relay
(`hemo server`) and the client (`hemo http` and `hemo tcp`).

1. Read https://hemo.kartik-labhshetwar.workers.dev/llms-full.txt
   It holds all the docs.
2. Ask me which port to share, and which of these I have:
   a. only this machine, and I want a public link right now
   b. only this machine, and I want to try hemo without going public
   c. a server with a public IP address, but no domain
   d. a server and a domain
   e. a relay that already runs
   Ask too if visitors should need a password.
3. If `hemo --version` fails, install it. Check flags with `hemo http --help`.
   macOS and Linux: curl -fsSL https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.sh | sh
   Windows: irm https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.ps1 | iex
4. Follow the page for my case: a. Share from your computer, b. Quickstart,
   c. Without a domain, d. Host a relay, e. Web services or TCP services.
   If my service refuses the public host name, add `--host-header rewrite`.
5. Request the URL yourself and check that my service answers. Then tell me
   the URL, the address of the inspector, and how to stop hemo.

Rules:
- If a page needs a token, make it with `openssl rand -hex 24` and give it to
  the relay and the client in the HEMO_TOKEN variable. Do not print or commit it.
- Put a visitor password in HEMO_BASIC_AUTH, as USER:PASSWORD.
- If the relay runs on this machine, start it with `--control 127.0.0.1:7835`.
- Share a built site, not a development server, which can expose source code.
- Ask me before you use sudo, change DNS or a firewall, or expose a port to
  the internet. Anyone with the URL can reach that port.
- Tell me who can read the traffic: localhost.run in case a, and in cases c to e
  anyone between client and relay, because that link is not encrypted.
```

## Before you rely on it

The link between the client and the relay is authenticated but **not encrypted**, and Blood itself is new and unaudited. [Security](https://hemo.kartik-labhshetwar.workers.dev/docs/security) explains what that means and how to run the link through SSH or WireGuard.

## Speed

Medians of 5 runs on one 2-CPU Linux machine, with 60 ms of simulated network delay for the first three rows:

| | hemo | frp | bore | chisel |
| --- | --- | --- | --- | --- |
| Median latency (60.1 ms direct) | 60.2 ms | 60.3 ms | 60.2 ms | 60.2 ms |
| One download | 54 MB/s | 56 MB/s | 43 MB/s | 44 MB/s |
| Eight downloads at once | 68 MB/s | 66 MB/s | 108 MB/s | 63 MB/s |
| Requests/s, no delay, 64 connections | 24,640 | 16,000 | 33,210 | 23,940 |
| Memory, relay and client | 3.2 MB | 55.5 MB | 4.2 MB | 47.3 MB |

frp and chisel encrypt their link, hemo and bore do not. [Benchmarks](https://hemo.kartik-labhshetwar.workers.dev/docs/benchmarks) has the ranges, the method and the caveats.

## Documentation

Read the docs at [hemo.kartik-labhshetwar.workers.dev](https://hemo.kartik-labhshetwar.workers.dev/docs). Their source is in [`site/content/docs`](site/content/docs). To work on hemo, read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache-2.0](LICENSE)
