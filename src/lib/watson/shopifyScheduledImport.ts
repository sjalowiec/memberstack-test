/**
 * Scheduled Shopify import, then buyer setup for eligible saved orders.
 * The Watson buyer-setup button remains a separate manual retry.
 */
import type { ShopifySyncResult } from "./shopifyOrdersSync";
import { syncShopifyOrders } from "./shopifyOrdersSync";
import {
  provisionBuyersAfterShopifyImport,
  type ShopifyBuyerBatchResult,
} from "./shopifyBuyerProvisionStore";

export interface ScheduledShopifyImportResult {
  sync: ShopifySyncResult;
  buyerSetup: ShopifyBuyerBatchResult | null;
  buyerSetupError: string | null;
}

export async function runScheduledShopifyImport(options: {
  syncOrders?: () => Promise<ShopifySyncResult>;
  provisionBuyers?: typeof provisionBuyersAfterShopifyImport;
  env?: NodeJS.ProcessEnv;
} = {}): Promise<ScheduledShopifyImportResult> {
  const syncOrders = options.syncOrders ?? (() => syncShopifyOrders({ triggerSource: "scheduled" }));
  const provisionBuyers = options.provisionBuyers ?? provisionBuyersAfterShopifyImport;
  const sync = await syncOrders();
  if (!sync.ok) {
    return { sync, buyerSetup: null, buyerSetupError: null };
  }
  try {
    const buyerSetup = await provisionBuyers({ env: options.env });
    return { sync, buyerSetup, buyerSetupError: null };
  } catch (error) {
    return {
      sync,
      buyerSetup: null,
      buyerSetupError: error instanceof Error ? error.message : "Buyer setup failed.",
    };
  }
}
