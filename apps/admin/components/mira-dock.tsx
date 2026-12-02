"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUp, FileText, ImagePlus, RotateCcw, Sparkles, X } from "lucide-react";
import { cn } from "@meninges/ui";

type Client = { id: string; business_name: string };
type Turn = { role: "user" | "assistant"; content: string; image?: string };
type Offer = { id: string; title: string; reference: string; total_paise: number };

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const suggestions = [
  "Website for a pump dealer, 85k, 2 revisions, 3 weeks",
  "AI receptionist for a dental clinic, 1.2L, launch next month",
  "What would you price a 3-page site with blog at?",
];

const STAGES = [
  "🔎 Reading your request…",
  "🧠 Understanding the brief…",
  "✍️ Drafting the offer…",
  "📦 Saving the draft…",
];

export function MiraDock({ clients, configured }: { clients: Client[]; configured: boolean }) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [input, setInput] = useState("");
  const [clientId, setClientId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Downscale to 1280px JPEG: a phone photo becomes ~150KB, fast to upload and
  // well within DeepSeek's image limits.
  async function toJpeg(source: File) {
    const bitmap = await createImageBitmap(source);
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas unavailable");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.82);
  }

  function pickFile(next: File | null) {
    if (!next) return;
    if (!next.type.startsWith("image/")) {
      setError("Only images can be attached (JPG, PNG, WebP).");
      return;
    }
    if (next.size > 12_000_000) {
      setError("That image is over 12MB. Try a smaller photo.");
      return;
    }
    setError(null);
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  function clearFile() {
    setFile(null);
    setPreview(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  useEffect(() => {
    if (!open) return;
    composer.current?.focus();
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [turns, pending, open]);

  // Show what Mira is doing instead of an anonymous three-dot bounce.
  useEffect(() => {
    if (!pending) return;
    setStage(0);
    const timer = window.setInterval(() => {
      setStage((current) => (current + 1) % STAGES.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [pending]);

  async function send(text: string, event?: FormEvent) {
    event?.preventDefault();
    if (pending) return;
    const message = text.trim() || (file ? "Look at this image and tell me what you'd build from it." : "");
    if (!message) return;

    setError(null);
    setInput("");
    setPending(true);

    try {
      let image: string | undefined;
      if (file) {
        try {
          image = await toJpeg(file);
        } catch {
          setError("That image could not be read. Try a JPG or PNG.");
          setPending(false);
          return;
        }
      }

      const next: Turn[] = [...turns, { role: "user", content: message, image }];
      setTurns(next);
      // Never resend old images: only the newest turn carries bytes.
      const recent = next.slice(-12).map((turn, index, all) => ({
        role: turn.role,
        content: turn.content,
        ...(image && index === all.length - 1 ? { image } : {}),
      }));

      const response = await fetch("/api/mira", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: recent,
          clientId: clientId || undefined,
          context: window.location.pathname,
        }),
        // Slightly above the 45s provider timeout so a hung call always ends.
        signal: AbortSignal.timeout(90_000),
      });
      const data = (await response.json()) as { reply?: string; offer?: Offer; error?: string };
      if (!response.ok || !data.reply) {
        setError(data.error ?? "Mira could not reply. Try again.");
        return;
      }
      setTurns((current) => [...current, { role: "assistant", content: data.reply! }]);
      if (data.offer) setOffers((current) => [data.offer!, ...current]);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setPending(false);
      clearFile();
      composer.current?.focus();
    }
  }

  // Grow with the message (up to 4 lines) instead of scrolling inside one row.
  useEffect(() => {
    const el = composer.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  }

  function reset() {
    setTurns([]);
    setOffers([]);
    setError(null);
    setInput("");
    composer.current?.focus();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close Mira" : "Ask Mira"}
        aria-expanded={open}
        className={cn(
          "fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_18px_40px_-16px_rgba(184,75,25,0.75)] ring-1 ring-black/5 transition-transform duration-200 ease-out hover:scale-105 active:scale-95",
          open && "scale-0 opacity-0",
        )}
      >
        <Sparkles className="size-5" aria-hidden />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Mira, offer assistant"
          className="animate-pop fixed bottom-4 right-4 z-50 flex h-[min(640px,calc(100dvh-2rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[18px] border border-border bg-surface shadow-[0_40px_90px_-40px_rgba(38,59,89,0.55)]"
        >
          <header className="flex items-center gap-2.5 border-b border-border px-3.5 py-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-tight">Mira</p>
              <p className="truncate text-[10.5px] text-muted-foreground">
                {configured ? "Offer assistant · saves drafts" : "Not configured · add DEEPSEEK_API_KEY"}
              </p>
            </div>
            <button
              type="button"
              onClick={reset}
              aria-label="New chat"
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground active:scale-95"
            >
              <RotateCcw className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground active:scale-95"
            >
              <X className="size-4" aria-hidden />
            </button>
          </header>

          <div ref={scroller} className="flex-1 overflow-y-auto scrollbar-slim px-3.5 py-3.5">
            {turns.length === 0 ? (
              <div className="flex h-full flex-col justify-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Sparkles className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold">Tell Mira what to build.</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                    Describe the job, the price and the client. She drafts the offer — nothing is sent
                    until you review it.
                  </p>
                </div>
                <div className="space-y-1.5">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      disabled={!configured}
                      className="w-full rounded-[10px] border border-border bg-background px-2.5 py-2 text-left text-[11.5px] leading-snug text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {turns.map((turn, index) => (
                  <div
                    key={index}
                    className={cn("flex", turn.role === "user" ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] whitespace-pre-wrap rounded-[14px] px-3 py-2 text-[12.5px] leading-relaxed",
                        turn.role === "user"
                          ? "rounded-br-[4px] bg-primary text-primary-foreground"
                          : "rounded-bl-[4px] bg-secondary text-secondary-foreground",
                      )}
                    >
                      {turn.content}
                    </div>
                  </div>
                ))}
                {pending ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex w-fit items-center gap-2 rounded-[14px] rounded-bl-[4px] bg-secondary px-3 py-2.5 text-[12px] text-secondary-foreground"
                  >
                    <span key={stage} className="animate-fade-up">
                      {STAGES[stage]}
                    </span>
                  </div>
                ) : null}
                {error ? (
                  <p role="alert" className="rounded-[10px] bg-error-soft px-2.5 py-2 text-[11.5px] text-error">
                    {error}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {offers.length > 0 ? (
            <div className="border-t border-border bg-background/60 px-3.5 py-2">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Drafts this session
              </p>
              <ul className="mt-1 space-y-1">
                {offers.slice(0, 3).map((offer) => (
                  <li key={offer.id}>
                    <Link
                      href={`/offers/${offer.id}`}
                      className="flex items-center gap-2 rounded-[8px] px-1 py-1 text-[11.5px] transition-colors hover:bg-black/[0.04]"
                    >
                      <FileText className="size-3.5 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{offer.title}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {inr.format(offer.total_paise / 100)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <form onSubmit={(event) => void send(input, event)} className="border-t border-border p-2.5">
            {preview ? (
              <div className="mb-2 flex items-center gap-2 rounded-[10px] border border-border bg-surface p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Attachment preview" className="size-10 rounded-[6px] object-cover" />
                <span className="flex-1 truncate text-[11px] text-muted-foreground">Image attached</span>
                <button
                  type="button"
                  onClick={clearFile}
                  aria-label="Remove image"
                  className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-black/[0.05] hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </div>
            ) : null}
            <div className="flex items-end gap-2 rounded-[13px] border border-border bg-background px-2.5 py-2 transition-colors focus-within:border-primary/45">
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={!configured || pending}
                aria-label="Attach an image"
                className="mb-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-primary disabled:opacity-40"
              >
                <ImagePlus className="size-4" aria-hidden />
              </button>
              <textarea
                ref={composer}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder={configured ? "Describe the offer…" : "Add DEEPSEEK_API_KEY to enable Mira"}
                disabled={!configured || pending}
                className="max-h-28 min-h-[24px] flex-1 resize-none bg-transparent text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground/70 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!configured || pending || (!input.trim() && !file)}
                aria-label="Send"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-95 disabled:bg-muted disabled:text-muted-foreground"
              >
                <ArrowUp className="size-4" aria-hidden />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-2 px-0.5">
              <select
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                aria-label="Default client"
                className="min-w-0 flex-1 bg-transparent text-[10.5px] text-muted-foreground outline-none"
              >
                <option value="">Client: let Mira ask</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.business_name}
                  </option>
                ))}
              </select>
              <span className="shrink-0 text-[10px] text-muted-foreground/70">Enter to send</span>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
