"use client";

import type { PaymentStart } from "./api";

/**
 * Opens the payment gateway in a new tab without being blocked as a popup:
 * the tab is opened synchronously inside the click handler, then pointed at
 * the gateway once the backend returns the URL. When popups are blocked
 * (common in in-app browsers) it falls back to the current tab.
 */
export async function runPayment(
  start: () => Promise<PaymentStart>,
): Promise<"redirected" | "new-tab" | "confirmed"> {
  const tab = window.open("about:blank", "_blank");
  const closeTab = () => {
    if (tab && !tab.closed) tab.close();
  };
  try {
    if (tab) tab.opener = null;
  } catch {
    /* cross-origin guard */
  }

  try {
    const result = await start();
    if (result.confirmed) {
      closeTab();
      return "confirmed";
    }
    if (!result.paymentUrl) {
      throw new Error("The payment link was not received. Please try again.");
    }
    if (tab && !tab.closed) {
      try {
        tab.location.href = result.paymentUrl;
        return "new-tab";
      } catch {
        closeTab();
      }
    }
    window.location.assign(result.paymentUrl);
    return "redirected";
  } catch (error) {
    closeTab();
    throw error;
  }
}
