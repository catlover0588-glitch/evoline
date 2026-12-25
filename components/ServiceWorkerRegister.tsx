"use client";

import { useEffect } from "react";
import { publicPath } from "@/lib/publicPath";

/** Registers a tiny cache-only service worker so the app shell works offline. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register(publicPath("/sw.js")).catch(() => {
        /* offline support is optional — never break the app */
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
}
