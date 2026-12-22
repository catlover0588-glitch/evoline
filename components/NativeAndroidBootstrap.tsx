"use client";

import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useEffect } from "react";
import { getAllSpecies } from "@/lib/data";
import { makeResolver, parseJSON } from "@/lib/importExport";
import { type Incubating } from "@/lib/plan";
import { saveCollection } from "@/lib/collection";
import { publicPath } from "@/lib/publicPath";

const COLLECTION_KEY = "evoline_collection_v1";
const INCUBATOR_KEY = "evoline_incubator_v1";

async function seedCollection(): Promise<void> {
  if (window.localStorage.getItem(COLLECTION_KEY) !== null) return;

  const response = await fetch(publicPath("/evoline-collection.json"), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Collection seed request failed (${response.status}).`);
  }

  const backup = (await response.json()) as { count?: number; entries?: unknown[] };
  if (!Number.isInteger(backup.count) || !Array.isArray(backup.entries)) {
    throw new Error("The bundled collection seed has an invalid format.");
  }

  const result = parseJSON(JSON.stringify(backup), makeResolver(getAllSpecies()));
  if (result.errors.length > 0 || result.entries.length !== backup.count) {
    throw new Error(
      `The bundled collection seed could not be fully imported (${result.entries.length}/${backup.count}).`
    );
  }

  if (window.localStorage.getItem(COLLECTION_KEY) === null) {
    saveCollection(result.entries);
  }
}

function isIncubatorList(value: unknown): value is Incubating[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.id === "string" &&
        typeof entry.km === "number" &&
        typeof entry.walked === "number"
    )
  );
}

async function seedIncubator(): Promise<void> {
  if (window.localStorage.getItem(INCUBATOR_KEY) !== null) return;

  const response = await fetch(publicPath("/android-incubator-seed.json"), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Incubator seed request failed (${response.status}).`);
  }

  const incubator: unknown = await response.json();
  if (!isIncubatorList(incubator)) {
    throw new Error("The bundled incubator seed has an invalid format.");
  }

  if (window.localStorage.getItem(INCUBATOR_KEY) === null) {
    window.localStorage.setItem(INCUBATOR_KEY, JSON.stringify(incubator));
  }
}

export default function NativeAndroidBootstrap() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: "#18181b" }).catch(() => {});

    let disposed = false;
    let onRemoveListener: (() => Promise<void>) | undefined;
    void seedCollection().catch((error: unknown) => {
      console.error("Evoline could not migrate the Android collection.", error);
    });
    void seedIncubator().catch((error: unknown) => {
      console.error("Evoline could not migrate the Android incubator.", error);
    });

    void App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        void App.exitApp().catch((error: unknown) => {
          console.error("Evoline could not close after Android Back.", error);
        });
      }
    })
      .then((listener) => {
        const removeListener = () =>
          listener.remove().catch((error: unknown) => {
            console.error("Evoline could not remove its Android Back listener.", error);
          });
        if (disposed) void removeListener();
        else onRemoveListener = removeListener;
      })
      .catch((error: unknown) => {
        console.error("Evoline could not register Android Back handling.", error);
      });

    return () => {
      disposed = true;
      if (onRemoveListener) void onRemoveListener();
    };
  }, []);

  return null;
}
