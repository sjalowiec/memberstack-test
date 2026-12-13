/**
 * Opens Memberstack's password setup when a shop buyer asks for it from My Account.
 * The page uses ?buyer-setup=1. The modal sends Memberstack's 6-digit code, then
 * the buyer chooses a password and lands on Purchases. Shopify provisioning does
 * not send this email.
 */
import { openAccountPasswordResetModal } from "./accountPasswordResetModal";

function openBuyerSetup(): void {
  const params = new URLSearchParams(window.location.search);
  if (params.get("buyer-setup") !== "1") return;
  openAccountPasswordResetModal("", "setup");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", openBuyerSetup);
} else {
  openBuyerSetup();
}
