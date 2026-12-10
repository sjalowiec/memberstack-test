import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isAdminProtectedPath } from "../../lib/admin/adminPageGate";
import {
  UTM_CAMPAIGN_REPORT_HREF,
  UTM_VISITS_UNAVAILABLE_MESSAGE,
  UTM_VISITS_UNAVAILABLE_NOTE,
} from "../../lib/analytics/utmCampaignReport";
import {
  KNIT_ABLE_EMAIL_DATE_LABEL,
  KNIT_ABLE_EMAIL_TRACKING_NOTE,
} from "../../lib/knit-ables/emailTracking";
import { KNIT_ABLE_PUBLIC_HOUR_LABEL } from "../../lib/knit-ables/schedule";
import { DEFAULT_SALES_RANGE_PRESET, resolveDayRange } from "../../lib/watson/salesReportDates";

const everyday = readFileSync(resolve("src/pages/admin/everyday/index.astro"), "utf8");
const dakOrders = readFileSync(resolve("src/pages/admin/everyday/dak-orders.astro"), "utf8");
const dakLookup = readFileSync(resolve("src/pages/api/admin/everyday/dak-orders/lookup.ts"), "utf8");
const dakFulfill = readFileSync(resolve("src/pages/api/admin/everyday/dak-orders/fulfill.ts"), "utf8");
const utmTracking = readFileSync(resolve("src/pages/admin/everyday/utm-tracking.astro"), "utf8");
const knitAbles = readFileSync(resolve("src/pages/admin/everyday/knit-ables.astro"), "utf8");
const watson = readFileSync(resolve("src/pages/watson/knit-ables.astro"), "utf8");
const customers = readFileSync(resolve("src/pages/watson/customers/index.astro"), "utf8");
const helpHub = readFileSync(resolve("src/pages/admin/help-hub.astro"), "utf8");
const salesReport = readFileSync(resolve("src/pages/watson/sales/report.astro"), "utf8");
const marketingCalendar = readFileSync(resolve("src/pages/admin/marketing-calendar.astro"), "utf8");
const whatsNew = readFileSync(resolve("src/pages/watson/whats-new.astro"), "utf8");
const tipOfTheWeek = readFileSync(resolve("src/pages/watson/tip-of-the-week.astro"), "utf8");
const contactMessages = readFileSync(resolve("src/pages/watson/contact-messages/index.astro"), "utf8");
const videoReplies = readFileSync(resolve("src/pages/watson/video-replies.astro"), "utf8");
const scheduleScript = readFileSync(resolve("src/scripts/watsonKnitAbleSchedule.ts"), "utf8");

const cardOrder = [
  'href="/watson/customers">Find a customer',
  'href="/admin/everyday/dak-orders">Save a license and send the delivery email',
  'href="/watson/sales/report">View monthly sales report',
  'href="/admin/marketing-calendar">View marketing calendar',
  'href="/admin/everyday/utm-tracking">Review campaign traffic',
  'href="/watson/whats-new">Manage What’s New',
  'href="/admin/everyday/knit-ables">Manage Knit-ables',
  'href="/admin/help-hub">Manage Help Hub',
  'href="/watson/tip-of-the-week">Tip of the Week Editor',
  'href="/watson/contact-messages">Contact Messages',
  'href="/watson/video-replies">Customer Video Replies',
];

