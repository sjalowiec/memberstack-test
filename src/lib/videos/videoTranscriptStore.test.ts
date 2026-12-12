import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { CATALOG_TRANSCRIPT_GENERATOR } from "../transcripts/catalogTranscriptData";
import { serializeCatalogTranscriptJson } from "../transcripts/generateCatalogTranscripts";
import type { VideoRepoChange } from "./videoCatalogGithub";
import {
  applyStoredTranscriptFileChanges,
  applyTranscriptFileEdits,
  generatedDocumentsFromChanges,
  loadDisplayedTranscriptParagraphs,
  saveGeneratedTranscriptDocuments,
  transcriptListings,
  VIDEO_TRANSCRIPT_FILE_DELETE_SQL,
  VIDEO_TRANSCRIPT_FILE_UPSERT_SQL,
  VIDEO_TRANSCRIPT_PARAGRAPHS_SQL,
} from "./videoTranscriptStore";

const MEMBER = "src/data/transcripts/generated/member.json";
const PUBLIC = "src/data/transcripts/generated/public.json";
const EN = "src/data/transcripts/en";
const DRAFTS = "src/data/transcripts/drafts/en";

function doc(kind: "public" | "member", paragraph: string) {
  return Buffer.from(
    serializeCatalogTranscriptJson({
      generator: CATALOG_TRANSCRIPT_GENERATOR,
      kind,
      records: [{ vimeoId: "151859578", sourceFile: "151859578.vtt", sourceSha256: "abc", paragraphs: [paragraph] }],
    }),
    "utf8",
  );
}

describe("transcript file edits", () => {
  it("stores a published VTT and lists it for the editor", () => {
    const next = applyTranscriptFileEdits([], [
      { path: `${EN}/151859578.vtt`, content: Buffer.from("WEBVTT\n\nHello pinwheel.\n", "utf8") },
    ]);
    expect(next).toHaveLength(1);
    expect(next[0].content).toContain("Hello pinwheel.");
    expect(transcriptListings(next).published.map((file) => file.name)).toEqual(["151859578.vtt"]);
    expect(transcriptListings(next).drafts).toEqual([]);
  });

  it("moves a draft to the published folder and deletes the draft", () => {
    const existing = applyTranscriptFileEdits([], [
      { path: `${DRAFTS}/151859578.vtt`, content: Buffer.from("WEBVTT\n\nHello pinwheel.\n", "utf8") },
    ]);
    const next = applyTranscriptFileEdits(existing, [
      { path: `${EN}/151859578.vtt`, copyOf: { path: `${DRAFTS}/151859578.vtt`, sha: existing[0].sha } },
      { path: `${DRAFTS}/151859578.vtt`, delete: true },
    ]);
    expect(next.map((file) => file.path)).toEqual([`${EN}/151859578.vtt`]);
    expect(next[0].content).toContain("Hello pinwheel.");
  });

  it("refuses to discard a file that is not an English VTT", () => {
    const change: VideoRepoChange = { path: "src/data/videos-public.json", content: Buffer.from("[]") };
    expect(() => applyTranscriptFileEdits([], [change])).toThrow(/could not be stored/);
  });

  it("refuses a copy when the stored VTT is missing", () => {
    expect(() =>
      applyTranscriptFileEdits([], [
        { path: `${EN}/151859578.vtt`, copyOf: { path: `${DRAFTS}/151859578.vtt`, sha: "missing" } },
      ]),
    ).toThrow(/could not be read/);
  });
});

describe("generated transcript documents", () => {
  it("keeps public and member documents and ignores the VTT bytes", () => {
    const docs = generatedDocumentsFromChanges([
      { path: MEMBER, content: doc("member", "Member only pinwheel.") },
      { path: PUBLIC, content: doc("public", "Free pinwheel.") },
      { path: `${EN}/151859578.vtt`, content: Buffer.from("WEBVTT") },
    ]);
    expect(docs.map((item) => item.kind)).toEqual(["member", "public"]);
    expect(docs[0].text).toContain("Member only pinwheel.");
    expect(docs[1].text).not.toContain("Member only pinwheel.");
  });

  it("refuses a document that is not a generated transcript", () => {
    expect(() =>
      generatedDocumentsFromChanges([{ path: MEMBER, content: Buffer.from("{}", "utf8") }]),
    ).toThrow(/could not be stored/);
  });
});

