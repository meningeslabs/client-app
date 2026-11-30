"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Send, Sparkles } from "lucide-react";
import { Spinner, cn } from "@meninges/ui";

type Turn = { role: "user" | "assistant"; content: string };
type CreatedOffer = { id: string; title: string; reference: string; total_paise: number };

const SUGGESTIONS = [
  "Offer for {client}: AI receptionist, 40k, 12k monthly, 2 revisions",
  "Draft a website offer at 1.2L with 50% advance",
  "Price a WhatsApp automation retainer for 18k/month",
];

function rupees(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

export function MiraChat({ clients }: { clients: Array<{ id: string; business_name: string }> }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [clientId, setClientId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offers, setOffers] = useState<CreatedOffer[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    const next = [...turns, { role: "user" as const, content }];
    setTurns(next);
    setInput("");
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/mira", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, clientId: clientId || undefined }),
      });
      const data = (await response.json()) as { reply?: string; offer?: CreatedOffer; error?: string };
      if (!response.ok || !data.reply) {
        setError(data.error ?? "Mira could not answer. Nothing was created.");
        return;
      }
      setTurns((current) => [...current, { role: "assistant", content: data.reply! }]);
      if (data.offer) setOffers((current) => [data.offer!, ...current]);
    } catch {
      setError("Network error. Nothing was created.");
    } finally {
      setPending(false);
      requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }));
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex min-h-[60vh] flex-col rounded-[14px] border border-border bg-surface shadow-card">
        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
          {turns.length === 0 ? (
            <div className="space-y-3 py-6">
              <div className="flex items-center justify-center">
                <span className="rounded-full bg-primary-soft p-3 text-primary">
                  <Sparkles className="size-5" aria-hidden />
                </span>
              </div>
              <p className="text-center text-[13px] font-medium">Tell Mira what to build.</p>
              <p className="mx-auto max-w-sm text-center text-[11.5px] leading-relaxed text-muted-foreground">
                Describe the client, scope and price in plain language. Mira drafts the offer and saves it as a
                draft — nothing is sent to the client until you send it.
              </p>
              <div className="space-y-1.5 pt-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-left text-[11.5px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            turns.map((turn, index) => (
              <div
                key={index}
                className={cn(
                  "max-w-[88%] rounded-[11px] px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-wrap",
                  turn.role === "user" ? "ml-auto bg-secondary text-secondary-foreground" : "bg-surface-muted",
                )}
              >
                {turn.role === "assistant" ? (
                  <span className="mb-1 flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <Sparkles className="size-3" aria-hidden /> Mira
                  </span>
                ) : null}
                {turn.content}
              </div>
            ))
          )}

          {pending ? (
            <div className="flex items-center gap-2 rounded-[11px] bg-surface-muted px-3.5 py-2.5 text-[12px] text-muted-foreground">
              <Spinner label="Mira is drafting" /> Mira is drafting…
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-[9px] border border-error/30 bg-error-soft px-3 py-2 text-[11.5px] text-error">
              {error}
            </p>
          ) : null}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
          className="border-t border-border p-3"
        >
          <div className="flex items-end gap-2">
            <label htmlFor="mira-input" className="sr-only">
              Message Mira
            </label>
            <textarea
              id="mira-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              rows={2}
              placeholder="Offer for Standard Pumps: AI receptionist, ₹40,000 setup, ₹12,000/month, 2 revisions"
              className="min-h-[44px] flex-1 resize-none rounded-[9px] border border-input bg-surface px-3 py-2 text-[12.5px] focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending || !input.trim()}
              aria-busy={pending}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-primary px-3 text-[12px] font-medium text-primary-foreground transition-opacity disabled:opacity-50"
            >
              {pending ? <Spinner label="Sending" /> : <Send className="size-3.5" aria-hidden />}
              Send
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            Enter sends · Shift+Enter for a new line · drafts are never sent automatically
          </p>
        </form>
      </div>

      <aside className="space-y-4">
        <div className="rounded-[14px] border border-border bg-surface p-4 shadow-card">
          <label htmlFor="mira-client" className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Default client
          </label>
          <select
            id="mira-client"
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
            className="mt-2 h-9 w-full rounded-[8px] border border-input bg-surface px-2 text-[12px]"
          >
            <option value="">Let Mira ask</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.business_name}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
            Pinning a client skips the “which client?” question. Mira can only use clients that already exist.
          </p>
        </div>

        <div className="rounded-[14px] border border-border bg-surface p-4 shadow-card">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Created this session
          </p>
          {offers.length === 0 ? (
            <p className="mt-2 text-[11.5px] text-muted-foreground">No drafts yet.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {offers.map((offer) => (
                <li key={offer.id}>
                  <Link
                    href={`/offers/${offer.id}`}
                    className="flex items-start justify-between gap-2 rounded-[9px] border border-border px-2.5 py-2 transition-colors hover:border-border-strong"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium">{offer.title}</span>
                      <span className="block font-mono text-[10px] text-muted-foreground">
                        {offer.reference} · {rupees(offer.total_paise)}
                      </span>
                    </span>
                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
          Mira runs on DeepSeek, server-side only. Conversations are not stored; only the offer drafts you
          approve are written to Supabase.
        </p>
      </aside>
    </div>
  );
}
