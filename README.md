# hemo

Give a port on your machine a public URL, through a relay that you host yourself. hemo does the job of ngrok with one 1 MB program and no account.

```
$ hemo http 3000 --server relay.example.com --subdomain demo
https://demo.tunnel.example.com -> localhost:3000
```

- HTTP, WebSockets, server-sent events and raw TCP
- A local page at `localhost:4040` that shows requests and replays them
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
hemo server --domain localhost
```

Open a tunnel in a second terminal, then visit `http://demo.localhost:8080`.

```sh
hemo http 3000 --subdomain demo --token <token>
```

To give it a real domain and HTTPS, follow [Host a relay](https://hemo.kartik-labhshetwar.workers.dev/docs/self-host).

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
