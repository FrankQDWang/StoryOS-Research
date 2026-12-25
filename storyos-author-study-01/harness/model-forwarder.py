#!/usr/bin/env python3
"""Carries the TLS connections of the Worker to the model host through the session HTTPS proxy.

The model client of StoryOS ignores proxy settings by design, and this container resolves and routes outbound
hosts only through its session proxy. This forwarder listens on 127.0.0.1:443, and /etc/hosts points the model
host at it. For each connection it opens one CONNECT tunnel through the proxy and copies bytes in both directions.
It reads and changes no payload, and it adds no credential: the proxy still applies its host policy and adds the key.
"""
import asyncio
import os
import sys
import urllib.parse

HOST = "ark.cn-beijing.volces.com"
proxy = urllib.parse.urlparse(os.environ["HTTPS_PROXY"])


async def pipe(reader, writer):
    try:
        while data := await reader.read(65536):
            writer.write(data)
            await writer.drain()
    except (ConnectionError, asyncio.CancelledError):
        pass
    finally:
        try:
            writer.close()
        except Exception:
            pass


async def handle(reader, writer):
    try:
        up_reader, up_writer = await asyncio.open_connection(proxy.hostname, proxy.port)
        up_writer.write(f"CONNECT {HOST}:443 HTTP/1.1\r\nHost: {HOST}:443\r\n\r\n".encode())
        await up_writer.drain()
        head = await up_reader.readuntil(b"\r\n\r\n")
        status = head.split(b"\r\n", 1)[0].decode(errors="replace")
        if " 200" not in status:
            print(f"tunnel refused: {status}", file=sys.stderr, flush=True)
            writer.close()
            up_writer.close()
            return
    except Exception as error:  # The Worker sees a closed connection, which it reports as not submitted.
        print(f"tunnel failed: {type(error).__name__}", file=sys.stderr, flush=True)
        writer.close()
        return
    await asyncio.gather(pipe(reader, up_writer), pipe(up_reader, writer))


async def main():
    server = await asyncio.start_server(handle, "127.0.0.1", 443)
    print("forwarder listens on 127.0.0.1:443", file=sys.stderr, flush=True)
    async with server:
        await server.serve_forever()


asyncio.run(main())