describe("transcript database writes", () => {
  it("upserts generated JSON and does not write the catalog", async () => {
    const writes: Array<{ sql: string; params?: unknown[] }> = [];
    await saveGeneratedTranscriptDocuments(
      [
        { path: MEMBER, content: doc("member", "Member only pinwheel.") },
        { path: `${EN}/151859578.vtt`, content: Buffer.from("WEBVTT") },
      ],
      async (run) => {
        await run(async (sql, params) => {
          writes.push({ sql, params });
          return [];
        });
      },
    );
    expect(writes).toHaveLength(1);
    expect(writes[0].sql).toContain("video_transcript_documents");
    expect(writes[0].params?.[0]).toBe("member");
    expect(String(writes[0].params?.[1])).toContain("Member only pinwheel.");
    expect(writes[0].sql).not.toContain("videos-public");
  });

  it("writes a VTT and does not report a delete of a file that was stored", async () => {
    const writes: string[] = [];
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("SELECT")) {
        return [{ path: `${DRAFTS}/151859578.vtt`, content: "WEBVTT\n\nold\n", sha: "old" }];
      }
      return [];
    });
    await applyStoredTranscriptFileChanges(
      [
        { path: `${EN}/151859578.vtt`, content: Buffer.from("WEBVTT\n\nHello pinwheel.\n", "utf8") },
        { path: `${DRAFTS}/151859578.vtt`, delete: true },
      ],
      query,
      async (run) => {
        await run(async (sql, params) => {
          writes.push(`${sql} ${JSON.stringify(params)}`);
          return [];
        });
      },
    );
    expect(writes.some((sql) => sql.includes(VIDEO_TRANSCRIPT_FILE_UPSERT_SQL.trim().slice(0, 20)))).toBe(true);
    expect(writes.some((sql) => sql.includes("Hello pinwheel."))).toBe(true);
    expect(writes.some((sql) => sql.includes(VIDEO_TRANSCRIPT_FILE_DELETE_SQL.trim().slice(0, 20)))).toBe(true);
    expect(writes.join("\n")).not.toContain("videos-public");
  });

  it("does not write when the upload path is refused", async () => {
    const transaction = vi.fn();
    await expect(
      applyStoredTranscriptFileChanges(
        [{ path: "notes.txt", content: Buffer.from("WEBVTT") }],
        async () => [],
        transaction,
      ),
    ).rejects.toThrow(/could not be stored/);
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe("one-video transcript reads", () => {
  const bundled = ["Deployed public sentence."];

  async function withDatabase<T>(run: () => Promise<T>): Promise<T> {
    const previous = process.env.VIDEO_CATALOG_DB_IN_TEST;
    process.env.VIDEO_CATALOG_DB_IN_TEST = "1";
    try {
      return await run();
    } finally {
      if (previous === undefined) delete process.env.VIDEO_CATALOG_DB_IN_TEST;
      else process.env.VIDEO_CATALOG_DB_IN_TEST = previous;
    }
  }

  function storedRow(kind: "public" | "member", paragraphs: unknown) {
    return {
      generator: CATALOG_TRANSCRIPT_GENERATOR,
      kind,
      records_type: "array",
      paragraphs,
    };
  }

  it("asks only for one audience and one video", () => {
    expect(VIDEO_TRANSCRIPT_PARAGRAPHS_SQL).toContain("WHERE kind = $1");
    expect(VIDEO_TRANSCRIPT_PARAGRAPHS_SQL).toContain("elem->>'vimeoId' = $2");
    expect(VIDEO_TRANSCRIPT_PARAGRAPHS_SQL).not.toMatch(/SELECT\s+kind,\s+document/i);
    expect(VIDEO_TRANSCRIPT_PARAGRAPHS_SQL).not.toContain("audit");
  });

  it("uses the deployed paragraphs without a query when the database is off", async () => {
    const query = vi.fn();
    const paragraphs = await loadDisplayedTranscriptParagraphs("public", "151859578", bundled, query);
    expect(paragraphs).toEqual(bundled);
    expect(query).not.toHaveBeenCalled();
  });

  it("returns the saved paragraphs immediately, including a later edit", async () => {
    let current = ["First saved sentence."];
    const query = vi.fn(async () => [storedRow("public", current)]);
    await withDatabase(async () => {
      await expect(loadDisplayedTranscriptParagraphs("public", "151859578", bundled, query)).resolves.toEqual([
        "First saved sentence.",
      ]);
      current = ["Edited sentence."];
      await expect(loadDisplayedTranscriptParagraphs("public", "151859578", bundled, query)).resolves.toEqual([
        "Edited sentence.",
      ]);
    });
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenNthCalledWith(1, VIDEO_TRANSCRIPT_PARAGRAPHS_SQL, ["public", "151859578"]);
    expect(query).toHaveBeenNthCalledWith(2, VIDEO_TRANSCRIPT_PARAGRAPHS_SQL, ["public", "151859578"]);
  });

  it("keeps the deployed transcript when storage is missing, invalid, or unavailable", async () => {
    await withDatabase(async () => {
      await expect(loadDisplayedTranscriptParagraphs("member", "151859578", bundled, async () => [])).resolves.toEqual(
        bundled,
      );
      await expect(
        loadDisplayedTranscriptParagraphs("member", "151859578", bundled, async () => [
          { generator: "other", kind: "member", records_type: "array", paragraphs: ["Secret member sentence."] },
        ]),
      ).resolves.toEqual(bundled);
      await expect(
        loadDisplayedTranscriptParagraphs("member", "151859578", bundled, async () => {
          throw new Error('invalid input syntax for type json: "member only pinwheel"');
        }),
      ).resolves.toEqual(bundled);
      await expect(
        loadDisplayedTranscriptParagraphs("public", "151859578", bundled, async () => {
          throw new Error("connect ECONNREFUSED");
        }),
      ).resolves.toEqual(bundled);
    });
  });

  it("shows nothing when the valid document does not include that video", async () => {
    const query = vi.fn(async () => [storedRow("member", null)]);
    await withDatabase(async () => {
      await expect(loadDisplayedTranscriptParagraphs("member", "151859578", bundled, query)).resolves.toEqual([]);
    });
  });
});

describe("visitor and status transcript reads", () => {
  const sources = [
    ["src", "pages", "videos", "[id].astro"],
    ["netlify", "functions", "catalog-video-embed.ts"],
    ["src", "pages", "api", "admin", "videos", "status.ts"],
  ].map((parts) => readFileSync(join(process.cwd(), ...parts), "utf8"));

  it("does not load every transcript document", () => {
    for (const source of sources) {
      expect(source).not.toContain("loadDisplayedTranscriptArtifact");
      expect(source).not.toContain("loadStoredGeneratedTranscriptTexts");
      expect(source).not.toContain("VIDEO_TRANSCRIPT_DOCUMENT_LIST_SQL");
      expect(source).toContain("loadDisplayedTranscriptParagraphs");
    }
  });
});
