import type { APIRoute } from "astro";

import {
  resolveBuyerProvisionScope,
  shopifyBuyerProvisionMode,
} from "../../../../lib/watson/shopifyBuyerProvision";
import {
  provisionShopifyBuyerOrders,
  summarizeBuyerProvision,
} from "../../../../lib/watson/shopifyBuyerProvisionStore";
import {
  readWatsonJsonBody,
  requireWatsonAdminJson,
  watsonJsonResponse,
} from "../../../../lib/watson/watsonApiAuth";

export const prerender = false;

/**
 * Dry-run by default. Live account, email, and ActiveCampaign writes run only
 * when this Netlify site's own flag is set. A request cannot turn live mode on.
 */
export const POST: APIRoute = async (context) => {
  const auth = await requireWatsonAdminJson(context);
  if (!auth.ok) return auth;

  const parsed = await readWatsonJsonBody(context.request);
  if (!parsed.ok) return parsed.response;

  const liveAllowed = shopifyBuyerProvisionMode(process.env) === "live";
  const requestedLive = parsed.body.live === true;
  const mode = requestedLive && liveAllowed ? "live" : "dry_run";
  const orderNumber = typeof parsed.body.orderNumber === "string" ? parsed.body.orderNumber : undefined;
  const shopifyOrderId =
    typeof parsed.body.shopifyOrderId === "string" ? parsed.body.shopifyOrderId : undefined;
  const allowBulk = parsed.body.bulkBackfill === "all-paid";

  try {
    resolveBuyerProvisionScope({ orderNumber, shopifyOrderId, allowBulk });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Buyer setup needs one order number.";
    return watsonJsonResponse({ ok: false, error: message }, 400);
  }

  try {
    const batch = await provisionShopifyBuyerOrders({
      mode,
      orderNumber,
      shopifyOrderId,
      allowBulk,
    });
    return watsonJsonResponse({
      ok: true,
      mode: batch.mode,
      liveAllowed,
      summary: summarizeBuyerProvision(batch.results),
      results: batch.results.map((result) => ({
        shopifyOrderId: result.shopifyOrderId,
        orderNumber: result.orderNumber,
        checkoutEmail: result.checkoutEmail,
        emailSource: result.emailSource,
        accountAction: result.accountAction,
        memberstackId: result.memberstackId,
        existingPlanIds: result.existingPlanIds,
        emailAction: result.emailAction,
        marketingAction: result.marketingAction,
        acAction: result.acAction,
        contactId: result.contactId,
        reviewReason: result.reviewReason,
        accountStatus: result.state.accountStatus,
        emailStatus: result.state.emailStatus,
        acStatus: result.state.acStatus,
        accountError: result.state.accountError,
        emailError: result.state.emailError,
        acError: result.state.acError,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Buyer provision failed.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};
