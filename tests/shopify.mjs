import test from "node:test";
import assert from "node:assert/strict";

// Run against an isolated local dev server pointed at Shopify's demo store.
test("Shopify demo catalog, cart and checkout", async () => {
  let cookie = "";
  async function request(action, id, quantity) {
    const response = await fetch("http://127.0.0.1:3000/api/shop", {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ action, id, quantity }),
    });
    const reply = await response.json();
    assert.equal(
      reply.demo,
      true,
      "Run npm run dev with SHOPIFY_STORE_DOMAIN=mock.shop",
    );
    assert.ok(response.ok);
    const header = response.headers.get("set-cookie");
    if (header) {
      assert.match(header, /HttpOnly/i);
      cookie = header.split(";")[0];
    }
    assert.equal(reply.cart?.id, undefined);
    return reply;
  }
  await request("cart");
  const shelves = await request("pottery");
  assert.ok(shelves.products.length);
  const closet = await request("merch");
  const variants = closet.products
    .flatMap((p) => p.variants.nodes)
    .filter((v) => v.availableForSale);
  const added = await request("add", variants[0].id);
  assert.equal(added.cart.totalQuantity, 1);
  assert.ok(cookie);
  const restored = await request("cart");
  const line = restored.cart.lines.nodes[0];
  assert.equal(line.merchandise.id, variants[0].id);
  const updated = await request("change", line.id, 2);
  assert.equal(updated.cart.totalQuantity, 2);
  const more = await request("add", variants[1].id);
  assert.equal(more.cart.totalQuantity, 3);
  const { checkout } = await request("checkout");
  assert.equal(new URL(checkout).protocol, "https:");
  for (const item of more.cart.lines.nodes) await request("change", item.id, 0);
  assert.equal((await request("cart")).cart.totalQuantity, 0);
});
