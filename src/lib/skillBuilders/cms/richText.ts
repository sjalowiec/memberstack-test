/**
 * Small formatting sanitizer for Skill Builder writing fields.
 * Bold and italic only. Staff never edit HTML or JSON.
 */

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
    .replace(/&/g, "&amp;")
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

/**
 * Keep strong, em, br, and p. Everything else becomes text.
 * Idempotent for already-clean markup.
 */
export function sanitizeCmsRichText(input: unknown): string {
  if (typeof input !== "string") return "";
  const raw = input.replace(/\u0000/g, "").trim();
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
