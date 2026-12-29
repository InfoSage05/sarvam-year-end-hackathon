"use client";

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export async function dispatchLocalNotification(title: string, body: string, tag?: string): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          tag,
          icon: "/icon.svg",
          badge: "/icon.svg",
        });
        return true;
      }
    }
  } catch {
    // Fallback to Notification constructor below.
  }

  try {
    new Notification(title, { body, tag, icon: "/icon.svg" });
    return true;
  } catch {
    return false;
  }
}
