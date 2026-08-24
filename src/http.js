import http from "node:http";

export function createJsonServer(handler) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "127.0.0.1"}`);
      const raw = await readBody(req);
      let body;
      if (raw.length > 0) {
        try {
          body = JSON.parse(raw);
        } catch {
          sendJson(res, 400, { error: "INVALID_JSON" });
          return;
        }
      }
      const result = await handler({
        method: req.method ?? "GET",
        url,
        body,
        headers: req.headers,
      });
      sendJson(res, result.status ?? 200, result.body ?? {});
    } catch (err) {
      sendJson(res, 500, {
        error: "INTERNAL",
        message: err instanceof Error ? err.message : "unknown",
      });
    }
  });
}

export function listen(server, port = 0, host = "127.0.0.1") {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        reject(new Error("server has no TCP address"));
        return;
      }
      resolve({ host, port: addr.port, origin: `http://${host}:${addr.port}` });
    });
  });
}

export function close(server) {
  return new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

function sendJson(res, status, payload) {
  const json = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(json),
  });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
