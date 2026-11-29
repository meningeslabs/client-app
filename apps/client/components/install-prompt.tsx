"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownToLine, Share, X } from "lucide-react";
import { Button, Monogram } from "@meninges/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "ml_install_dismissed_at";
const VISITS_KEY = "ml_workspace_visits";
const COOLDOWN_DAYS = 30;

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios/i.test(ua);
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;

    const visits = Number(window.localStorage.getItem(VISITS_KEY) ?? "0") + 1;
    window.localStorage.setItem(VISITS_KEY, String(visits));

    const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) ?? "0");
    const coolingDown =
      dismissedAt > 0 && Date.now() - dismissedAt < COOLDOWN_DAYS * 86_400_000;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      if (!coolingDown && visits >= 2) window.setTimeout(() => setVisible(true), 1800);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // iOS has no programmatic install prompt — show the manual guide once.
    if (isIosSafari() && !coolingDown && visits >= 2) {
      window.setTimeout(() => setVisible(true), 2200);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  }

  async function install() {
    if (!deferred) {
      setShowIosGuide(true);
      return;
    }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") {
      setVisible(false);
    } else {
      dismiss();
    }
    setDeferred(null);
  }

  return (
    <AnimatePresence>
      {visible ? (
        <motion.aside
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-label="Install Meninges Labs"
          className="fixed bottom-[calc(74px+env(safe-area-inset-bottom))] left-3 right-3 z-50 mx-auto max-w-sm overflow-hidden rounded-[18px] border border-border bg-surface shadow-[0_24px_70px_-30px_rgba(23,23,23,0.5)] sm:bottom-6 sm:left-auto sm:right-6"
        >
          <div aria-hidden className="absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top_left,#f2cdb2_0%,transparent_70%)] opacity-80" />
          <div className="relative p-4">
            <div className="flex items-start gap-3">
              <Monogram className="size-10 rounded-[11px]" />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold leading-snug">Your workspace, wherever you go.</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  Install Meninges Labs for a faster, full-screen experience from your home screen.
                </p>
              </div>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Dismiss install prompt"
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>

            {showIosGuide ? (
              <div className="mt-3 rounded-[10px] border border-border bg-surface-muted p-3 text-[11.5px] leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground">Add to Home Screen on iPhone or iPad</p>
                <p className="mt-1 flex items-center gap-1.5">
                  Tap <Share className="inline size-3.5" aria-hidden /> Share, then choose
                  <span className="font-medium text-foreground"> Add to Home Screen</span>.
                </p>
              </div>
            ) : null}

            <div className="mt-3 flex gap-2">
              <Button size="sm" className="flex-1" onClick={install}>
                <ArrowDownToLine className="size-3.5" aria-hidden />
                Install Meninges Labs
              </Button>
              <Button size="sm" variant="ghost" onClick={dismiss}>
                Maybe later
              </Button>
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
