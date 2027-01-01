"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { StoreDialog, store } from "./StoreDialog";
import type { Room } from "./workshops";
import "./traditional.css";

const Studio = dynamic(() => import("./StudioExperience"), {
  ssr: false,
  loading: () => (
    <div className="opening" role="status">
      Opening studio…
    </div>
  ),
});
const small = "(max-width: 900px), (max-height: 540px)";
const spaces = [
  ["pottery", "Pottery shed"],
  ["bedroom", "The closet"],
  ["wood", "Woodworking"],
  ["lab", "3D printing"],
  ["lounge", "Living room"],
  ["kitchen", "Kitchen"],
] as const;

function subscribe(refresh: () => void) {
  const media = matchMedia(small);
  media.addEventListener("change", refresh);
  window.addEventListener("hashchange", refresh);
  return () => {
    media.removeEventListener("change", refresh);
    window.removeEventListener("hashchange", refresh);
  };
}
function view() {
  const room = spaces.find(([id]) => location.hash === "#room-" + id);
  if (room) return room[0];
  if (location.hash === "#wheel" || location.hash.startsWith("#vessel="))
    return "wheel";
  return matchMedia(small).matches ? "home" : "desktop";
}
export default function Home() {
  const mode = useSyncExternalStore(subscribe, view, () => "loading" as const);
  if (mode === "loading") return <div className="opening">Noodlin</div>;
  if (mode === "home") return <MobileHome />;
  const entry: Room | undefined =
    mode === "desktop" ? undefined : mode === "wheel" ? "pottery" : mode;
  return <Studio key={mode} entry={entry} wheel={mode === "wheel"} />;
}

function MobileHome() {
  const [panel, open] = useState<"cart" | "pottery" | "merch" | null>(null);
  const [count, setCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);
  const [pottery, setPottery] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    store("cart", undefined, undefined, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setCount(data.cart?.totalQuantity ?? 0);
        setPreview(!!data.preview);
        setPottery(!!data.potteryEnabled);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <main className="catalog">
      <nav className="catalog-nav" aria-label="Main">
        <Image
          unoptimized
          src="/noodlin-wordmark.svg"
          width={140}
          height={38}
          alt="Noodlin"
        />
        <a href="#studios">Studios</a>
        <button onClick={() => open("merch")}>Shop</button>
        <button
          className="bag"
          aria-label={"Cart, " + count + " items"}
          onClick={() => open("cart")}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M5 7h14l1 14H4L5 7ZM9 10V6a3 3 0 0 1 6 0v4" />
          </svg>
          {count}
        </button>
      </nav>
      <div className="catalog-body">
        <div className="pottery-feature">
          <Image
            src="/studios/pottery.jpg"
            unoptimized
            width={820}
            height={760}
            alt="Terracotta vase on the studio wheel"
            loading="eager"
          />
          <div>
            <h1>Shape your own vessel</h1>
            <p>
              Try the wheel, choose a glaze, and save your design or request a
              commission.
            </p>
            <a href="#wheel">
              Start throwing <span>↗</span>
            </a>
          </div>
        </div>
        <button className="wear-feature" onClick={() => open("merch")}>
          <span>
            <strong>Studio Wear</strong>
            <span>Shop the collection ↗</span>
          </span>
          <Image
            src="/long-sleeve-cream.jpg"
            unoptimized
            width={280}
            height={280}
            alt="Noodlin long sleeve"
          />
        </button>
        <h2 id="studios">Explore the studios</h2>
        <nav className="studio-grid" aria-label="Choose a studio">
          {spaces.map(([id, title]) => (
            <a key={id} href={"#room-" + id}>
              <Image
                unoptimized
                src={"/studios/" + id + ".jpg"}
                width={820}
                height={760}
                alt=""
              />
              <span>
                {title}
                <span aria-hidden>↗</span>
              </span>
            </a>
          ))}
        </nav>
      </div>
      {panel &&
        (preview ? (
          <dialog open className="offline-store">
            <p>Shop preview</p>
            <a href="#room-bedroom">Browse the closet ↗</a>
            <button onClick={() => open(null)}>Close</button>
          </dialog>
        ) : (
          <StoreDialog
            key={panel}
            section={panel}
            potteryEnabled={pottery}
            previewMerch={() => [
              { name: "Studio long sleeve", src: "/long-sleeve-cream.jpg" },
            ]}
            onCount={setCount}
            notice={notice}
            close={() => {
              setNotice("");
              open(null);
            }}
            go={(section, message) => {
              setNotice(message || "");
              open(section);
            }}
          />
        ))}
    </main>
  );
}
