import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubLocalStorage } from "../patterns/test/stubLocalStorage";
import {
  SKILL_BUILDER_FEEDBACK_SAVE_ERROR,
  SKILL_BUILDER_FEEDBACK_THANKS,
} from "./skillBuilderFeedback";
import {
  applySkillBuilderReactionSelection,
  hydrateSkillBuilderReactions,
  persistSkillBuilderReaction,
  prepareSkillBuilderHelpPanel,
  submitSkillBuilderHelpDetails,
  readStoredSkillBuilderReaction,
  selectSkillBuilderReaction,
  skillBuilderReactionStorageKey,
  writeStoredSkillBuilderReaction,
  SKILL_BUILDER_REACTION_ENDPOINT,
  type SkillBuilderReactionButtonEl,
  type SkillBuilderReactionDomRoot,
} from "./skillBuilderReactions";
import { SKILL_BUILDER_REACTION_CONTENT_TYPE } from "./skillBuilderFeedback";

function makeButton(id: string): SkillBuilderReactionButtonEl & { selected: boolean; pressed: string } {
  const state = { selected: false, pressed: "false" };
  return {
    get selected() {
      return state.selected;
    },
    get pressed() {
      return state.pressed;
    },
    getAttribute(name: string) {
      if (name === "data-sb-feedback-reaction") return id;
      if (name === "aria-pressed") return state.pressed;
      return null;
    },
    setAttribute(name: string, value: string) {
      if (name === "aria-pressed") state.pressed = value;
    },
    classList: {
      add(c: string) {
        if (c === "is-selected") state.selected = true;
      },
      remove(c: string) {
        if (c === "is-selected") state.selected = false;
      },
    },
  };
}

function makeRoot(ids = ["did_it", "will_try", "need_help"]) {
  const buttons = ids.map((id) => makeButton(id));
  const status = {
    hidden: true,
    textContent: "" as string | null,
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
  };
  const help = { hidden: true };
  const root: SkillBuilderReactionDomRoot = {
    querySelectorAll(sel: string) {
      if (sel.includes("data-sb-feedback-reaction")) return buttons;
      return [];
    },
    querySelector(sel: string) {
      if (sel.includes("status")) return status;
      if (sel.includes("help")) return help;
      return null;
    },
  };
  return { root, buttons, status, help };
}

