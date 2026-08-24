import assert from "node:assert/strict";
import { after, test } from "node:test";
import { OpenFeature } from "@openfeature/server-sdk";
import { quoteCheckout } from "../src/checkout.js";
import { FLAGS, defaultFlagsPath } from "../src/flags.js";
import { FileFlagProvider } from "../src/providers/file-provider.js";
import { cart, inMemoryCheckoutFlags, withClient } from "./helpers.js";

after(async () => {
  await OpenFeature.clearProviders();
});

test("file provider targets allow-listed targetingKey", async () => {
  await withClient(FileFlagProvider.fromFile(defaultFlagsPath()), async (client) => {
    const result = await quoteCheckout(client, cart({ targetingKey: "user-beta-2" }));
    assert.equal(result.body.path, "express");
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].reason, "TARGETING_MATCH");
  });
});

test("file provider targets beta email domain", async () => {
  await withClient(FileFlagProvider.fromFile(defaultFlagsPath()), async (client) => {
    const result = await quoteCheckout(
      client,
      cart({ targetingKey: "anon-walk-in", email: "ana@beta.elvoro.example" }),
    );
    assert.equal(result.body.path, "express");
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].reason, "TARGETING_MATCH");
  });
});

test("everyone else stays on the default variant", async () => {
  await withClient(FileFlagProvider.fromFile(defaultFlagsPath()), async (client) => {
    const result = await quoteCheckout(
      client,
      cart({ targetingKey: "user-retail", email: "ana@shop.example" }),
    );
    assert.equal(result.body.path, "classic");
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].reason, "DEFAULT");
  });
});

test("in-memory provider uses the same evaluation API as the file provider", async () => {
  await withClient(inMemoryCheckoutFlags(), async (client) => {
    const beta = await quoteCheckout(client, cart({ targetingKey: "user-beta-1" }));
    const retail = await quoteCheckout(client, cart({ targetingKey: "user-retail" }));
    assert.equal(beta.body.path, "express");
    assert.equal(retail.body.path, "classic");
  });
});
