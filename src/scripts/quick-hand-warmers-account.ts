import { isMemberLoggedIn } from "../lib/memberAccess";
import { QUICK_HAND_WARMERS_PATH } from "../lib/knit-ables/quickHandWarmers";
import { openMemberstackLoginModal } from "../lib/memberstackLogin";
import {
  waitForMemberstackDom,
  waitForMemberstackReady,
} from "../lib/patterns/sleevelessPatternLoginGate";
import { initQuickHandWarmersPage } from "./quick-hand-warmers-page";

async function signedInAccount(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const ready = await waitForMemberstackDom();
  if (!ready) return false;
  const memberstack = window.$memberstackDom;
  if (!memberstack?.getCurrentMember) return false;
  try {
    await waitForMemberstackReady(memberstack);
    return isMemberLoggedIn(await memberstack.getCurrentMember());
  } catch {
    return false;
  }
}

function showSignIn(): void {
  const status = document.querySelector("[data-hand-warmer-account-status]");
  const prompt = document.querySelector("[data-hand-warmer-signin]");
  const builder = document.querySelector("[data-hand-warmer-builder]");
  if (status instanceof HTMLElement) status.hidden = true;
  if (builder instanceof HTMLElement) builder.hidden = true;
  if (prompt instanceof HTMLElement) prompt.hidden = false;
}

function showBuilder(): void {
  const status = document.querySelector("[data-hand-warmer-account-status]");
  const prompt = document.querySelector("[data-hand-warmer-signin]");
  const builder = document.querySelector("[data-hand-warmer-builder]");
  if (status instanceof HTMLElement) status.hidden = true;
  if (prompt instanceof HTMLElement) prompt.hidden = true;
  if (builder instanceof HTMLElement) builder.hidden = false;
  initQuickHandWarmersPage();
}

export async function bootQuickHandWarmersAccount(): Promise<void> {
  const builder = document.querySelector("[data-hand-warmer-builder]");
  if (!(builder instanceof HTMLElement)) return;

  if (builder.dataset.handWarmerAccount === "preview") {
    showBuilder();
    return;
  }

  const promptButton = document.querySelector("[data-hand-warmer-signin-button]");
  if (promptButton instanceof HTMLButtonElement && promptButton.dataset.bound !== "true") {
    promptButton.dataset.bound = "true";
    promptButton.addEventListener("click", () => {
      openMemberstackLoginModal(`${QUICK_HAND_WARMERS_PATH}${window.location.search}`);
    });
  }

  let opened = false;
  const refresh = async (): Promise<void> => {
    if (opened) return;
    const allowed = await signedInAccount();
    if (!allowed) {
      showSignIn();
      return;
    }
    opened = true;
    showBuilder();
  };

  window.addEventListener("auth:updated", () => {
    void refresh();
  });
  await refresh();
}