describe("skillBuilderReactions", () => {
  beforeEach(() => {
    stubLocalStorage();
    localStorage.clear();
  });

  it("highlights only one selected reaction and reveals help only for need_help", () => {
    const { root, buttons, help } = makeRoot();
    applySkillBuilderReactionSelection(root, "will_try");

    expect(buttons[0].selected).toBe(false);
    expect(buttons[1].selected).toBe(true);
    expect(buttons[2].selected).toBe(false);
    expect(buttons[1].pressed).toBe("true");
    expect(help.hidden).toBe(true);

    applySkillBuilderReactionSelection(root, "need_help");
    expect(buttons.filter((b) => b.selected)).toHaveLength(1);
    expect(buttons[2].selected).toBe(true);
    expect(help.hidden).toBe(false);
  });

  it("stores one reaction per Skill Builder id and overwrites on change", () => {
    const skillBuilderId = "skill-builder-short-rows";
    writeStoredSkillBuilderReaction(skillBuilderId, "did_it");
    expect(readStoredSkillBuilderReaction(skillBuilderId)).toBe("did_it");
    expect(localStorage.getItem(skillBuilderReactionStorageKey(skillBuilderId))).toBe("did_it");

    writeStoredSkillBuilderReaction(skillBuilderId, "will_try");
    expect(readStoredSkillBuilderReaction(skillBuilderId)).toBe("will_try");
  });

  it("hydrates a prior selection without posting again", async () => {
    const skillBuilderId = "skill-builder-e-wrap-cast-on";
    writeStoredSkillBuilderReaction(skillBuilderId, "need_help");
    const { root, buttons, status, help } = makeRoot();
    const fetchImpl = vi.fn();

    const restored = hydrateSkillBuilderReactions(root, skillBuilderId);
    expect(restored).toBe("need_help");
    expect(buttons[2].selected).toBe(true);
    expect(help.hidden).toBe(false);
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe(SKILL_BUILDER_FEEDBACK_THANKS);

    await selectSkillBuilderReaction(root, skillBuilderId, "did_it", { skipPersist: true, fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(readStoredSkillBuilderReaction(skillBuilderId)).toBe("did_it");
  });

  it("persists each response with content type, visitor id, and member id when available", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("window", {
      location: { pathname: "/learn/skill-builders/short-rows" },
      __KBM_AUTH: { memberId: "mem_123" },
    });

    const saved = await persistSkillBuilderReaction({
      skillBuilderId: "skill-builder-short-rows",
      reaction: "did_it",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(saved).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(SKILL_BUILDER_REACTION_ENDPOINT);
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body);
    expect(body.skillBuilderId).toBe("skill-builder-short-rows");
    expect(body.reaction).toBe("did_it");
    expect(body.contentType).toBe(SKILL_BUILDER_REACTION_CONTENT_TYPE);
    expect(body.visitorId).toBeTruthy();
    expect(body.memberId).toBe("mem_123");
    expect(body.sourcePage).toBe("/learn/skill-builders/short-rows");
    vi.unstubAllGlobals();
  });

  it("saves each of the three Skill Builder responses", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true });
    for (const reaction of ["did_it", "will_try", "need_help"] as const) {
      fetchImpl.mockClear();
      const saved = await persistSkillBuilderReaction({
        skillBuilderId: "skill-builder-round-neckline-straight-shoulders",
        reaction,
        fetchImpl: fetchImpl as unknown as typeof fetch,
      });
      expect(saved).toBe(true);
      expect(JSON.parse(fetchImpl.mock.calls[0][1].body).reaction).toBe(reaction);
    }
  });

  it("announces save failure accessibly without throwing", async () => {
    const { root, status } = makeRoot();
    const fetchImpl = vi.fn().mockRejectedValue(new Error("offline"));
    await selectSkillBuilderReaction(root, "skill-builder-shoulder-seams", "will_try", {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe(SKILL_BUILDER_FEEDBACK_SAVE_ERROR);
    expect(status.setAttribute).toHaveBeenCalledWith("role", "alert");
    expect(readStoredSkillBuilderReaction("skill-builder-shoulder-seams")).toBe("will_try");
  });

  it("notifies a signed-in knitter once and asks an anonymous visitor for email", async () => {
    const status = { hidden: true, textContent: "", setAttribute() {}, removeAttribute() {} };
    const emailWrap = { hidden: true };
    const root = {
      dataset: {} as Record<string, string>,
      querySelector(sel: string) {
        if (sel.includes("help-status")) return status;
        if (sel.includes("email-wrap")) return emailWrap;
        return null;
      },
    };
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, alreadyNotified: false }),
    });
    vi.stubGlobal("window", {
      location: { pathname: "/learn/skill-builders/short-rows" },
      $memberstackDom: { getMemberCookie: async () => "good-token" },
    });

    await prepareSkillBuilderHelpPanel(root as unknown as HTMLElement, "skill-builder-short-rows", {
      notify: true,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await prepareSkillBuilderHelpPanel(root as unknown as HTMLElement, "skill-builder-short-rows", {
      notify: true,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const init = fetchImpl.mock.calls[0][1];
    expect(init.headers.Authorization).toBe("Bearer good-token");
    const body = JSON.parse(init.body);
    expect(body.action).toBe("notify");
    expect(body.memberId).toBeUndefined();
    expect(body.email).toBeUndefined();
    expect(emailWrap.hidden).toBe(true);

    root.dataset = {};
    vi.stubGlobal("window", {
      location: { pathname: "/learn/skill-builders/short-rows" },
      $memberstackDom: { getMemberCookie: async () => null },
    });
    await prepareSkillBuilderHelpPanel(root as unknown as HTMLElement, "skill-builder-short-rows", {
      notify: true,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(emailWrap.hidden).toBe(false);
    vi.unstubAllGlobals();
  });

  it("hides the email field when the member session arrives after Memberstack is ready", async () => {
    const status = { hidden: true, textContent: "", setAttribute() {}, removeAttribute() {} };
    const emailWrap = { hidden: false };
    const emailInput = { hidden: false, required: true, value: "" };
    const root = {
      dataset: {} as Record<string, string>,
      querySelector(sel: string) {
        if (sel.includes("help-status")) return status;
        if (sel.includes("email-wrap")) return emailWrap;
        if (sel.includes("data-sb-feedback-email")) return emailInput;
        return null;
      },
    };
    let cookieReads = 0;
    vi.stubGlobal("window", {
      location: { pathname: "/learn/skill-builders/e-wrap-cast-on-basics" },
      $memberstackDom: {
        onReady: Promise.resolve(),
        getCurrentMember: async () => ({
          data: { id: "mem_sue", auth: { email: "sue@knititnow.com" } },
        }),
        getMemberCookie: async () => {
          cookieReads += 1;
          return cookieReads < 3 ? null : "member-token";
        },
      },
    });
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, alreadyNotified: false }),
    });

    await prepareSkillBuilderHelpPanel(root as unknown as HTMLElement, "skill-builder-e-wrap-cast-on", {
      notify: true,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(emailWrap.hidden).toBe(true);
    expect(emailInput.hidden).toBe(true);
    expect(emailInput.required).toBe(false);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe("Bearer member-token");
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body).email).toBeUndefined();
    vi.unstubAllGlobals();
  });

  it("lets a signed-in member send a comment without typing an email", async () => {
    const status = { hidden: true, textContent: "", setAttribute() {}, removeAttribute() {} };
    const emailWrap = { hidden: false };
    const emailInput = { hidden: false, required: true, value: "" };
    const root = {
      dataset: {} as Record<string, string>,
      querySelector(sel: string) {
        if (sel.includes("help-status")) return status;
        if (sel.includes("email-wrap")) return emailWrap;
        if (sel.includes("data-sb-feedback-email")) return emailInput;
        if (sel.includes("details")) return { value: "The e-wrap drops off the first needle." };
        if (sel.includes("honeypot")) return { value: "" };
        return null;
      },
    };
    vi.stubGlobal("window", {
      location: { pathname: "/learn/skill-builders/e-wrap-cast-on-basics" },
      $memberstackDom: {
        getCurrentMember: async () => ({
          data: { id: "mem_sue", auth: { email: "sue@knititnow.com" } },
        }),
        getMemberCookie: async () => "member-token",
      },
    });
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, detailsSaved: true }),
    });

    await submitSkillBuilderHelpDetails(root as unknown as HTMLElement, "skill-builder-e-wrap-cast-on", {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(status.textContent).not.toBe("Email is required.");
    expect(emailWrap.hidden).toBe(true);
    expect(emailInput.value).toBe("");
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body);
    expect(body.action).toBe("details");
    expect(body.email).toBeUndefined();
    expect(body.details).toBe("The e-wrap drops off the first needle.");
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe("Bearer member-token");
    vi.unstubAllGlobals();
  });
});
