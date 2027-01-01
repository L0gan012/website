"use client";
import { StoreDialog, store } from "./StoreDialog";
import type { ShirtColor } from "./longSleeve";
import { order, paths, signs } from "./doors";
import { rooms, type Room } from "./workshops";
import { useCallback, useEffect, useRef, useState } from "react";
import { DesignActions } from "./designs";
import { decode } from "./vessel";
import VesselControls from "./VesselControls";
import Image from "next/image";
import { studio, initial } from "./studio";

function Icon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

const roomIcons: Record<Room, string> = {
  pottery:
    "M8 3h8m-7 0c2 6-6 6-5 12q.5 4 5 6h6q4.5-2 5-6c1-6-7-6-5-12M5 12q7 3 14 0M5 16q7 3 14 0",
  bedroom:
    "M3 5v15m18 0v-7a3 3 0 0 0-3-3h-7v6M3 16h18M8 11a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0",
  wood: "M3 21V8l9-5 9 5v13M6 21V10h12v11M6 14h12M6 18h12",
  lab: "M3 4h18v13H3zM12 17v3m-4 0h8M9 8l-2 2 2 2m6-4 2 2-2 2",
  lounge:
    "M5 11V7q0-3 3-3h8q3 0 3 3v4M3 16v-4a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4q0 3-3 3H6q-3 0-3-3M6 19v2m12-2v2",
  kitchen: "M4 3v5q0 3 3 3t3-3V3M7 3v18M19 21V3q-5 2-5 10h5",
};
const mobileRooms: Room[] = [
  "pottery",
  "bedroom",
  "wood",
  "lab",
  "lounge",
  "kitchen",
];

type Panel = "merch" | "kiln" | number | "cart" | "collection";
const minBrush = 4,
  maxBrush = 28;

