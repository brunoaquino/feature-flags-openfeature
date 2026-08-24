import assert from "node:assert/strict";
import { after, test } from "node:test";
import { OpenFeature } from "@openfeature/server-sdk";
import { quoteCheckout } from "../src/checkout.js";
import { FLAGS, SAFE_DEFAULTS } from "../src/flags.js";
import { BrokenFlagProvider } from "../src/providers/broken-provider.js";
import { FileFlagProvider } from "../src/providers/file-provider.js";
import { cart, withClient } from "./helpers.js";

after(async () => {
  await OpenFeature.clearProviders();
});

test("a dead provider does not take checkout down", async () => {
  await withClient(new BrokenFlagProvider(), async (client) => {
    const result = await quoteCheckout(client, cart({ targetingKey: "user-beta-1" }));
    assert.equal(result.status, 200);
    assert.equal(result.body.path, "classic");
    assert.deepEqual(result.body.inventoryHold, {
      status: "reserved",
      skus: ["sku-notebook"],
    });
    assert.equal(result.body.surchargeCents, 0);
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].value, SAFE_DEFAULTS[FLAGS.EXPRESS_LANE]);
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].reason, "ERROR");
    assert.equal(result.body.evaluation[FLAGS.SURCHARGE_BPS].value, SAFE_DEFAULTS[FLAGS.SURCHARGE_BPS]);
    assert.equal(result.body.evaluation[FLAGS.SURCHARGE_BPS].reason, "ERROR");
  });
});

test("unknown flags use the call-site default, not a guessed variant", async () => {
  await withClient(FileFlagProvider.fromObject({}), async (client) => {
    const result = await quoteCheckout(client, cart({ targetingKey: "user-beta-1" }));
    assert.equal(result.status, 200);
    assert.equal(result.body.path, "classic");
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].value, false);
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].reason, "ERROR");
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].errorCode, "FLAG_NOT_FOUND");
  });
});
