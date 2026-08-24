import { quoteCheckout } from "./checkout.js";
import { createJsonServer } from "./http.js";

export function createServer({ client }) {
  return createJsonServer(async ({ method, url, body }) => {
    if (method === "GET" && url.pathname === "/health") {
      return {
        status: 200,
        body: { status: "ok", service: "checkout" },
      };
    }

    if (method === "POST" && url.pathname === "/v1/checkout") {
      return quoteCheckout(client, body ?? {});
    }

    return { status: 404, body: { error: "NOT_FOUND" } };
  });
}
