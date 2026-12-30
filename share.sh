#!/bin/bash
set -euo pipefail

service=${1:?usage: share.sh PORT [hemo http options]}
shift
command -v hemo >/dev/null || { echo "install hemo first: https://hemo.kartik-labhshetwar.workers.dev/docs/install" >&2; exit 1; }
hemo http --help | grep basic-auth >/dev/null || { echo "$(hemo --version) is too old, install the current one: https://hemo.kartik-labhshetwar.workers.dev/docs/install" >&2; exit 1; }
command -v ssh >/dev/null || { echo "share.sh needs ssh" >&2; exit 1; }

public=$((20000 + RANDOM % 10000))
control=$((public + 10000))
log=$(mktemp)
HEMO_TOKEN=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
export HEMO_TOKEN
trap 'kill $(jobs -p) 2>/dev/null || true; rm -f "$log"' EXIT
trap 'exit 130' INT TERM

ssh -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes \
  -R "80:127.0.0.1:$public" nokey@localhost.run >"$log" 2>&1 </dev/null &

name=
for _ in $(seq 30); do
  name=$(grep -aoE '[a-z0-9]+(\.app)?\.lhr\.life' "$log" | tail -1 || true)
  [ -n "$name" ] && break
  sleep 1
done
[ -n "$name" ] || { echo "localhost.run gave no address:" >&2; cat "$log" >&2; exit 1; }

hemo server --domain "${name#*.}" --https --http "127.0.0.1:$public" --control "127.0.0.1:$control" >/dev/null 2>&1 &
sleep 1
hemo http "$service" --server "127.0.0.1:$control" --subdomain "${name%%.*}" "$@" &
wait $!
