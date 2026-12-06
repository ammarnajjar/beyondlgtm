"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt(): React.JSX.Element | null {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIOS, setShowIOS] = useState(false);

  useEffect(() => {
    // Check if already in standalone mode (installed)
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsStandalone(true);
      return;
    }

    // iOS detection (excluding iPad with macOS Sonoma+)
    const ua = navigator.userAgent;
    const isIOSDevice = /iPad|iPhone|iPod/.test(ua) && !("MSStream" in window);

    if (isIOSDevice) {
      setIsIOS(true);
      return;
    }

    // Chrome/Edge: listen for beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Auto-dismiss after 10s or on user interaction
    const timeout = setTimeout(() => {
      setDeferredPrompt(null);
    }, 10_000);

    const dismiss = () => {
      clearTimeout(timeout);
      setDeferredPrompt(null);
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", dismiss);
    };

    window.addEventListener("pointerdown", dismiss, { once: true });
    window.addEventListener("keydown", dismiss, { once: true });

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      clearTimeout(timeout);
    };
  }, []);

  function handleInstall(): void {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((result) => {
      if (result.outcome === "accepted") {
        setDeferredPrompt(null);
      }
    });
  }

  function dismissIOS(): void {
    setShowIOS(false);
  }

  if (isStandalone) return null;
  if (!deferredPrompt && !isIOS) return null;

  return (
    <>
      {/* Chrome/Edge install prompt */}
      {deferredPrompt && (
        <div className="fixed bottom-20 left-4 right-4 z-50 sm:left-auto sm:right-4 sm:max-w-sm">
          <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
            <span className="text-lg">📱</span>
            <p className="flex-1 text-sm text-zinc-700 dark:text-zinc-300">
              Install BeyondLGTM for a better experience
            </p>
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-zinc-900 px-3 text-sm font-medium text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Install
            </button>
          </div>
        </div>
      )}

      {/* iOS install instructions */}
      {isIOS && !showIOS && (
        <div className="fixed bottom-20 left-4 right-4 z-50 sm:left-auto sm:right-4 sm:max-w-sm">
          <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
            <span className="text-lg">🍎</span>
            <p className="flex-1 text-sm text-zinc-700 dark:text-zinc-300">
              Tap Share then "Add to Home Screen"
            </p>
            <button
              type="button"
              onClick={() => setShowIOS(true)}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-zinc-900 px-3 text-sm font-medium text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              How
            </button>
          </div>
        </div>
      )}

      {/* iOS expanded instructions */}
      {showIOS && (
        <div className="fixed inset-4 z-50 sm:inset-auto sm:bottom-20 sm:left-4 sm:right-4 sm:max-w-sm">
          <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Add to Home Screen
              </h3>
              <button
                type="button"
                onClick={dismissIOS}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
              >
                ✕
              </button>
            </div>
            <ol className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <li className="flex gap-2">
                <span className="shrink-0 font-medium">1.</span>
                <span>
                  Tap the <strong>Share</strong> button at the bottom of Safari
                </span>
              </li>
              <li className="flex gap-2">
                <span className="shrink-0 font-medium">2.</span>
                <span>
                  Scroll down and tap <strong>"Add to Home Screen"</strong>
                </span>
              </li>
              <li className="flex gap-2">
                <span className="shrink-0 font-medium">3.</span>
                <span>
                  Tap <strong>"Add"</strong> in the top-right corner
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={dismissIOS}
              className="mt-4 w-full inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 text-sm font-medium text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
