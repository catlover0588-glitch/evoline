import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

export function triggerHaptic(type: "light" | "medium" | "heavy" | "success" | "selection" = "light"): void {
  if (!Capacitor.isNativePlatform()) return;

  try {
    if (type === "light") {
      void Haptics.impact({ style: ImpactStyle.Light });
    } else if (type === "medium") {
      void Haptics.impact({ style: ImpactStyle.Medium });
    } else if (type === "heavy") {
      void Haptics.impact({ style: ImpactStyle.Heavy });
    } else if (type === "success") {
      void Haptics.notification({ type: NotificationType.Success });
    } else if (type === "selection") {
      void Haptics.selectionStart();
    }
  } catch (error) {
    console.debug("Haptic feedback unavailable", error);
  }
}
