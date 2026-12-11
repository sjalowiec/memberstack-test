import { applySleevelessPatternOnlineProjectHeader } from "./sleevelessPatternOnlineProjectHeader.ts";
import { buildSetInSleeveTesterSampleDraft } from "../lib/patterns/setInSleeveTesterSample.ts";
import { engageSetInSleeveTesterSampleLock } from "../lib/patterns/setInSleeveTesterSampleLock.ts";
import {
  isSetInSleeveTesterSamplePath,
  SET_IN_SLEEVE_TESTER_SAMPLE_ID,
} from "../lib/patterns/setInSleeveTesterSamplePath.ts";
import { initSleevelessPatternBuilderPage } from "./sleevelessPatternPageShared.ts";
import { ensureClaimedSavedPatternHydratedForView } from "../lib/patterns/loadClaimedSavedPatternForView.ts";
import {
  applySavedPatternUnavailableMessage,
  ensureUrlRequestedSavedPatternHydrated,
} from "../lib/patterns/ensureUrlRequestedSavedPattern.ts";
import { isDedicatedSleevelessPatternWorkspacePage } from "../lib/patterns/prepareCustomBuildPatternGeneration.ts";
import { hasAuthoritativeUrlSavedPatternId } from "../lib/patterns/savedPatternViewUrl.ts";
import {
  PATTERN_WORKSPACE_BUILDER_HANDOFF_COMPLETE_EVENT,
  runPatternWorkspaceBuilderGenerationHandoff,
} from "../lib/patterns/patternWorkspaceBuilderGenerationHandoff.ts";
import { maybeAutoSaveFirstFreePattern } from "../lib/patterns/patternAutoSaveFirstFree.ts";
import {
  initBustDartPatternCustomization,
} from "./bustDartPatternModalClient.ts";

declare global {
  interface Window {
    __kbmSleevelessPatternBuilderBooted?: boolean;
  }
}

function engageTesterSampleFromLocation(): boolean {
  if (typeof window === "undefined") return false;
  if (!isSetInSleeveTesterSamplePath(window.location?.pathname)) return false;
  engageSetInSleeveTesterSampleLock(buildSetInSleeveTesterSampleDraft());
  document.documentElement.dataset.setInSleeveTesterSample = SET_IN_SLEEVE_TESTER_SAMPLE_ID;
  try {
    const url = new URL(window.location.href);
    if (url.search) {
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.hash}`);
    }
  } catch {
    /* Query parameters cannot change the locked sample. */
  }
  return true;
}

async function boot(): Promise<void> {
  const testerSample = engageTesterSampleFromLocation();
  // Vite HMR re-executes this module; avoid duplicate tab listeners + pattern refreshes.
  if (typeof window !== "undefined" && window.__kbmSleevelessPatternBuilderBooted) {
    return;
  }
  if (typeof window !== "undefined") {
    window.__kbmSleevelessPatternBuilderBooted = true;
  }

  // The public sample ignores saved projects, builder handoff, and the visitor's draft.
  if (testerSample) {
    applySleevelessPatternOnlineProjectHeader();
    void initSleevelessPatternBuilderPage();
    return;
  }

  // When the URL carries an explicit `project` id (My Patterns View), that id is authoritative:
  // load exactly that saved project BEFORE any self-heal / reconciliation runs. A failed load is
  // terminal — do not fall back to a different localStorage draft.
  if (isDedicatedSleevelessPatternWorkspacePage()) {
    let urlProjectAuthoritative = false;
    try {
      const outcome = await ensureUrlRequestedSavedPatternHydrated();
      urlProjectAuthoritative = outcome === "loaded";
      if (outcome === "load-failed") {
        applySavedPatternUnavailableMessage();
        return;
      }
    } catch (error) {
      console.error("[kbm] Authoritative saved-pattern URL load failed.", error);
      if (hasAuthoritativeUrlSavedPatternId()) {
        applySavedPatternUnavailableMessage();
        return;
      }
    }

    // Self-heal the read-only saved-pattern view: when no saved project is linked locally (e.g. the
    // active edit link was cleared at the new-pattern gate), reload a free knitter's claimed pattern
    // by id BEFORE the header/render run so the view never hangs on "Loading pattern…". No-op for
    // members and when a project is already linked. Skipped when an authoritative URL id won.
    if (!urlProjectAuthoritative) {
      try {
        await ensureClaimedSavedPatternHydratedForView();
      } catch (error) {
        console.error("[kbm] Claimed saved-pattern view fallback failed; continuing.", error);
      }
    }
    try {
      const handoffRan = await runPatternWorkspaceBuilderGenerationHandoff();
      if (handoffRan) {
        try {
          await maybeAutoSaveFirstFreePattern();
        } catch (error) {
          console.error("[kbm] Auto-save first free pattern failed; continuing.", error);
        }
      }
    } catch (error) {
      console.error("[kbm] Builder generation handoff failed; continuing.", error);
    } finally {
      if (typeof document !== "undefined") {
        document.dispatchEvent(new CustomEvent(PATTERN_WORKSPACE_BUILDER_HANDOFF_COMPLETE_EVENT));
      }
    }
  }
  applySleevelessPatternOnlineProjectHeader();
  void initSleevelessPatternBuilderPage();
  initBustDartPatternCustomization();
  try {
    const { mountSavedPatternErrataNotices } = await import(
      "../lib/patterns/errata/savedPatternErrataNotice.ts"
    );
    await mountSavedPatternErrataNotices();
  } catch (error) {
    console.error("[kbm] Pattern errata notice failed; continuing.", error);
  }
}

engageTesterSampleFromLocation();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => void boot());
} else {
  void boot();
}