export default function Home() {
  const [panel, open] = useState<Panel | null>(null);
  const [shirtColor, setShirtColor] = useState<ShirtColor>("cream");
  const [room, setRoom] = useState<Room>("pottery");
  const [running, run] = useState(true);
  const [house, setHouse] = useState(true);
  const pottery = room === "pottery";
  const go = useCallback((destination: Room) => {
    setHouse(false);
    setRoom(destination);
    run(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const [wheelUsed, setWheelUsed] = useState(false);
  const [potteryEnabled, setPotteryEnabled] = useState(false);
  const [shopUsed, setShopUsed] = useState(false);
  // Fast Refresh can preserve a scene created by an older studio module.
  const createStudio = studio;
  const [active, setActive] = useState<{
    factory: typeof studio;
    scene: ReturnType<typeof studio>;
  } | null>(null);
  const shop = active?.factory === createStudio ? active.scene : null;
  const [cart, setCart] = useState<Record<number, number>>({});
  const [preview, setPreview] = useState<boolean>();
  const [liveCount, setLiveCount] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    store("cart", undefined, undefined, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPreview(!!data.preview);
        setPotteryEnabled(!!data.preview || !!data.potteryEnabled);
        setLiveCount(data.cart?.totalQuantity ?? 0);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreview(false);
      });
    return () => controller.abort();
  }, []);
  const count = !preview
    ? liveCount
    : Object.values(cart).reduce((a, b) => a + b, 0);
  function adjust(id: number, amount: number) {
    const next = { ...cart, [id]: Math.max(0, (cart[id] || 0) + amount) };
    setCart(next);
    try {
      localStorage.setItem("kiln-cart-v1", JSON.stringify(next));
    } catch {}
  }
  const upstairs = useRef<HTMLButtonElement>(null);
  const roomTip = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    label = useRef<HTMLButtonElement>(null),
    shelf = useRef<HTMLButtonElement>(null),
    kilnTip = useRef<HTMLButtonElement>(null);
  const [editing, edit] = useState(false),
    [design, change] = useState(initial),
    [help, show] = useState(false);
  const [kilnUsed, setKilnUsed] = useState(false);
  const [spinning, setSpinning] = useState(true);
  const [brush, setBrush] = useState(12);
  const [undo, setUndo] = useState<(typeof initial)[]>([]);
  useEffect(() => {
    const scene = createStudio(
      canvas.current!,
      roomTip.current!,
      upstairs.current!,
      label.current!,
      shelf.current!,
      kilnTip.current!,
      () => edit(true),
      open,
      change,
      (before) => setUndo((history) => [...history.slice(-29), before]),
      (steps) =>
        setBrush((size) =>
          Math.max(minBrush, Math.min(maxBrush, size + steps)),
        ),
      () => {
        setKilnUsed(true);
        open("kiln");
      },
      () => run((on) => !on),
      go,
    );
    setActive({ factory: createStudio, scene });
    try {
      const saved = JSON.parse(localStorage.getItem("kiln-cart-v1") || "{}");
      const restored: Record<number, number> = {};
      scene.products.forEach((_, id) => {
        if (Number.isSafeInteger(saved[id]) && saved[id] > 0)
          restored[id] = saved[id];
      });
      setCart(restored);
    } catch {}
    function openShared() {
      const hash = location.hash;
      if (!hash.startsWith("#vessel=")) return;
      const shared = decode(hash.slice(8));
      if (shared) {
        setUndo([]);
        setHouse(false);
        setRoom("pottery");
        change(shared);
        edit(true);
        open(null);
        history.replaceState(
          history.state,
          "",
          location.pathname + location.search,
        );
      }
    }
    openShared();
    window.addEventListener("hashchange", openShared);
    return () => {
      window.removeEventListener("hashchange", openShared);
      scene.dispose();
    };
  }, [createStudio, go]);
  useEffect(() => shop?.changeShirt(shirtColor), [shop, shirtColor]);
  useEffect(() => shop?.switchRoom(room, house), [shop, room, house]);
  useEffect(
    () => shop?.enablePotteryShop(potteryEnabled),
    [shop, potteryEnabled],
  );
  useEffect(() => shop?.run(running), [shop, running]);
  useEffect(() => shop?.edit(editing), [shop, editing]);
  useEffect(() => shop?.setBrush(brush / 100), [brush, shop]);
  useEffect(() => shop?.spin(spinning), [shop, spinning]);
  useEffect(() => shop?.change(design), [shop, design]);

  return (
    <main>
      <canvas
        ref={canvas}
        aria-label={house ? "House and garden" : rooms[room]}
      />
      <div className="room-tip" hidden ref={roomTip} />
      <button
        ref={upstairs}
        className="upstairs"
        hidden={!house}
        onClick={() => go("bedroom")}
      >
        <Icon path="M3 19h6v-5h5V9h6V4M4 11l7-7M4 4h7v7" />
        Bedroom
      </button>
      <header>
        <picture>
          {!house &&
            (room === "bedroom" ||
              room === "lab" ||
              pottery ||
              room === "wood") && (
              <source
                media="(max-aspect-ratio: 4/5)"
                srcSet="/noodlin-wordmark-apricot.svg"
              />
            )}
          <Image
            className="brand"
            src="/noodlin-wordmark.svg"
            alt="Noodlin"
            width={1000}
            height={272}
            unoptimized
          />
        </picture>
        {house && (
          <button className="merch-shortcut" onClick={() => open("merch")}>
            Merch
          </button>
        )}
        <button
          className="cart"
          aria-label={`Cart, ${count} items`}
          onClick={() => open("cart")}
        >
          <Icon path="M5 7h14l1 14H4L5 7ZM9 9V6a3 3 0 0 1 6 0v3" />
          {count}
        </button>
        <button aria-label="Studio guide" onClick={() => show(true)}>
          <Icon path="M8 9a4 4 0 1 1 6 3.5Q12 13.5 12 16M12 20v-.5" />
        </button>
      </header>
      <button
        className="start"
        hidden={house || !pottery || editing || wheelUsed}
        ref={label}
        onClick={() => {
          setWheelUsed(true);
          edit(true);
        }}
      >
        Start throwing <Icon path="M5 19 18 6M6 6h12v12" />
      </button>
      <button
        className="start shelf"
        ref={shelf}
        hidden={
          !potteryEnabled || house || !pottery || editing || !shop || shopUsed
        }
        onClick={() => {
          setShopUsed(true);
          open("collection");
        }}
      >
        Shop <Icon path="M5 19 18 6M6 6h12v12" />
      </button>
      <button
        ref={kilnTip}
        className="kiln-tip"
        hidden={house || !pottery || !shop || editing || kilnUsed}
        onClick={() => {
          setKilnUsed(true);
          open("kiln");
        }}
      >
        Coming soon <Icon path="M5 19 18 6M6 6h12v12" />
      </button>
      {!editing &&
        (house ? (
          <nav className="mobile-rooms" aria-label="Explore rooms">
            <h2>Explore the house</h2>
            <div>
              {mobileRooms.map((id) => (
                <button key={id} onClick={() => go(id)}>
                  <Icon path={roomIcons[id]} />
                  {signs[id]}
                </button>
              ))}
            </div>
          </nav>
        ) : (
          <nav className="mobile-dock" aria-label="Studio controls">
            <button aria-label="House view" onClick={() => setHouse(true)}>
              <Icon path="M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7" />
            </button>
            {pottery ? (
              <button onClick={() => edit(true)}>Start throwing</button>
            ) : room === "bedroom" ? (
              <button onClick={() => open("merch")}>Shop the closet</button>
            ) : room === "wood" || room === "lab" ? (
              <button onClick={() => run(!running)}>
                {running ? "Pause" : "Start"}{" "}
                {room === "wood" ? "lathe" : "printer"}
              </button>
            ) : (
              <button
                onClick={() => go(room === "lounge" ? "bedroom" : "lounge")}
              >
                {room === "lounge" ? "Upstairs ↗" : "Living room ↗"}
              </button>
            )}
            <label>
              Rooms <Icon path="m6 9 6 6 6-6" />
              <select
                aria-label="Switch room"
                value={room}
                onChange={(e) => go(e.target.value as Room)}
              >
                {mobileRooms.map((id) => (
                  <option value={id} key={id}>
                    {signs[id]}
                  </option>
                ))}
              </select>
            </label>
          </nav>
        ))}
      {!editing ? (
        <>
          {house ? (
            <nav className="room-links" aria-label="Choose a room">
              {order.map((id) => (
                <button
                  key={id}
                  onFocus={() => shop?.focusRoom(id)}
                  onBlur={() => shop?.focusRoom()}
                  onClick={() => go(id)}
                >
                  {signs[id]}
                </button>
              ))}
            </nav>
          ) : (
            <nav className="exits" aria-label="Connecting rooms">
              {paths[room].map(
                (id, i) =>
                  id && (
                    <button
                      className={i ? "right" : "left"}
                      key={i}
                      aria-label={"Go to " + rooms[id]}
                      title={rooms[id]}
                      onClick={() => go(id)}
                    >
                      <Icon
                        path={
                          i ? "M5 12h14m-6-6 6 6-6 6" : "M19 12H5m6-6-6 6 6 6"
                        }
                      />
                      {signs[id]}
                    </button>
                  ),
              )}
            </nav>
          )}
          <button
            hidden={house}
            className="room-picker"
            aria-pressed={house}
            onClick={() => setHouse(!house)}
          >
            <Icon path="M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7" />
            House view
          </button>
          {!house && room === "bedroom" && (
            <>
              <div
                className="shirt-switch"
                role="group"
                aria-label="Shirt color"
              >
                {(["cream", "charcoal"] as const).map((color) => (
                  <button
                    key={color}
                    className={color}
                    aria-label={color}
                    title={color}
                    aria-pressed={color === shirtColor}
                    onClick={() => setShirtColor(color)}
                  />
                ))}
              </div>
              <button className="machine-control" onClick={() => open("merch")}>
                Shop the closet ↗
              </button>
            </>
          )}
          {!house && room === "lounge" && (
            <button className="stairs" onClick={() => go("bedroom")}>
              ↑ Bedroom
            </button>
          )}
          {!house && room === "lounge" && (
            <button className="machine-control" onClick={() => go("pottery")}>
              Pottery shed ↗
            </button>
          )}
          {!house && (room === "wood" || room === "lab") && (
            <button
              className="machine-control"
              onClick={() => run((on) => !on)}
            >
              {running ? "Ⅱ Pause" : "▶ Start"}{" "}
              {room === "wood" ? "lathe" : "printer"}
            </button>
          )}
          <div className="hint">
            <Icon path="M8 3 4 7l4 4M4 7h16M16 13l4 4-4 4M20 17H4" />
            {house ? "Drag to orbit · Select a room" : "Drag to rotate 360°"}
          </div>
          <div className="zoom">
            {[-1, 1].map((i) => (
              <button
                key={i}
                aria-label={i < 0 ? "Zoom in" : "Zoom out"}
                onClick={() => shop?.zoom(i * 0.12)}
              >
                <Icon path={i < 0 ? "M5 12h14M12 5v14" : "M5 12h14"} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <aside>
          <div className="wheel-tools">
            <button className="back" onClick={() => edit(false)}>
              ← Back to studio
            </button>
            <button className="spin" onClick={() => setSpinning(!spinning)}>
              {spinning ? "Ⅱ Pause" : "▶ Spin"}
            </button>
          </div>
          <h1>Shape your vessel</h1>
          <p className="drag-tip">
            Drag the clay to shape it. Use the slider to resize the brush.
          </p>
          <div className="brush">
            <label>
              Brush size
              <input
                type="range"
                min={minBrush}
                max={maxBrush}
                value={brush}
                onChange={(e) => setBrush(+e.target.value)}
              />
            </label>
            <button
              disabled={!undo.length}
              onClick={() => {
                change({ ...undo[undo.length - 1], scale: design.scale });
                setUndo(undo.slice(0, -1));
              }}
            >
              ↶ Undo
            </button>
          </div>
          <VesselControls design={design} change={change} />
          {shop && (
            <DesignActions
              design={design}
              load={(d) => {
                setUndo([]);
                change(d);
              }}
              preview={shop.preview}
            />
          )}
        </aside>
      )}
      {shop &&
        panel !== null &&
        (panel === "kiln" || preview ? (
          <Shop
            key={panel}
            shop={shop}
            panel={panel}
            cart={cart}
            adjust={adjust}
            open={open}
          />
        ) : (
          preview !== undefined && (
            <StoreDialog
              key={panel}
              section={
                panel === "cart"
                  ? "cart"
                  : panel === "merch" ||
                      (typeof panel === "number" && shop.products[panel]?.merch)
                    ? "merch"
                    : "pottery"
              }
              slot={
                typeof panel === "number"
                  ? shop.products
                      .slice(0, panel)
                      .filter((p) => !!p.merch === !!shop.products[panel].merch)
                      .length
                  : undefined
              }
              onCount={setLiveCount}
              potteryEnabled={potteryEnabled}
              previewMerch={() =>
                shop.products.flatMap((p, id) =>
                  p.merch ? [{ name: p.name, src: shop.picture(id, 0) }] : [],
                )
              }
              notice={notice}
              close={() => {
                setNotice("");
                open(null);
              }}
              go={(section, message) => {
                setNotice(message || "");
                open(section === "pottery" ? "collection" : section);
              }}
            />
          )
        ))}
      {help && (
        <div className="overlay" onClick={() => show(false)}>
          <article role="dialog" aria-label="Studio guide">
            <h1>Studio guide</h1>
            <p>
              In House view, hover to identify a room and select it to enter.
              Drag to rotate 360°. Select a door or use the arrows to move next
              door. Choose House view to see the property and enter any room.
            </p>
            {room === "bedroom" ? (
              <p>
                Select a piece in the open closet or choose Shop the closet to
                browse Noodlin merch.
              </p>
            ) : house || room === "lounge" || room === "kitchen" ? (
              <p>
                Select the spiral stairs in the living room to shop the closet.
                The kitchen connects the garage to the living room. The living
                room leads to the office, and its garden door leads to the
                pottery shed.
              </p>
            ) : pottery ? (
              <>
                <p>
                  {potteryEnabled &&
                    "Select a pot on the back shelves to shop. "}
                  Drag to look around and use + or − to zoom. Select the wheel
                  to start throwing. The kiln glows when new pieces are coming
                  soon.
                </p>
                <p>
                  Drag the clay away from its center to widen it or inward to
                  narrow it. Drag vertically to shift the curve or lift the rim.
                  Drag outside the vessel to inspect the rim. Save your design
                  or submit a commission request.
                </p>
              </>
            ) : (
              <p>
                Drag to explore and use + or − to zoom. Click the{" "}
                {room === "wood" ? "lathe" : "3D printer"} to pause or restart
                it.
              </p>
            )}
            <button autoFocus onClick={() => show(false)}>
              Got it
            </button>
          </article>
        </div>
      )}
    </main>
  );
}

function Shop({
  shop,
  panel,
  cart,
  adjust,
  open,
}: {
  shop: ReturnType<typeof studio>;
  panel: Panel;
  cart: Record<number, number>;
  adjust: (id: number, n: number) => void;
  open: (id: Panel | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState(0);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const items = shop.products.flatMap((p, id) =>
    cart[id] ? [{ ...p, id, qty: cart[id] }] : [],
  );

  const product = typeof panel === "number" ? shop.products[panel] : null;
  const names = product?.merch
    ? ["Front", "Left", "Right"]
    : ["Front", "Angled", "Overhead"];
  const merch = panel === "merch" || product?.merch === true;
  const title = merch ? "Shop the closet" : "Shop the shelves";
  return (
    <dialog
      ref={dialog}
      aria-label={
        panel === "kiln"
          ? "Coming soon"
          : panel === "collection" || panel === "merch"
            ? title
            : (product?.name ?? "Your cart")
      }
      onCancel={() => open(null)}
      onClick={(e) => {
        if (e.target === dialog.current) open(null);
      }}
    >
      <div className="shop">
        <button className="close" aria-label="Close" onClick={() => open(null)}>
          ×
        </button>
        {panel !== "kiln" && (
          <div className="store-note">
            Studio preview · Checkout unavailable
          </div>
        )}
        {panel === "kiln" ? (
          <div className="coming-soon">
            <h1>Coming soon</h1>
          </div>
        ) : panel === "collection" || panel === "merch" ? (
          <div className="collection">
            <h1>{title}</h1>
            <div className={merch ? "pieces merch" : "pieces"}>
              {shop.products.map(
                ({ name, price, merch: item }, id) =>
                  !!item === merch && (
                    <button key={id} onClick={() => open(id)}>
                      <Image
                        unoptimized
                        width={200}
                        height={200}
                        alt=""
                        src={shop.picture(id, 0)}
                      />
                      {name}
                      <span>${price}</span>
                    </button>
                  ),
              )}
            </div>
          </div>
        ) : product && typeof panel === "number" ? (
          <div className="detail">
            <div className="gallery">
              <Image
                unoptimized
                width={640}
                height={640}
                src={shop.picture(panel, view)}
                alt={product.name + " — " + names[view] + " view"}
              />
              <div className="thumbs">
                {names.map((name, i) => (
                  <button
                    key={name}
                    aria-label={name + " view"}
                    aria-pressed={i === view}
                    onClick={() => setView(i)}
                  >
                    <Image
                      unoptimized
                      src={shop.picture(panel, i)}
                      alt=""
                      width={55}
                      height={55}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="info">
              <button
                className="back"
                onClick={() => open(merch ? "merch" : "collection")}
              >
                ← {title}
              </button>
              <h1>{product.name}</h1>
              <strong>${product.price}</strong>
              <p>{product.description}</p>
              <button
                className="primary"
                onClick={() => {
                  adjust(panel, 1);
                  open("cart");
                }}
              >
                Add to cart
              </button>
              {cart[panel] > 0 && (
                <button className="link" onClick={() => open("cart")}>
                  View cart ({cart[panel]} of this piece)
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="basket">
            <h1>Your cart</h1>
            {!items.length && (
              <p>
                Your cart is empty. Browse the pottery shelves or the bedroom
                closet to find something you like.
              </p>
            )}
            {items.map(({ id, name, price, qty }) => (
              <div className="row" key={id}>
                <button onClick={() => open(id)}>
                  <Image
                    unoptimized
                    width={70}
                    height={70}
                    src={shop.picture(id, 0)}
                    alt={name}
                  />
                </button>
                <div>
                  <button onClick={() => open(id)}>{name}</button>
                  <div className="qty">
                    <button
                      aria-label={"Decrease " + name}
                      onClick={() => adjust(id, -1)}
                    >
                      −
                    </button>
                    {qty}
                    <button
                      aria-label={"Increase " + name}
                      onClick={() => adjust(id, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <strong>${price * qty}</strong>
              </div>
            ))}
            {!!items.length && (
              <section className="total">
                Subtotal{" "}
                <strong>
                  ${items.reduce((sum, p) => sum + p.price * p.qty, 0)}
                </strong>
              </section>
            )}
            <button className="primary" onClick={() => open(null)}>
              Back to studio
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
