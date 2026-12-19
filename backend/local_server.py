"""Zero-dependency local HTTP server that routes requests through lambda_handler.handler.

Usage:
    python3 local_server.py
"""

from __future__ import annotations

import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

# Force local JSON store when running the local dev server unless explicitly overridden
os.environ.setdefault("USE_LOCAL_STORE", "true")

from lambda_handler import handler  # noqa: E402


class APIGatewayAdapter(BaseHTTPRequestHandler):
    def _dispatch(self) -> None:
        parsed = urlparse(self.path)
        content_len = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(content_len).decode("utf-8") if content_len > 0 else ""

        query_params = {k: v[0] for k, v in parse_qs(parsed.query).items() if v}
        event = {
            "requestContext": {
                "http": {
                    "method": self.command,
                    "path": parsed.path,
                }
            },
            "rawPath": parsed.path,
            "queryStringParameters": query_params,
            "headers": {k.lower(): v for k, v in self.headers.items()},
            "body": body,
        }

        response = handler(event, None)
        status_code = int(response.get("statusCode", 200))
        headers = response.get("headers") or {}
        resp_body = response.get("body", "")

        self.send_response(status_code)
        for key, value in headers.items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "OPTIONS" and resp_body:
            self.wfile.write(resp_body.encode("utf-8"))

    def do_GET(self) -> None:  # noqa: N802
        self._dispatch()

    def do_POST(self) -> None:  # noqa: N802
        self._dispatch()

    def do_PATCH(self) -> None:  # noqa: N802
        self._dispatch()

    def do_OPTIONS(self) -> None:  # noqa: N802
        self._dispatch()

    def log_message(self, format: str, *args: object) -> None:
        print(f"[WarmthBridge API] {self.command} {self.path} -> {args[1] if len(args) > 1 else ''}")


def main() -> None:
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), APIGatewayAdapter)
    print(f"WarmthBridge local Lambda API listening on http://127.0.0.1:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down local API server.")
        server.server_close()


if __name__ == "__main__":
    main()
