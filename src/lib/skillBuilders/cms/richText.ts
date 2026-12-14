/**
 * Small formatting sanitizer for Skill Builder writing fields.
 * Most fields keep bold and italic. Machine steps may also keep a safe link.
 */
import { glossarySlugFromTermHref } from "../../glossary/glossaryTermModalClient";

const ALLOWED = new Set(["strong", "em", "br", "p"]);
const RENAME: Record<string, string> = { b: "strong", i: "em" };
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed"]);

export function cmsPlainText(value: string): string {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function cmsRichTextIsEmpty(value: string): boolean {
  return cmsPlainText(value).length === 0;
}

function escapeText(value: string): string {
  return value
    .replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/gi, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function plainToRich(value: string): string {
  const text = value.replace(/\r\n/g, "\n").trim();
  if (!text) return "";
  return text
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeText(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function escapeAttr(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}

/**
 * Nonbreaking spaces in a machine step, including a space already saved as
 * visible `&amp;nbsp;` text. The match stops at that entity, so an ordinary
 * `&amp;` in the same step is left alone.
 */
const MACHINE_STEP_NBSP =
  /&(?:amp;|#0*38;|#x0*26;)*(?:nbsp|#0*160|#x0*a0);|\u00A0/gi;

function normalizeMachineStepSpaces(value: string): string {
  return value.replace(MACHINE_STEP_NBSP, " ");
}

function isSafeStepHref(href: string): boolean {
  const value = href.trim();
  if (!value || value.length > 500 || /[\s<>"']/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && !value.includes("..")) {
    return true;
  }
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function decodeAttr(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function hrefFromToken(token: string): string {
  const match = token.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i);
  return decodeAttr((match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim());
}

/** Glossary addresses become a site path the shared glossary window already understands. */
function glossaryLinkHref(href: string): string | null {
  const slug = glossarySlugFromTermHref(href);
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return null;
  return `/glossary/${slug}`;
}

/**
 * Keep strong, em, br, and p. Machine steps may also keep a safe link.
 * Everything else becomes text. Idempotent for already-clean markup.
 */
export function sanitizeCmsRichText(input: unknown): string {
  return sanitizeCmsMarkup(input, false);
}

/** Machine-step formatting: bold, italic, line breaks, and safe links. */
export function sanitizeCmsMachineStep(input: unknown): string {
  return sanitizeCmsMarkup(input, true);
}

function sanitizeCmsMarkup(input: unknown, machineStep: boolean): string {
  if (typeof input !== "string") return "";
  const source = machineStep ? normalizeMachineStepSpaces(input) : input;
  const raw = source.replace(/\u0000/g, "").trim();
  if (!raw) return "";
  if (!/<[a-z!/]/i.test(raw)) return plainToRich(raw);

  const cleaned = raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\?(?:[\s\S]*?)\?>/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");

  let out = "";
  const stack: string[] = [];
  let index = 0;
  let skipUntil: string | null = null;

  while (index < cleaned.length) {
    const lt = cleaned.indexOf("<", index);
    if (lt < 0) {
      if (!skipUntil) out += escapeText(cleaned.slice(index));
      break;
    }
    if (!skipUntil && lt > index) out += escapeText(cleaned.slice(index, lt));

    const gt = cleaned.indexOf(">", lt + 1);
    if (gt < 0) {
      if (!skipUntil) out += escapeText(cleaned.slice(lt));
      break;
    }

    const token = cleaned.slice(lt + 1, gt).trim();
    index = gt + 1;
    if (!token) continue;

    const closing = token.startsWith("/");
    const nameMatch = (closing ? token.slice(1) : token).match(/^([a-zA-Z0-9]+)/);
    if (!nameMatch) continue;
    const rawName = nameMatch[1].toLowerCase();
    const name = RENAME[rawName] ?? rawName;

    if (skipUntil) {
      if (closing && rawName === skipUntil) skipUntil = null;
      continue;
    }

    if (!closing && DROP_WITH_CONTENT.has(rawName)) {
      skipUntil = rawName;
      continue;
    }

    if (machineStep && name === "div") {
      if (!closing && out.length > 0 && !/(?:<br>|<p>)$/.test(out)) out += "<br>";
      continue;
    }

    if (machineStep && name === "a") {
      if (closing) {
        const found = stack.lastIndexOf("a");
        if (found < 0) continue;
        while (stack.length > found) {
          const top = stack.pop();
          if (top) out += `</${top}>`;
        }
        continue;
      }
      const href = hrefFromToken(token);
      const glossaryHref = glossaryLinkHref(href);
      const safeHref = glossaryHref ?? (isSafeStepHref(href) ? href : "");
      if (!safeHref) continue;
      stack.push("a");
      out += `<a href="${escapeAttr(safeHref)}"${glossaryHref ? ' class="glossary-link"' : ""}>`;
      continue;
    }

    if (!ALLOWED.has(name)) continue;

    if (name === "br") {
      if (!closing) out += "<br>";
      continue;
    }

    if (closing) {
      const found = stack.lastIndexOf(name);
      if (found < 0) continue;
      while (stack.length > found) {
        const top = stack.pop();
        if (top) out += `</${top}>`;
      }
      continue;
    }

    stack.push(name);
    out += `<${name}>`;
  }

  while (stack.length) {
    const top = stack.pop();
    if (top) out += `</${top}>`;
  }

  return out.replace(/(?:<p>\s*(?:<br>)?\s*<\/p>)+/g, "").trim();
}
