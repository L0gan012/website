import Image from "next/image";
import {
  encode,
  decode,
  glazeName,
  details,
  recipient,
  patterns,
} from "./vessel";
import { useRef, useState } from "react";
import { initial, type Design } from "./studio";

const key = "kiln-designs-v1";
function read(): string[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(entries))
      return entries.filter((code) => typeof code === "string" && decode(code));
  } catch {}
  return [];
}

export function DesignActions({
  design,
  load,
  preview,
}: {
  design: Design;
  load: (d: Design) => void;
  preview: (d: Design) => string;
}) {
  const [saved, setSaved] = useState(read);
  const [error, fail] = useState(false);
  const library = useRef<HTMLDialogElement>(null);
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const request = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState("");
  function showDesigns() {
    setPictures(
      Object.fromEntries(
        saved.map((id) => [id, pictures[id] ?? preview(decode(id)!)]),
      ),
    );
    library.current?.showModal();
  }
  const code = encode(design);
  const exists = saved.includes(code);
  function store(next: string[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
      fail(false);
    } catch {
      fail(true);
    }
  }

  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle") return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/commission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, code, image }),
      });
      const result = await response.json();
      if (response.ok && result.sent) {
        form.reset();
        setStatus("sent");
        return;
      }
      setMessage(
        result.error || "We couldn't send your request. Please try again.",
      );
    } catch {
      setMessage("We couldn't confirm delivery. Please check your connection.");
    }
    setStatus("idle");
  }
  return (
    <>
      <div className="design-tools">
        <button onClick={() => load(initial)}>Reset</button>

        <button onClick={showDesigns}>My designs ({saved.length})</button>
      </div>
      <div className="design-actions">
        <button disabled={exists} onClick={() => store([code, ...saved])}>
          {exists ? "Saved ✓" : "Save design"}
        </button>
        <button
          className="commission"
          onClick={() => {
            setStatus("idle");
            setMessage("");
            setImage(pictures[code] ?? preview(design));
            request.current?.showModal();
          }}
        >
          Request a commission
        </button>
      </div>
      <dialog
        className="library request"
        ref={request}
        onCancel={(e) => {
          if (status === "sending") e.preventDefault();
        }}
        aria-label="Commission request"
      >
        <button
          className="close"
          disabled={status === "sending"}
          aria-label="Close request"
          onClick={() => request.current?.close()}
        >
          ×
        </button>
        <h1>Commission request</h1>
        {image && (
          <Image
            unoptimized
            src={image}
            width={168}
            height={168}
            alt={glazeName(design) + " vessel preview"}
          />
        )}

        {status === "sent" ? (
          <div role="status">
            <h2>Request received</h2>
            <p>
              Thanks! The studio will reply by email about pricing and timing.
            </p>
            <button
              className="primary"
              onClick={() => request.current?.close()}
            >
              Back to the wheel
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p>
              {patterns[design.pattern]} {glazeName(design)}{" "}
              {design.form.toLowerCase()} · Requested finished size
              <br />
              {details(design)}
            </p>
            <label>
              Your name
              <input name="name" required maxLength={80} autoComplete="name" />
            </label>
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
              />
            </label>
            <label>
              Notes (optional)
              <textarea
                name="notes"
                maxLength={1500}
                rows={3}
                placeholder="Timing, size tolerances or other details"
              />
            </label>
            {message && (
              <p role="alert">
                {message} You can also reach us at{" "}
                <a href={"mailto:" + recipient}>{recipient}</a>.
              </p>
            )}
            <button className="primary" disabled={status === "sending"}>
              {status === "sending" ? "Saving…" : "Submit request"}
            </button>
          </form>
        )}
      </dialog>
      {error && (
        <p role="alert">
          Couldn’t update saved designs. Check browser storage.
        </p>
      )}
      <dialog className="library" ref={library} aria-label="My designs">
        <button
          className="close"
          aria-label="Close designs"
          onClick={() => library.current?.close()}
        >
          ×
        </button>
        <h1>My designs</h1>
        <p>
          {saved.length
            ? "Saved in this browser. Choose a design to reopen it on the wheel."
            : "Choose Save design to keep a vessel in this browser."}
        </p>
        {saved
          .filter((id) => pictures[id])
          .map((id) => {
            const d = decode(id)!;
            return (
              <div key={id} className="saved-row">
                <button
                  onClick={() => {
                    load(d);
                    library.current?.close();
                  }}
                >
                  <Image
                    unoptimized
                    src={pictures[id]}
                    width={100}
                    height={100}
                    alt={glazeName(d) + " vessel preview"}
                  />
                  <div>
                    {patterns[d.pattern]} {glazeName(d)} {d.form.toLowerCase()}
                    <small>{details(d)}</small>
                  </div>
                </button>
                <div className="saved-links">
                  <a
                    href={pictures[id]}
                    download={
                      "kiln-" + id.split("~")[0].replace(":", "-") + ".png"
                    }
                  >
                    Save PNG
                  </a>
                  <button
                    aria-label={"Remove " + glazeName(d) + " vessel"}
                    onClick={() => {
                      if (confirm("Remove this saved design?"))
                        store(saved.filter((s) => s !== id));
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        {error && <p role="alert">Couldn’t update browser storage.</p>}
      </dialog>
    </>
  );
}
