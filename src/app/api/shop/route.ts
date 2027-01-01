import { NextRequest, NextResponse } from "next/server";
import * as q from "./queries";
import type { Cart, Connection, Product, Variant } from "./types";

type Basket = Cart & { id: string; checkoutUrl: string };
type Result = {
  cart: Basket | null;
  userErrors: { message: string }[];
  warnings: { message: string }[];
};
const domain = process.env.SHOPIFY_STORE_DOMAIN?.trim();
const demo = domain === "mock.shop" && process.env.NODE_ENV === "development";
const cookie = "noodlin-cart-" + domain?.split(".")[0];

class LockedStore extends Error {}

async function request<T>(query: string, variables: object): Promise<T> {
  const token = process.env.SHOPIFY_STOREFRONT_TOKEN;
  const res = await fetch(
    demo
      ? "https://mock.shop/api"
      : `https://${domain}/api/2026-10/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(!demo && token
          ? { "X-Shopify-Storefront-Access-Token": token }
          : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({ query, variables }),
    },
  );
  const json = await res.json();
  if (
    json.errors?.some(
      (e: { message: string }) =>
        e.message === "Online Store channel is locked.",
    )
  )
    throw new LockedStore();
  if (!res.ok || json.errors?.length || !json.data) throw Error();
  return json.data;
}

async function catalog(handle: string) {
  const products: Product[] = [];
  let after: string | null = null;
  do {
    const response: { collection: { products: Connection<Product> } | null } =
      await request(q.collection, { handle, after });
    if (!response.collection) return [];
    const page: Connection<Product> = response.collection.products;
    for (const p of page.nodes) {
      while (p.variants.pageInfo.hasNextPage) {
        const more = await request<{
          product: { variants: Connection<Variant> };
        }>(q.variants, {
          handle: p.handle,
          after: p.variants.pageInfo.endCursor,
        });
        p.variants.nodes.push(...more.product.variants.nodes);
        p.variants.pageInfo = more.product.variants.pageInfo;
      }
      if (p.variants.nodes.length) products.push(p);
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return products;
}

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: NextRequest) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return error("Invalid request", 403);
  if (!domain) return NextResponse.json({ preview: true });
  if (!demo && !/^[a-z0-9-]+\.myshopify\.com$/i.test(domain))
    return error("Check the Shopify store domain.", 503);
  try {
    const potteryEnabled = demo || !!process.env.SHOPIFY_POTTERY_COLLECTION;
    const { action, id, quantity } = await req.json();
    if (action === "pottery" || action === "merch") {
      if (action === "pottery" && !potteryEnabled)
        return NextResponse.json({ products: [] });
      const handle =
        action === "merch"
          ? process.env.SHOPIFY_MERCH_COLLECTION ||
            (demo ? "tops" : "studio-wear")
          : process.env.SHOPIFY_POTTERY_COLLECTION ||
            (demo ? "accessories" : "pottery");
      return NextResponse.json({ products: await catalog(handle), demo });
    }
    const cartId = req.cookies.get(cookie)?.value;
    let cart: Basket | null = null;
    let message = "";
    if (action === "cart" || action === "checkout") {
      if (cartId)
        cart = (await request<{ cart: Basket | null }>(q.cart, { cartId }))
          .cart;
    } else {
      let result: Result;
      if (
        action === "add" &&
        typeof id === "string" &&
        /^gid:\/\/shopify\/ProductVariant\/\d+$/.test(id)
      ) {
        ({ result } = await request<{ result: Result }>(
          cartId ? q.add : q.create,
          { cartId, lines: [{ merchandiseId: id, quantity: 1 }] },
        ));
      } else if (
        action === "change" &&
        cartId &&
        typeof id === "string" &&
        id.startsWith("gid://shopify/CartLine/") &&
        Number.isSafeInteger(quantity) &&
        quantity >= 0
      ) {
        ({ result } = await request<{ result: Result }>(
          quantity ? q.update : q.remove,
          quantity
            ? { cartId, lines: [{ id, quantity }] }
            : { cartId, lineIds: [id] },
        ));
      } else return error("Reload the cart and try again.");
      if (result.userErrors.length)
        return error(result.userErrors[0].message, 422);
      cart = result.cart;
      if (!cart) throw Error();
      message = result.warnings.map((w) => w.message).join(" ");
    }
    if (cart?.lines.pageInfo.hasNextPage)
      message = "Open Shopify checkout to review the rest of your cart.";
    if (!cart && cartId)
      message = "Your previous cart expired. Please add your items again.";
    const checkout =
      action === "checkout" &&
      cart?.totalQuantity &&
      cart.lines.nodes.every((line) => line.merchandise.availableForSale) &&
      cart.checkoutUrl.startsWith("https://")
        ? cart.checkoutUrl
        : undefined;
    const res = NextResponse.json({
      demo,
      message,
      potteryEnabled,
      checkout,
      cart: cart && {
        totalQuantity: cart.totalQuantity,
        lines: cart.lines,
        cost: cart.cost,
      },
    });
    if (cart && cart.id !== cartId)
      res.cookies.set(cookie, cart.id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/shop",
        maxAge: 864000,
      });
    else if (!cart && cartId)
      res.cookies.delete({ name: cookie, path: "/api/shop" });
    return res;
  } catch (err) {
    if (err instanceof LockedStore)
      return error(
        process.env.NODE_ENV === "development"
          ? "Shopify is locked. Set SHOPIFY_STOREFRONT_TOKEN in .env.local to your Headless public Storefront token."
          : "The shop isn’t open yet. Please check back soon.",
        503,
      );
    return error("Shopify couldn’t load the shop. Please try again.", 502);
  }
}
