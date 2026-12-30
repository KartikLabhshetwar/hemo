# hemo

Give a port on your machine a public URL. hemo does the job of ngrok with one 1 MB program that you host yourself, and no account.

```
$ hemo http 3000 --server relay.example.com --subdomain demo
https://demo.tunnel.example.com -> localhost:3000
```

- HTTP, WebSockets, server-sent events and raw TCP
- A local page that shows each request and replays it
- Passwords for visitors, `Host` header rewriting and services on other machines
- macOS, Linux and Windows, written in [Blood](https://github.com/anomalyco/blood)

**[Read the docs](https://hemo.kartik-labhshetwar.workers.dev/docs)**

## Install

```sh
curl -fsSL https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.ps1 | iex
```

## Share a port now

No server, no domain. On macOS or Linux, with your service on port 3000:

```sh
curl -fsSL https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/share.sh | bash -s 3000
```

It prints a public link that works until you press Ctrl+C. The link goes through [localhost.run](https://localhost.run), which is free, slow and able to read the traffic. [More about sharing, with a Vite example](https://hemo.kartik-labhshetwar.workers.dev/docs/share).

## Run your own relay

For a fast address that stays the same, run `hemo server` on any small server:

| You have | Guide |
| --- | --- |
| A server and a domain | [Host a relay](https://hemo.kartik-labhshetwar.workers.dev/docs/self-host) |
| A server, no domain | [Use a free name](https://hemo.kartik-labhshetwar.workers.dev/docs/no-domain#use-a-free-name) |
| A domain on Cloudflare, no server | [Use Cloudflare Tunnel](https://hemo.kartik-labhshetwar.workers.dev/docs/no-domain#use-your-own-domain-without-a-server) |

## Let an AI agent set it up

Copy this into Claude Code, Codex, Cursor or another coding agent:

```txt
Set up hemo, a self-hosted ngrok alternative, so that I can share a local
port at a public URL. Read https://hemo.kartik-labhshetwar.workers.dev/llms-full.txt
and follow the prompt on its page "Set up with an AI agent".
Ask me before you use sudo, open a port or make anything public.
```

## Before you rely on it

The link between client and relay is authenticated but **not encrypted**, and Blood is new and unaudited. [Security](https://hemo.kartik-labhshetwar.workers.dev/docs/security) explains how to protect the link.

## Speed

| | hemo | frp | bore | chisel |
| --- | --- | --- | --- | --- |
| One download, 60 ms delay | 54 MB/s | 56 MB/s | 43 MB/s | 44 MB/s |
| Eight downloads at once, 60 ms delay | 68 MB/s | 66 MB/s | 108 MB/s | 63 MB/s |
| Requests/s, no delay, 64 connections | 24,640 | 16,000 | 33,210 | 23,940 |
| Memory, relay and client | 3.2 MB | 55.5 MB | 4.2 MB | 47.3 MB |

Medians of 5 runs of version 0.1.0 on a 2-CPU Linux machine. frp and chisel encrypt their link, hemo and bore do not. [Method and caveats](https://hemo.kartik-labhshetwar.workers.dev/docs/benchmarks).

## Contribute

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to build and test hemo. License: [Apache-2.0](LICENSE).
