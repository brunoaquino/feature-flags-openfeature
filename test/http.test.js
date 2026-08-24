import assert from "node:assert/strict";
import { after, test } from "node:test";
import { OpenFeature } from "@openfeature/server-sdk";
import { close, listen } from "../src/http.js";
import { FileFlagProvider } from "../src/providers/file-provider.js";
import { defaultFlagsPath } from "../src/flags.js";
import { createServer } from "../src/server.js";
import { CART, withClient } from "./helpers.js";

after(async () => {
  await OpenFeature.clearProviders();
});

test("POST /v1/checkout is the flagged request path", async () => {
  await withClient(FileFlagProvider.fromFile(defaultFlagsPath()), async (client) => {
    const server = createServer({ client });
    const { origin } = await listen(server, 0);
    try {
      const health = await fetch(`${origin}/health`);
      assert.equal(health.status, 200);

      const classic = await fetch(`${origin}/v1/checkout`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetingKey: "user-retail", ...CART }),
      });
      assert.equal(classic.status, 200);
      const classicBody = await classic.json();
      assert.equal(classicBody.path, "classic");

      const express = await fetch(`${origin}/v1/checkout`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetingKey: "user-beta-1", ...CART }),
      });
      assert.equal(express.status, 200);
      const expressBody = await express.json();
      assert.equal(expressBody.path, "express");
    } finally {
      await close(server);
    }
  });
});
