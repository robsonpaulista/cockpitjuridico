"use client";

import { useEffect } from "react";

async function clearServiceWorkersAndCaches() {
  if (!("serviceWorker" in navigator)) return;

  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));

  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // Em dev, SW em cache-first causa hydration mismatch com bundles antigos.
    if (process.env.NODE_ENV !== "production") {
      void clearServiceWorkersAndCaches();
      return;
    }

    const register = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      } catch (error) {
        console.warn("Falha ao registrar service worker", error);
      }
    };

    void register();
  }, []);

  return null;
}
