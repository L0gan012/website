import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Cart, Money, Product } from "./api/shop/types";

type Reply = {
  cart?: Cart | null;
  products?: Product[];
  preview?: boolean;
  potteryEnabled?: boolean;
  demo?: boolean;
  message?: string;
  checkout?: string;
  error?: string;
};
export async function store(
  action: string,
  id?: string,
  quantity?: number,
  signal?: AbortSignal,
): Promise<Reply> {
  const response = await fetch("/api/shop", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, id, quantity }),
  });
  const reply = await response.json();
  if (!response.ok) throw Error(reply.error || "Shopify is unavailable.");
  return reply;
}
const money = (p: Money) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: p.currencyCode,
  }).format(Number(p.amount));
type Section = "pottery" | "merch" | "cart";
type Props = {
  section: Section;
  slot?: number;
  onCount: (count: number) => void;
  close: () => void;
  go: (section: Section, message?: string) => void;
  potteryEnabled: boolean;
  previewMerch: () => { name: string; src: string }[];
  notice: string;
};
function Photo({
  src,
  alt,
  size = 640,
}: {
  src?: string;
  alt: string;
  size?: number;
}) {
  return src ? (
    <Image unoptimized src={src} alt={alt} width={size} height={size} />
  ) : (
    <span className="no-photo">Noodlin</span>
  );
}
export function StoreDialog({
  section,
  slot,
  onCount,
  close,
  go,
  notice,
  potteryEnabled,
  previewMerch,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Reply>();
  const [selected, select] = useState(slot);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [note, setNote] = useState(notice);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    store(section, undefined, undefined, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        if (section === "cart") onCount(result.cart?.totalQuantity ?? 0);
        if (result.message) setNote(result.message);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [section, onCount, attempt]);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [selected, error]);
  const products = data?.products ?? [];
  const item = selected === undefined ? undefined : products[selected];
  const title =
    section === "cart"
      ? "Your cart"
      : section === "merch"
        ? "Studio Wear"
        : "Shop the shelves";
  async function mutate(action: string, id?: string, quantity?: number) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      const result = await store(action, id, quantity);
      if (result.preview)
        throw Error("The store configuration changed. Reload the page.");
      onCount(result.cart?.totalQuantity ?? 0);
      if (result.checkout) {
        window.location.assign(result.checkout);
        return;
      }
      if (action === "add" && result.cart) {
        go("cart", result.message);
        return;
      }
      if (section === "cart") setData(result);
      setNote(result.message || "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const cart = data?.cart;
  return (
    <dialog
      ref={ref}
      aria-label={item?.title || title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
    >
      <div className="shop storefront">
        <button
          className="close"
          disabled={busy}
          aria-label="Close"
          onClick={close}
        >
          ×
        </button>
        {data?.demo && (
          <div className="store-note">Demo store · No real orders</div>
        )}
        {error && (
          <div className="store-note" role="alert">
            {error}{" "}
            <button
              disabled={busy}
              onClick={() => {
                setError("");
                setData(undefined);
                retry(attempt + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}
        {note && (
          <div className="store-note" role="status">
            {note}
          </div>
        )}
        {!data ? (
          <div className="basket">
            <h1>{title}</h1>
            {!error && <p role="status">Loading…</p>}
          </div>
        ) : section === "cart" ? (
          <div className="basket">
            <h1>Your cart</h1>
            {!cart?.totalQuantity ? (
              <>
                <p>Your cart is empty.</p>
                <button className="primary" onClick={() => go("merch")}>
                  Shop Studio Wear
                </button>
                {potteryEnabled && (
                  <button className="link" onClick={() => go("pottery")}>
                    Shop the shelves
                  </button>
                )}
              </>
            ) : (
              <>
                {cart.lines.nodes.map(
                  ({ id, quantity, cost, merchandise: v }) => (
                    <div className="row" key={id}>
                      <Photo size={70} src={v.image?.url} alt="" />
                      <div>
                        {v.product.title}
                        {v.title !== "Default Title" && <div>{v.title}</div>}
                        {!v.availableForSale && <div>Sold out</div>}
                        <div className="qty">
                          <button
                            disabled={busy}
                            aria-label={"Decrease " + v.product.title}
                            onClick={() => mutate("change", id, quantity - 1)}
                          >
                            −
                          </button>
                          {quantity}
                          <button
                            disabled={busy || !v.availableForSale}
                            aria-label={"Increase " + v.product.title}
                            onClick={() => mutate("change", id, quantity + 1)}
                          >
                            +
                          </button>
                          <button
                            className="remove"
                            disabled={busy}
                            onClick={() => mutate("change", id, 0)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      <strong>{money(cost.totalAmount)}</strong>
                    </div>
                  ),
                )}
                <section className="total">
                  Subtotal <strong>{money(cart.cost.subtotalAmount)}</strong>
                </section>
                <p>Shipping and taxes calculated at checkout.</p>
                <button
                  className="primary"
                  disabled={
                    busy ||
                    cart.lines.nodes.some(
                      (l) => !l.merchandise.availableForSale,
                    )
                  }
                  onClick={() => mutate("checkout")}
                >
                  {busy ? "Updating…" : "Checkout"}
                </button>
                <button className="link" onClick={close} disabled={busy}>
                  Back to studio
                </button>
              </>
            )}
          </div>
        ) : item ? (
          <Details
            key={item.handle}
            item={item}
            title={title}
            back={() => select(undefined)}
            busy={busy}
            add={(id) => mutate("add", id)}
          />
        ) : (
          <div className="collection">
            <h1>{title}</h1>
            {!products.length &&
              (section === "merch" ? (
                <>
                  <p>Coming soon. Preview the designs from the closet.</p>
                  <div className="pieces merch">
                    {previewMerch().map((p) => (
                      <figure key={p.name}>
                        <Photo src={p.src} alt="" size={260} />
                        <figcaption>{p.name}</figcaption>
                      </figure>
                    ))}
                  </div>
                </>
              ) : (
                <p>No pieces are available yet. Check back soon.</p>
              ))}
            <div className={section === "merch" ? "pieces merch" : "pieces"}>
              {products.map((p, i) => {
                const available = p.variants.nodes.filter(
                  (v) => v.availableForSale,
                );
                const prices = available.map((v) => Number(v.price.amount));
                const lowest = available.find(
                  (v) => Number(v.price.amount) === Math.min(...prices),
                );
                return (
                  <button key={p.handle} onClick={() => select(i)}>
                    <Photo size={260} src={p.images.nodes[0]?.url} alt="" />
                    {p.title}
                    <span>
                      {lowest
                        ? (new Set(prices).size > 1 ? "From " : "") +
                          money(lowest.price)
                        : "Sold out"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

function Details({
  item,
  title,
  back,
  busy,
  add,
}: {
  item: Product;
  title: string;
  back: () => void;
  busy: boolean;
  add: (id: string) => void;
}) {
  const variants = item.variants.nodes;
  const [variant, setVariant] = useState(
    variants.find((v) => v.availableForSale) || variants[0],
  );
  const [photo, setPhoto] = useState<string>();
  const photos = Array.from(
    new Set([
      ...item.images.nodes.map((i) => i.url),
      ...(variant.image ? [variant.image.url] : []),
    ]),
  );
  const src = photo || variant.image?.url || photos[0];
  return (
    <div className="detail">
      <div className="gallery">
        <Photo src={src} alt={item.title} />
        {photos.length > 1 && (
          <div className="thumbs">
            {photos.map((url, i) => (
              <button
                key={url}
                aria-label={"Photo " + (i + 1)}
                aria-pressed={url === src}
                onClick={() => setPhoto(url)}
              >
                <Photo src={url} size={55} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="info">
        <button className="back" onClick={back} disabled={busy}>
          ← {title}
        </button>
        <h1>{item.title}</h1>
        <strong>{money(variant.price)}</strong>
        {(variants.length > 1 || variant.title !== "Default Title") && (
          <label>
            Option
            <select
              disabled={busy}
              value={variant.id}
              onChange={(e) => {
                setVariant(variants[e.target.selectedIndex]);
                setPhoto(undefined);
              }}
            >
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                  {v.availableForSale ? "" : " — Sold out"}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          className="primary"
          disabled={busy || !variant.availableForSale}
          onClick={() => add(variant.id)}
        >
          {busy
            ? "Adding…"
            : variant.availableForSale
              ? "Add to cart"
              : "Sold out"}
        </button>
        <p>{item.description}</p>
      </div>
    </div>
  );
}