describe("Everyday Admin page", () => {
  it("is behind the existing admin gate", () => {
    expect(isAdminProtectedPath("/admin/everyday")).toBe(true);
    expect(isAdminProtectedPath("/admin/everyday/utm-tracking")).toBe(true);
    expect(isAdminProtectedPath("/admin/everyday/knit-ables")).toBe(true);
    expect(isAdminProtectedPath("/admin/everyday/dak-orders")).toBe(true);
    expect(isAdminProtectedPath("/api/admin/everyday/dak-orders/lookup")).toBe(true);
    expect(isAdminProtectedPath("/api/admin/everyday/dak-orders/fulfill")).toBe(true);
    expect(isAdminProtectedPath("/api/admin/everyday/knit-ables/puppy-love-mittens")).toBe(true);
    expect(isAdminProtectedPath("/api/admin/everyday/knit-ables/featured")).toBe(true);
    expect(everyday).toContain("export const prerender = false");
    expect(utmTracking).toContain("export const prerender = false");
    expect(knitAbles).toContain("export const prerender = false");
    expect(dakOrders).toContain("export const prerender = false");
    expect(dakOrders).toContain("Fulfill DAK Order");
    expect(dakOrders).toContain("data-dak-email");
    expect(dakOrders).toContain("data-dak-first-name");
    expect(dakOrders).toContain("data-dak-version");
    expect(dakOrders).toContain("data-dak-license");
    expect(dakOrders).toContain("data-dak-subject");
    expect(dakOrders).toContain("data-dak-body");
    expect(dakOrders.match(/Save and Send/g)).toHaveLength(1);
    expect(dakOrders).toContain("Save and Send");
    expect(dakLookup).toContain("requireAdminForRequest");
    expect(dakFulfill).toContain("requireAdminForRequest");
    expect(dakFulfill).toContain("fulfillDakOrder");
  });

  it("is a landing page with one link on each card", () => {
    expect(everyday).toContain("<h1>Everyday Admin</h1>");
    expect(everyday).toContain("What do you want to do today?");
    expect(everyday).toContain("<h3>Customers</h3>");
    expect(everyday).toContain("<h3>Fulfill DAK Order</h3>");
    expect(everyday).toContain("<h3>Sales</h3>");
    expect(everyday).toContain("<h3>Marketing Calendar</h3>");
    expect(everyday).toContain("<h3>UTM Tracking</h3>");
    expect(everyday).toContain("<h3>What’s New</h3>");
    expect(everyday).toContain("<h3>Knit-ables</h3>");
    expect(everyday).toContain("<h3>Help Hub</h3>");
    expect(everyday).toContain("<h3>Tip of the Week Editor</h3>");
    expect(everyday).toContain("<h3>Contact Messages</h3>");
    expect(everyday).toContain("<h3>Customer Video Replies</h3>");
    expect(tipOfTheWeek).toContain('heading="Tip of the Week"');
    expect(contactMessages).toContain('heading="Contact Messages"');
    expect(videoReplies).toContain('heading="Video Replies"');
    expect(marketingCalendar).toContain("<h1>Marketing calendar</h1>");
    expect(marketingCalendar).toContain("KIN marketing calendar");
    expect(whatsNew).toContain('heading="What’s New"');
    expect(whatsNew).toContain("data-wn-open-create");
    expect(whatsNew).toContain("Add Update");
    expect(whatsNew).toContain("data-wn-edit");
    expect(everyday.match(/<a /g)).toHaveLength(cardOrder.length);

    let previous = -1;
    for (const card of cardOrder) {
      const index = everyday.indexOf(card);
      expect(index).toBeGreaterThan(previous);
      previous = index;
    }

    expect(everyday).not.toContain("data-utm-tracking");
    expect(everyday).not.toContain("knit-able-search");
    expect(everyday).not.toContain("Featured on homepage:");
    expect(everyday).not.toContain("everyday-table");
    expect(customers).toContain("searchCustomers");
    expect(helpHub).toContain("Help Hub Admin");
    expect(helpHub).toContain("Create New Help Hub Entry");
  });

  it("opens the existing sales report on its default monthly view", () => {
    expect(everyday).toContain('href="/watson/sales/report"');
    expect(everyday).not.toContain("/watson/sales/report?");
    expect(salesReport).toContain("loadSalesReport");
    expect(salesReport).toContain("WatsonSalesReport");
    expect(salesReport).toContain("Defaults to This Month");
    expect(DEFAULT_SALES_RANGE_PRESET).toBe("month");
    const resolved = resolveDayRange({});
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.range.preset).toBe("month");
  });

  it("keeps homepage feature, search, and the Knit-able table on the management page", () => {
    expect(knitAbles).toContain("Featured on homepage:");
    expect(knitAbles).toContain("View homepage");
    expect(knitAbles).toContain('href="/"');
    expect(knitAbles).toMatch(/everyday-admin__search">\s*Search/);
    expect(knitAbles).toContain("Status and publish date");
    expect(knitAbles).toContain(">Email<");
    expect(knitAbles).toContain(">Actions<");
    expect(knitAbles).toContain("No date recorded");
    expect(knitAbles).toContain("Preview");
    expect(knitAbles).toContain("data-manage-toggle");
    expect(knitAbles).toContain("Manage");
    expect(knitAbles).toContain("Feature on homepage");
    expect(knitAbles).toContain("data-knit-able-schedule");
    expect(knitAbles).toContain("data-knit-able-email");
    expect(knitAbles).toContain("KNIT_ABLE_EMAIL_DATE_LABEL");
    expect(knitAbles).toContain("KNIT_ABLE_EMAIL_TRACKING_NOTE");
    expect(knitAbles).toContain("KNIT_ABLE_PUBLIC_HOUR_LABEL");
    expect(knitAbles).not.toContain("everyday-panel");
    expect(knitAbles).not.toContain("data-utm-tracking");
    expect(knitAbles).not.toMatch(/<h2/);
    expect(KNIT_ABLE_EMAIL_DATE_LABEL).toBe("Email send date (manually tracked)");
    expect(KNIT_ABLE_EMAIL_TRACKING_NOTE).toContain("ActiveCampaign scheduling stays in ActiveCampaign.");
    expect(KNIT_ABLE_PUBLIC_HOUR_LABEL).toBe("12:00 a.m. Pacific");
    expect(knitAbles).toContain("/api/admin/everyday/knit-ables/");
    expect(knitAbles).not.toContain("/api/watson/knit-ables/");
  });

  it("keeps campaign links, visit status, and the Analytics report together", () => {
    expect(utmTracking).toContain("utmTrackingCard(loadUtmCampaignReport())");
    expect(utmTracking).toContain('data-utm-tracking');
    expect(utmTracking).toContain('data-utm-status="unavailable"');
    expect(utmTracking).toContain("{utmCard.campaign}");
    expect(utmTracking).toContain("{link.href}");
    expect(utmTracking).toContain("{link.label}");
    expect(utmTracking).toContain("Visits: {utmCard.visitsLabel}");
    expect(utmTracking).toContain("{utmCard.message}");
    expect(utmTracking).toContain("{utmCard.note}");
    expect(utmTracking).toContain("{utmCard.reportHref}");
    expect(utmTracking).toContain("{utmCard.reportLinkLabel}");
    expect(utmTracking).toContain("{utmCard.columns.campaign}");
    expect(utmTracking).toContain("{utmCard.columns.source}");
    expect(utmTracking).toContain("{utmCard.columns.visits}");
    expect(utmTracking).toContain("{utmCard.windowLabel}");
    expect(utmTracking).not.toContain("knit-able-search");
    expect(utmTracking).not.toContain("Featured on homepage:");
    expect(UTM_VISITS_UNAVAILABLE_MESSAGE).toContain("unavailable");
    expect(UTM_VISITS_UNAVAILABLE_NOTE).toContain("not zero");
    expect(UTM_CAMPAIGN_REPORT_HREF).toContain("lifecycle-traffic-acquisition-v2");
    expect(utmTracking).not.toContain(">0<");
  });

  it("leaves the Watson Knit-ables page on its own schedule control", () => {
    expect(watson).toContain("Preview");
    expect(watson).toContain("initKnitAbleScheduleAdmin()");
    expect(watson).toContain("data-knit-able-schedule");
    expect(scheduleScript).toContain("/api/watson/knit-ables/");
    expect(scheduleScript).toContain("[data-knit-able-row]");
  });
});
