"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { cn } from "@meninges/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type State = "unknown" | "installed" | "ready" | "ios" | "unsupported";

const IOS_HINT = "Tap the Share button, then Add to Home Screen.";

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Persistent install affordance. Renders only when the app is not already
 * installed, and reflects real browser capability instead of guessing.
 */
export function InstallButton({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "mobile" | "header";
}) {
  const [state, setState] = useState<State>("unknown");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    if (isStandalone()) {
      setState("installed");
      return;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setState("ready");
    };
    const onInstalled = () => {
      setDeferred(null);
      setHint(null);
      setState("installed");
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    const ua = navigator.userAgent;
    const iosSafari =
      /iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
    setState(iosSafari ? "ios" : "unsupported");

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (state === "installed" || state === "unknown" || state === "unsupported") return null;

  async function install() {
    setHint(null);
    if (!deferred) {
      setHint(IOS_HINT);
      return;
    }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") {
      setDeferred(null);
      setState("installed");
    } else {
      setHint("No problem — your browser menu can still install this app.");
    }
  }

  const label = state === "ios" ? "Add to Home Screen" : "Install app";

  return (
    <div className={cn(variant === "sidebar" && "px-0.5")}>
      <button
        type="button"
        onClick={install}
        aria-label={label}
        className={cn(
          variant === "sidebar" &&
            "flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary-soft",
          variant === "mobile" &&
            "flex size-10 items-center justify-center rounded-[10px] text-primary transition-colors hover:bg-primary-soft",
          variant === "header" &&
            "inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface/85 px-3.5 py-2 text-[12px] font-medium text-primary shadow-[0_1px_2px_rgba(20,18,16,0.06)] backdrop-blur transition-colors hover:border-primary/45 hover:bg-primary-soft active:scale-[0.98]",
        )}
      >
        <Download className="size-4" aria-hidden />
        {variant === "mobile" ? null : label}
      </button>
      {hint ? (
        <p
          role="status"
          className={cn(
            "text-[10.5px] leading-relaxed text-muted-foreground",
            variant === "sidebar" && "px-2.5 pb-1",
            variant === "header" && "mt-1 text-right",
            variant === "mobile" && "sr-only",
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
