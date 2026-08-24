import assert from "node:assert/strict";
import { after, test } from "node:test";
import { OpenFeature } from "@openfeature/server-sdk";
import { quoteCheckout } from "../src/checkout.js";
import { FLAGS } from "../src/flags.js";
import { cart, inMemoryCheckoutFlags, withClient } from "./helpers.js";

after(async () => {
  await OpenFeature.clearProviders();
});

test("classic path holds inventory when the flag is off", async () => {
  await withClient(inMemoryCheckoutFlags(), async (client) => {
    const result = await quoteCheckout(client, cart({ targetingKey: "user-retail" }));
    assert.equal(result.status, 200);
    assert.equal(result.body.path, "classic");
    assert.deepEqual(result.body.inventoryHold, {
      status: "reserved",
      skus: ["sku-notebook"],
    });
    assert.equal(result.body.subtotalCents, 9980);
    assert.equal(result.body.surchargeCents, 0);
    assert.equal(result.body.totalCents, 9980);
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].value, false);
  });
});

test("express lane is a real fork: no inventory hold", async () => {
  await withClient(inMemoryCheckoutFlags(), async (client) => {
    const result = await quoteCheckout(client, cart({ targetingKey: "user-beta-1" }));
    assert.equal(result.status, 200);
    assert.equal(result.body.path, "express");
    assert.equal(result.body.inventoryHold, null);
    assert.equal(result.body.evaluation[FLAGS.EXPRESS_LANE].value, true);
  });
});

test("surcharge flag changes the quote without a deploy", async () => {
  await withClient(inMemoryCheckoutFlags({ surchargeVariant: "surge" }), async (client) => {
    const result = await quoteCheckout(client, cart({ targetingKey: "user-retail" }));
    assert.equal(result.body.surchargeCents, 150);
    assert.equal(result.body.totalCents, 10130);
  });
});

test("empty cart is 400 before any flag evaluation matters", async () => {
  await withClient(inMemoryCheckoutFlags(), async (client) => {
    const result = await quoteCheckout(client, { targetingKey: "user-beta-1", items: [] });
    assert.equal(result.status, 400);
    assert.equal(result.body.error, "EMPTY_CART");
  });
});
