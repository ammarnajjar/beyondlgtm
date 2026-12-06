"use client";

import { useEffect, useState } from "react";

export function PwaInstall(): React.JSX.Element | null {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [sw, setSw] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let dismissed = false;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        if (dismissed) return;
        setSw(registration.installing || registration.waiting || null);

        // New SW available (waiting to activate)
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener("statechange", () => {
            if ((newWorker.state as string) === "waiting" && !dismissed) {
              setUpdateAvailable(true);
            }
          });
        });
      })
      .catch(() => {
        // SW registration failed — non-fatal
      });

    return () => {
      dismissed = true;
    };
  }, []);

  function reload(): void {
    setUpdateAvailable(false);
    if (sw) sw.postMessage({ action: "skip-waiting" });
    window.location.reload();
  }

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-4 sm:max-w-sm">
      <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        <p className="flex-1 text-sm text-zinc-700 dark:text-zinc-300">
          Update available — tap to reload
        </p>
        <button
          type="button"
          onClick={reload}
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-zinc-900 px-3 text-sm font-medium text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Reload
        </button>
      </div>
    </div>
  );
}
