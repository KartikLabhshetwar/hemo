# Contributing

Bug reports and small, focused pull requests are welcome. For a larger change, open an issue first so that we can agree on the approach.

Report security problems privately with [GitHub's form](https://github.com/KartikLabhshetwar/hemo/security/advisories/new) and not in an issue.

## Set up

Install Clang and [Blood](https://blood-lang.org), in the version that `package.blood` names. Blood changes with every release, so another version may not compile hemo.

```sh
blood test
blood build -o hemo
python3 tests/smoke.py ./hemo
```

The tests take about 5 seconds. The smoke test runs the real program and takes about 10.

CI runs all of this on macOS, Linux and Windows.

## Find your way around

| File | Job |
| --- | --- |
| `src/main.blood` | Command line |
| `src/relay.blood` | The public side: accepts visitors and clients |
| `src/agent.blood` | The client: connects to the relay and to the local service |
| `src/flow.blood` | Flow control and heartbeats, shared by both |
| `src/wire.blood` | The frame format. [The protocol page](site/content/docs/protocol.mdx) describes it |
| `src/http1.blood` | Parses HTTP/1.1 heads and follows body framing |
| `src/auth.blood` | The token challenge |
| `src/socks.blood` | Non-blocking sockets on top of Blood's poller |
| `src/inspect.blood` | The page at port 4040 |
| `site/` | The documentation website |
| `bench/run.py` | The comparison with other tunnels |

The relay and the client each run on one thread. Nothing may block, and every buffer needs a bound.

## Write a change

- Test behaviour, not internals. A bug fix comes with a test that fails without it.
- `src/tunnel_tests.blood` runs a relay, a client, a service and visitors in one process. Use its simulated clock for anything that involves waiting.
- Do not write code comments. Choose names that explain themselves. A doc comment is one line.
- Keep the wire format compatible, or raise the version in `src/wire.blood`.
- If you change an option, a limit or a message, change the docs in the same pull request.

## Work on the site

```sh
cd site
pnpm install
pnpm dev
```

`pnpm build` writes a static website to `site/out`, and `npx wrangler deploy` publishes it to [Cloudflare](https://hemo.kartik-labhshetwar.workers.dev). To host it elsewhere, change `siteUrl` in `site/lib/shared.ts`, so that link previews work. `site/package.blood` looks odd, but it keeps `blood` from reading `node_modules`.

## Run the benchmark

`bench/run.py` needs Linux, root, nginx and curl, plus a directory with `hemo`, [`frps` and `frpc`](https://github.com/fatedier/frp), [`bore`](https://github.com/ekzhang/bore), [`chisel`](https://github.com/jpillora/chisel) and [`oha`](https://github.com/hatoo/oha):

```sh
sudo python3 bench/run.py --bin <directory>
```

A full run takes about 20 minutes. Use a quiet machine, or start the `Benchmark` workflow on GitHub.

## Release

1. Set the version in `package.blood` and in `src/main.blood`.
2. Push a tag with the same version, such as `v0.1.0`.

CI tests every platform, tries both install scripts, and publishes the files with their checksums.

By contributing, you agree that your work is licensed under [Apache-2.0](LICENSE).
