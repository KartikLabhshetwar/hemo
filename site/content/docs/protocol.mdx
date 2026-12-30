# The hemo protocol, version 1

This page describes what a hemo client and a hemo relay send each other over one TCP connection. [`src/wire.blood`](../src/wire.blood) encodes and decodes it.

All integers are big-endian.

## Preface

The client opens the connection and sends 8 bytes: the ASCII text `HEMO`, a carriage return, a line feed, and the protocol version as a `u16`. The version is 1. The relay answers any other version with `Reject` and closes the connection.

## Frame header

Everything after the preface is a sequence of frames. Each frame starts with 8 bytes.

| Bytes | Field | Rule |
| --- | --- | --- |
| 0 | tag | One of the tags in the next table |
| 1 | flags | Must be 0 |
| 2 to 3 | payload length | At most 32768, and exactly right for the tag |
| 4 to 7 | stream | 1 to 2147483647 for stream frames, 0 for the rest |

A peer that receives a frame outside these rules closes the connection. It checks the header before it waits for the payload.

## Frames

| Tag | Name | Sender | Payload |
| --- | --- | --- | --- |
| 1 | `Hello` | relay | 32-byte relay nonce |
| 2 | `Bind` | client | 32-byte client nonce, 16-byte session, 32-byte proof, kind `u8`, port `u16`, name of 0 to 63 bytes |
| 3 | `Ready` | relay | 32-byte proof, public address of up to 300 bytes |
| 4 | `Reject` | relay | reason `u8`, message of up to 200 bytes |
| 5 | `Open` | relay | none |
| 6 | `Data` | both | 1 to 32768 bytes |
| 7 | `End` | both | none |
| 8 | `Reset` | both | code `u8` |
| 9 | `Window` | both | credit `u32`, never 0 |
| 10 | `Ping` | both | 8-byte token |
| 11 | `Pong` | both | the token from the `Ping` |

Names, addresses, and messages are printable ASCII.

- **Kinds.** 0 is HTTP and 1 is TCP.
- **Reject reasons.** 0 is version, 1 is authentication, 2 is name taken, 3 is name invalid, 4 is port unavailable, and 5 is relay full.
- **Reset codes.** 0 is cancelled, 1 is refused, 2 is unreachable, and 3 is bad message.

## Handshake

1. The client sends the preface.
2. The relay sends `Hello` with a fresh random nonce.
3. The client sends `Bind`. Its proof is HMAC-SHA256, keyed with the shared token, over this text: `hemo/1 client`, a zero byte, the relay nonce, the client nonce, the session, the kind, the port, the length of the name as a `u8`, and the name.
4. The relay checks the proof and the claim. It answers with `Ready` or `Reject`.
5. The client checks the proof in `Ready`, which is HMAC-SHA256 over `hemo/1 relay`, a zero byte, both nonces, and the address. If the proof is wrong, the client stops.

The token never crosses the network. A recorded handshake is useless later because the relay nonce changes each time. The relay drops a connection that has not finished the handshake after 10 seconds.

## Names and ports

An empty name or port 0 asks the relay to choose. The relay records each name and port with the session that claimed it. The session is 16 random bytes that the client picks when it starts.

- A connection with the same session takes over the claim and closes the older connection. A client can therefore reconnect before the relay notices that the old link died.
- A connection with another session gets `Reject` while the claim is active, and for 120 seconds after its client disconnects.

## Streams

Each public HTTP request or TCP connection is one stream. The relay sends `Open` with a number higher than every earlier one on that connection. `End` says that the sender has no more bytes. `Reset` ends both directions at once. Frames for a stream that already ended are ignored. Frames for a stream that was never opened close the connection.

On an HTTP tunnel, each request head or response head is alone in one `Data` frame. Body bytes follow unchanged, with any chunk framing kept. Both sides parse every head and follow the body framing, so a message cannot run into the next one. After a `101` response, the stream carries raw bytes.

## Flow control

Each direction of a stream starts with 262144 bytes of credit. `Data` payload bytes spend it. The receiver returns credit with `Window` after it has written the bytes to its own socket. A peer that sends more than its credit, or grants more than 262144, closes the connection.

## Liveness

Each side sends `Ping` every 15 seconds. A side that hears nothing for 45 seconds closes the connection.
