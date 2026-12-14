/**
 * Watson Skill Builder list and fill-in-the-blanks editor.
 * The browser sends field values. The server stores and checks them.
 */
import {
  emptySkillBuilderDocument,
  type CmsSkillBuilderDocument,
  type CmsResourceLink,
  type CmsVideoRef,
} from "../lib/skillBuilders/cms/document";
import { resolveSkillBuilderPromotion } from "../lib/skillBuilders/cms/promotion";
import { slugFromTitle } from "../lib/skillBuilders/cms/slug";
import { buildGlossaryLinkHtml } from "../lib/glossary/glossaryPickerCatalog";

type BuilderStatus = "draft" | "published";

type BuilderDetail = {
  id: string;
  status: BuilderStatus;
  document: CmsSkillBuilderDocument;
};

type BuilderSummary = {
  id: string;
  title: string;
  slug: string;
  status: BuilderStatus;
};

type SaveIntent = "draft" | "publish" | "unpublish";

export function mountWatsonSkillBuilderAdmin(root: ParentNode = document): void {
  const home = root.querySelector<HTMLElement>("[data-sb-admin-home]");
  const editor = root.querySelector<HTMLElement>("[data-sb-editor]");
  const rows = root.querySelector<HTMLElement>("[data-sb-admin-rows]");
  const listStatus = root.querySelector<HTMLElement>("[data-sb-list-status]");
  const editorStatus = root.querySelector<HTMLElement>("[data-editor-status]");
  const editorState = root.querySelector<HTMLElement>("[data-editor-state]");
  const reactions = root.querySelector<HTMLElement>("[data-sb-reactions]");
  if (!home || !editor || !rows) return;

  let currentId: string | null = null;
  let status: BuilderStatus = "draft";
  let slugManual = false;
  let hydrating = false;
  let savedSnapshot = "";
  let saving = false;

  const titleInput = field("title");
  const slugInput = field("slug");

  function field(name: string): HTMLInputElement | HTMLTextAreaElement {
    const input = editor.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-field="${name}"]`);
    if (!input) throw new Error(`Missing Skill Builder field ${name}.`);
    return input;
  }

  function readRich(key: string): string {
    return editor.querySelector<HTMLElement>(`[data-rich="${key}"] [data-rich-editor]`)?.innerHTML ?? "";
  }

  function writeRich(key: string, html: string): void {
    const node = editor.querySelector<HTMLElement>(`[data-rich="${key}"] [data-rich-editor]`);
    if (node) node.innerHTML = html;
  }

  function listEl(name: string): HTMLElement {
    const list = editor.querySelector<HTMLElement>(`[data-list="${name}"]`);
    if (!list) throw new Error(`Missing list ${name}.`);
    return list;
  }

  function isDirty(): boolean {
    return JSON.stringify(readDocument()) !== savedSnapshot;
  }

  function confirmLeave(): boolean {
    if (!isDirty()) return true;
    return window.confirm("You have unsaved changes. Leave this Skill Builder without saving?");
  }

  function setEditorMessage(message: string, isError = false): void {
    if (!editorStatus) return;
    editorStatus.textContent = message;
    editorStatus.classList.toggle("is-error", isError);
  }

  function clearFieldErrors(): void {
    editor.querySelectorAll<HTMLElement>("[data-field-error]").forEach((node) => {
      node.textContent = "";
      node.hidden = true;
    });
  }

  function showFieldError(fieldName: string | null | undefined, message: string): void {
    clearFieldErrors();
    if (!fieldName) return;
    const node = editor.querySelector<HTMLElement>(`[data-field-error="${fieldName}"]`);
    if (!node) return;
    node.hidden = false;
    node.textContent = message;
  }

  function updateSlugPreview(): void {
    const preview = editor.querySelector<HTMLElement>("[data-slug-preview]");
    if (preview) preview.textContent = slugInput.value.trim() || "…";
  }

  function updateStateLabel(): void {
    if (!editorState) return;
    editorState.textContent = status === "published" ? "Published" : "Draft";
    const unpublish = editor.querySelector<HTMLButtonElement>("[data-action='unpublish']");
    if (unpublish) unpublish.hidden = status !== "published";
  }

  function wireRich(container: ParentNode): void {
    container.querySelectorAll<HTMLElement>("[data-rich]").forEach((rich) => {
      if (rich.dataset.wired === "true") return;
      rich.dataset.wired = "true";
      rich.querySelectorAll<HTMLButtonElement>("[data-rich-cmd]").forEach((button) => {
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", () => {
          const target = rich.querySelector<HTMLElement>("[data-rich-editor]");
          if (!target) return;
          const command = button.dataset.richCmd ?? "bold";
          if (command === "glossary") {
            openGlossaryPicker(target);
            return;
          }
          const range = selectedRange(target);
          target.focus();
          restoreRange(range);
          if (command === "link") {
            const url = window.prompt("Web address. A site path starts with /.", "https://");
            if (!url?.trim()) return;
            target.focus();
            restoreRange(range);
            document.execCommand("createLink", false, url.trim());
            return;
          }
          document.execCommand(command === "italic" ? "italic" : "bold");
        });
      });
    });
  }

  function toolbar(rich: HTMLElement, machineStep = false): void {
    const bar = document.createElement("div");
    bar.className = "sb-admin-toolbar";
    bar.setAttribute("role", "toolbar");
    bar.append(commandButton("bold", "Bold"), commandButton("italic", "Italic"));
    if (machineStep) {
      bar.append(commandButton("link", "Link"), commandButton("glossary", "Glossary link"));
    }
    const editorNode = document.createElement("div");
    editorNode.className = "sb-admin-rich__editor";
    editorNode.dataset.richEditor = "true";
    editorNode.contentEditable = "true";
    editorNode.setAttribute("role", "textbox");
    editorNode.setAttribute("aria-multiline", "true");
    rich.append(bar, editorNode);
  }

  function commandButton(command: string, label: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sb-admin-tool";
    button.dataset.richCmd = command;
    button.textContent = label;
    return button;
  }

  let glossaryTarget: HTMLElement | null = null;
  let glossaryRange: Range | null = null;
  let glossaryTimer = 0;
  const glossaryPanel = document.createElement("div");
  glossaryPanel.className = "sb-admin-glossary";
  glossaryPanel.hidden = true;
  glossaryPanel.innerHTML = `
    <div class="sb-admin-glossary__panel" role="dialog" aria-label="Insert a glossary link">
      <label class="sb-admin-label">Search glossary entries
        <input type="search" data-glossary-query placeholder="Type a term" />
      </label>
      <p class="sb-admin-note" data-glossary-status>Select the words in the step, then search.</p>
      <ul class="sb-admin-glossary__list" data-glossary-results></ul>
      <button type="button" class="sb-admin-tool" data-glossary-cancel>Cancel</button>
    </div>
  `;
  editor.append(glossaryPanel);
  const glossaryQuery = glossaryPanel.querySelector<HTMLInputElement>("[data-glossary-query]");
  const glossaryStatus = glossaryPanel.querySelector<HTMLElement>("[data-glossary-status]");
  const glossaryResults = glossaryPanel.querySelector<HTMLElement>("[data-glossary-results]");

  function selectedRange(target: HTMLElement): Range | null {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    return target.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
  }

  function restoreRange(range: Range | null): void {
    if (!range) return;
    const selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function closeGlossaryPicker(): void {
    glossaryPanel.hidden = true;
    glossaryTarget = null;
    glossaryRange = null;
  }

  function openGlossaryPicker(target: HTMLElement): void {
    glossaryTarget = target;
    glossaryRange = selectedRange(target);
    glossaryPanel.hidden = false;
    if (glossaryQuery) {
      glossaryQuery.value = "";
      glossaryQuery.focus();
    }
    if (glossaryStatus) glossaryStatus.textContent = "Select the words in the step, then search.";
    if (glossaryResults) glossaryResults.replaceChildren();
  }

  function insertGlossaryChoice(slug: string, term: string): void {
    const target = glossaryTarget;
    const range = glossaryRange;
    if (!target) return;
    target.focus();
    restoreRange(range);
    const selected = window.getSelection()?.toString().trim() ?? "";
    document.execCommand("insertHTML", false, buildGlossaryLinkHtml(slug, selected || term));
    closeGlossaryPicker();
  }

  async function searchGlossary(query: string): Promise<void> {
    if (!glossaryStatus || !glossaryResults) return;
    const trimmed = query.trim();
    if (!trimmed) {
      glossaryStatus.textContent = "Type a glossary term.";
      glossaryResults.replaceChildren();
      return;
    }
    glossaryStatus.textContent = "Searching…";
    let response: Response;
    try {
      response = await fetch(`/api/watson/skill-builders/glossary?q=${encodeURIComponent(trimmed)}`, {
        credentials: "same-origin",
      });
    } catch {
      glossaryStatus.textContent = "The glossary could not be searched.";
      glossaryResults.replaceChildren();
      return;
    }
    if (!response.ok) {
      glossaryStatus.textContent = "The glossary could not be searched.";
      glossaryResults.replaceChildren();
      return;
    }
    const body = (await response.json()) as { entries?: Array<{ term?: string; slug?: string }> };
    const entries = Array.isArray(body.entries) ? body.entries : [];
    glossaryResults.replaceChildren();
    if (entries.length === 0) {
      glossaryStatus.textContent = "No glossary entries match.";
      return;
    }
    glossaryStatus.textContent = "Choose an entry. The selected words become the link.";
    for (const entry of entries) {
      const term = String(entry.term ?? "").trim();
      const slug = String(entry.slug ?? "").trim();
      if (!term || !slug) continue;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sb-admin-glossary__choice";
      button.textContent = term;
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => insertGlossaryChoice(slug, term));
      item.append(button);
      glossaryResults.append(item);
    }
  }

  glossaryQuery?.addEventListener("input", () => {
    window.clearTimeout(glossaryTimer);
    const query = glossaryQuery.value;
    glossaryTimer = window.setTimeout(() => {
      void searchGlossary(query);
    }, 250);
  });
  glossaryPanel.querySelector("[data-glossary-cancel]")?.addEventListener("click", closeGlossaryPicker);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !glossaryPanel.hidden) closeGlossaryPicker();
  });

  function moveButtons(row: HTMLElement, list: HTMLElement, label: string): void {
    const up = document.createElement("button");
    up.type = "button";
    up.className = "sb-admin-tool";
    up.textContent = "Move up";
    up.addEventListener("click", () => move(row, list, -1, label));
    const down = document.createElement("button");
    down.type = "button";
    down.className = "sb-admin-tool";
    down.textContent = "Move down";
    down.addEventListener("click", () => move(row, list, 1, label));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "sb-admin-tool";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      row.remove();
      renumber(list, label);
    });
    const actions = document.createElement("div");
    actions.className = "sb-admin-row-actions";
    actions.append(up, down, remove);
    row.append(actions);
  }

  function move(row: HTMLElement, list: HTMLElement, direction: number, label: string): void {
    if (direction < 0 && row.previousElementSibling) {
      list.insertBefore(row, row.previousElementSibling);
    } else if (direction > 0 && row.nextElementSibling) {
      list.insertBefore(row.nextElementSibling, row);
    }
    renumber(list, label);
  }

  function renumber(list: HTMLElement, label: string): void {
    Array.from(list.children).forEach((node, index) => {
      const slot = node.querySelector("[data-row-label]");
      if (slot) slot.textContent = `${label} ${index + 1}`;
    });
  }

  function textRow(listName: string, attr: string, label: string, value = ""): void {
    const list = listEl(listName);
    const row = document.createElement("div");
    row.className = "sb-admin-row";
    const heading = document.createElement("p");
    heading.className = "sb-admin-row-label";
    heading.dataset.rowLabel = "true";
    const input = document.createElement("input");
    input.type = "text";
    input.value = value;
    input.setAttribute(attr, "true");
    row.append(heading, input);
    moveButtons(row, list, label);
    list.append(row);
    renumber(list, label);
  }

  function richRow(listName: string, label: string, html = ""): void {
    const list = listEl(listName);
    const row = document.createElement("div");
    row.className = "sb-admin-row";
    const heading = document.createElement("p");
    heading.className = "sb-admin-row-label";
    heading.dataset.rowLabel = "true";
    const rich = document.createElement("div");
    rich.dataset.rich = "step";
    toolbar(rich, listName === "steps");
    const editorNode = rich.querySelector<HTMLElement>("[data-rich-editor]");
    if (editorNode) editorNode.innerHTML = html;
    row.append(heading, rich);
    moveButtons(row, list, label);
    list.append(row);
    wireRich(row);
    renumber(list, label);
  }

  function videoRow(listName: string, video?: CmsVideoRef): void {
    const list = listEl(listName);
    const row = document.createElement("div");
    row.className = "sb-admin-row";
    row.dataset.videoRow = "true";
    const heading = document.createElement("p");
    heading.className = "sb-admin-row-label";
    heading.dataset.rowLabel = "true";
    const idLabel = document.createElement("label");
    idLabel.className = "sb-admin-label";
    idLabel.append("Knit it Now video ID");
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "numeric";
    input.dataset.videoId = "true";
    input.value = video?.contentId ?? "";
    const lookup = document.createElement("button");
    lookup.type = "button";
    lookup.className = "sb-admin-tool";
    lookup.textContent = "Look up";
    const meta = document.createElement("p");
    meta.className = "sb-admin-video-meta";
    meta.dataset.videoMeta = "true";
    const image = document.createElement("img");
    image.className = "sb-admin-video-thumb";
    image.alt = "";
    image.hidden = true;
    image.dataset.videoThumb = "true";
    const introLabel = document.createElement("p");
    introLabel.className = "sb-admin-label";
    introLabel.textContent = "Introductory text, optional";
    const rich = document.createElement("div");
    rich.dataset.rich = "videoIntro";
    toolbar(rich);
    const editorNode = rich.querySelector<HTMLElement>("[data-rich-editor]");
    if (editorNode) editorNode.innerHTML = video?.introHtml ?? "";
    idLabel.append(input);
    row.append(heading, idLabel, lookup, meta, image, introLabel, rich);
    moveButtons(row, list, "Video");
    list.append(row);
    wireRich(row);
    renumber(list, "Video");
    lookup.addEventListener("click", () => void lookupVideo(row));
    input.addEventListener("blur", () => void lookupVideo(row));
    if (video?.contentId) void lookupVideo(row);
  }

  async function lookupVideo(row: HTMLElement): Promise<void> {
    const id = row.querySelector<HTMLInputElement>("[data-video-id]")?.value.trim() ?? "";
    const meta = row.querySelector<HTMLElement>("[data-video-meta]");
    const image = row.querySelector<HTMLImageElement>("[data-video-thumb]");
    if (!meta || !image) return;
    if (!/^\d{1,12}$/.test(id)) {
      meta.textContent = id ? "Enter the video ID number." : "";
      image.hidden = true;
      return;
    }
    meta.textContent = "Looking up the video…";
    try {
      const response = await fetch(`/api/watson/skill-builders/videos/${encodeURIComponent(id)}`);
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        video?: { title?: string; thumbnailUrl?: string };
      };
      if (!response.ok || !body.ok || !body.video) {
        meta.textContent = body.error || "That video was not found.";
        image.hidden = true;
        return;
      }
      meta.textContent = body.video.title || "Video";
      if (body.video.thumbnailUrl) {
        image.src = body.video.thumbnailUrl;
        image.hidden = false;
      } else {
        image.hidden = true;
      }
    } catch {
      meta.textContent = "The video lookup did not finish. Try again.";
      image.hidden = true;
    }
  }

  function linkRow(link?: CmsResourceLink): void {
    const list = listEl("links");
    const row = document.createElement("div");
    row.className = "sb-admin-row";
    row.dataset.linkRow = "true";
    const heading = document.createElement("p");
    heading.className = "sb-admin-row-label";
    heading.dataset.rowLabel = "true";
    const label = document.createElement("input");
    label.type = "text";
    label.placeholder = "Link label";
    label.dataset.linkLabel = "true";
    label.value = link?.label ?? "";
    const href = document.createElement("input");
    href.type = "text";
    href.placeholder = "/patterns/… or https://…";
    href.dataset.linkHref = "true";
    href.value = link?.href ?? "";
    row.append(heading, label, href);
    moveButtons(row, list, "Link");
    list.append(row);
    renumber(list, "Link");
  }

  function clearList(name: string): void {
    listEl(name).replaceChildren();
  }

  function readDocument(): CmsSkillBuilderDocument {
    return {
      title: field("title").value,
      slug: field("slug").value,
      catalogDescription: field("catalogDescription").value,
      introductionHtml: readRich("introductionHtml"),
      thumbnailUrl: field("thumbnailUrl").value,
      thumbnailAlt: field("thumbnailAlt").value,
      practice: {
        descriptionHtml: readRich("practiceDescriptionHtml"),
        bullets: texts("bullets", "[data-bullet-text]"),
      },
      videos: videosIn("videos"),
      atYourMachine: {
        introHtml: readRich("machineIntroHtml"),
        steps: richTexts("steps"),
      },
      sueTipHtml: readRich("sueTipHtml"),
      experiment: {
        heading: field("experimentHeading").value,
        instructionsHtml: readRich("experimentInstructionsHtml"),
        questions: texts("questions", "[data-question-text]"),
      },
      further: {
        videos: videosIn("furtherVideos"),
        links: linksIn(),
      },
      putToWork: {
        href: field("projectHref").value,
        buttonText: field("projectButton").value,
      },
      promotion: {
        headline: field("promoHeadline").value,
        subheadline: field("promoSubheadline").value,
        introductionHtml: readRich("promoIntroductionHtml"),
        learnBullets: texts("learnBullets", "[data-learn-text]"),
        includesBullets: texts("includesBullets", "[data-includes-text]"),
      },
    };
  }

  function texts(listName: string, selector: string): string[] {
    return Array.from(listEl(listName).querySelectorAll<HTMLInputElement>(selector)).map((input) => input.value);
  }

  function richTexts(listName: string): string[] {
    return Array.from(listEl(listName).querySelectorAll<HTMLElement>("[data-rich-editor]")).map(
      (node) => node.innerHTML,
    );
  }

  function videosIn(listName: string): CmsVideoRef[] {
    return Array.from(listEl(listName).querySelectorAll<HTMLElement>("[data-video-row]")).map((row) => ({
      contentId: row.querySelector<HTMLInputElement>("[data-video-id]")?.value ?? "",
      introHtml: row.querySelector<HTMLElement>("[data-rich-editor]")?.innerHTML ?? "",
    }));
  }

  function linksIn(): CmsResourceLink[] {
    return Array.from(listEl("links").querySelectorAll<HTMLElement>("[data-link-row]")).map((row) => ({
      label: row.querySelector<HTMLInputElement>("[data-link-label]")?.value ?? "",
      href: row.querySelector<HTMLInputElement>("[data-link-href]")?.value ?? "",
    }));
  }

  function rememberSnapshot(): void {
    savedSnapshot = JSON.stringify(readDocument());
  }

  function writeDocument(documentValue: CmsSkillBuilderDocument, nextStatus: BuilderStatus): void {
    hydrating = true;
    status = nextStatus;
    slugManual = Boolean(documentValue.slug.trim());
    field("title").value = documentValue.title;
    field("slug").value = documentValue.slug;
    field("catalogDescription").value = documentValue.catalogDescription;
    field("thumbnailAlt").value = documentValue.thumbnailAlt;
    field("experimentHeading").value = documentValue.experiment.heading;
    field("projectHref").value = documentValue.putToWork.href;
    field("projectButton").value = documentValue.putToWork.buttonText;
    const promotion = resolveSkillBuilderPromotion(documentValue.slug, documentValue.promotion);
    field("promoHeadline").value = promotion.headline;
    field("promoSubheadline").value = promotion.subheadline;
    writeRich("introductionHtml", documentValue.introductionHtml);
    writeRich("promoIntroductionHtml", promotion.introductionHtml);
    writeRich("practiceDescriptionHtml", documentValue.practice.descriptionHtml);
    writeRich("machineIntroHtml", documentValue.atYourMachine.introHtml);
    writeRich("sueTipHtml", documentValue.sueTipHtml);
    writeRich("experimentInstructionsHtml", documentValue.experiment.instructionsHtml);
    setThumbnail(documentValue.thumbnailUrl);
    clearList("bullets");
    clearList("learnBullets");
    clearList("includesBullets");
    clearList("videos");
    clearList("steps");
    clearList("questions");
    clearList("furtherVideos");
    clearList("links");
    for (const bullet of documentValue.practice.bullets) textRow("bullets", "data-bullet-text", "Point", bullet);
    for (const bullet of promotion.learnBullets) textRow("learnBullets", "data-learn-text", "Point", bullet);
    for (const bullet of promotion.includesBullets) {
      textRow("includesBullets", "data-includes-text", "Point", bullet);
    }
    for (const video of documentValue.videos) videoRow("videos", video);
    for (const step of documentValue.atYourMachine.steps) richRow("steps", "Step", step);
    for (const question of documentValue.experiment.questions) {
      textRow("questions", "data-question-text", "Question", question);
    }
    for (const video of documentValue.further.videos) videoRow("furtherVideos", video);
    for (const link of documentValue.further.links) linkRow(link);
    updateSlugPreview();
    updateStateLabel();
    hydrating = false;
    rememberSnapshot();
  }

  function showThumbnailPreview(url: string): void {
    const image = editor.querySelector<HTMLImageElement>("[data-thumbnail-preview]");
    if (!image) return;
    const path = url.trim();
    if (path) {
      image.src = path;
      image.hidden = false;
    } else {
      image.hidden = true;
      image.removeAttribute("src");
    }
  }

  function setThumbnail(url: string): void {
    field("thumbnailUrl").value = url;
    showThumbnailPreview(url);
  }

  function revealHome(pushHistory: boolean): void {
    editor.hidden = true;
    home.hidden = false;
    if (reactions) reactions.hidden = false;
    if (pushHistory) {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("edit");
      window.history.pushState({}, "", url);
    }
    void loadList();
  }

  function showEditorPane(): void {
    home.hidden = true;
    editor.hidden = false;
    if (reactions) reactions.hidden = true;
  }

  async function loadList(): Promise<void> {
    if (listStatus) listStatus.textContent = "Loading Skill Builders…";
    try {
      const response = await fetch("/api/watson/skill-builders");
      const body = (await response.json()) as { ok?: boolean; error?: string; builders?: BuilderSummary[] };
      if (!response.ok || !body.ok || !Array.isArray(body.builders)) {
        if (listStatus) listStatus.textContent = body.error || "The Skill Builder list could not be loaded.";
        return;
      }
      renderList(body.builders);
      if (listStatus) {
        listStatus.textContent = body.builders.length
          ? ""
          : "No Skill Builders yet. The original Skill Builders stay on the public catalog.";
      }
    } catch {
      if (listStatus) listStatus.textContent = "The Skill Builder list could not be loaded.";
    }
  }

  function renderList(builders: BuilderSummary[]): void {
    rows.replaceChildren();
    for (const builder of builders) {
      const tr = document.createElement("tr");
      const titleCell = document.createElement("th");
      titleCell.scope = "row";
      titleCell.textContent = builder.title.trim() || "Untitled";
      const statusCell = document.createElement("td");
      statusCell.textContent = builder.status === "published" ? "Published" : "Draft";
      const actions = document.createElement("td");
      const edit = actionButton("Edit", () => void openEditor(builder.id));
      const preview = actionButton("Preview", () => {
        if (!builder.slug) return;
        window.open(`/learn/skill-builders/${encodeURIComponent(builder.slug)}?preview=1`, "_blank", "noopener");
      });
      preview.disabled = !builder.slug;
      const duplicate = actionButton("Duplicate", () => void duplicateBuilder(builder.id));
      actions.append(edit, preview, duplicate);
      tr.append(titleCell, statusCell, actions);
      rows.append(tr);
    }
  }

  function actionButton(label: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "watson__button watson__button--secondary sb-admin-small";
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  async function openEditor(id: string | null, pushHistory = true): Promise<void> {
    clearFieldErrors();
    setEditorMessage("");
    showEditorPane();
    if (!id) {
      currentId = null;
      writeDocument(emptySkillBuilderDocument(), "draft");
      if (pushHistory) {
        const url = new URL(window.location.href);
        url.searchParams.delete("id");
        url.searchParams.set("edit", "new");
        window.history.pushState({}, "", url);
      }
      return;
    }
    setEditorMessage("Opening…");
    try {
      const response = await fetch(`/api/watson/skill-builders/${encodeURIComponent(id)}`);
      const body = (await response.json()) as { ok?: boolean; error?: string; builder?: BuilderDetail };
      if (!response.ok || !body.ok || !body.builder) {
        setEditorMessage(body.error || "That Skill Builder could not be opened.", true);
        return;
      }
      currentId = body.builder.id;
      writeDocument(body.builder.document, body.builder.status);
      setEditorMessage("");
      if (pushHistory) {
        const url = new URL(window.location.href);
        url.searchParams.delete("edit");
        url.searchParams.set("id", body.builder.id);
        window.history.pushState({}, "", url);
      }
    } catch {
      setEditorMessage("That Skill Builder could not be opened.", true);
    }
  }

  async function save(intent: SaveIntent, skipConfirm = false): Promise<boolean> {
    if (saving) return false;
    if (!skipConfirm && intent === "draft" && status === "published") {
      const ok = window.confirm("Saving as a draft will unpublish this Skill Builder until you publish it again.");
      if (!ok) return false;
    }
    if (!skipConfirm && intent === "unpublish") {
      const ok = window.confirm("Unpublish this Skill Builder? It will leave the catalog.");
      if (!ok) return false;
    }
    saving = true;
    clearFieldErrors();
    setEditorMessage(intent === "publish" ? "Publishing…" : "Saving…");
    try {
      const payload = { intent, document: readDocument() };
      const requestUrl = currentId
        ? `/api/watson/skill-builders/${encodeURIComponent(currentId)}`
        : "/api/watson/skill-builders";
      const response = await fetch(requestUrl, {
        method: currentId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        field?: string | null;
        builder?: BuilderDetail;
      };
      if (!response.ok || !body.ok || !body.builder) {
        setEditorMessage(body.error || "The Skill Builder could not be saved.", true);
        showFieldError(body.field, body.error || "");
        return false;
      }
      currentId = body.builder.id;
      writeDocument(body.builder.document, body.builder.status);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete("edit");
      nextUrl.searchParams.set("id", body.builder.id);
      window.history.replaceState({}, "", nextUrl);
      setEditorMessage(
        body.builder.status === "published" ? "Published. It is on the Skill Builders catalog." : "Draft saved.",
      );
      return true;
    } catch {
      setEditorMessage("The Skill Builder could not be saved.", true);
      return false;
    } finally {
      saving = false;
    }
  }

  async function preview(): Promise<void> {
    if (!currentId || isDirty()) {
      const intent: SaveIntent = status === "published" ? "publish" : "draft";
      const ok = window.confirm(
        intent === "publish"
          ? "Save published changes and open the preview?"
          : "Save your draft and open the preview?",
      );
      if (!ok) return;
      const saved = await save(intent, true);
      if (!saved) return;
    }
    const slug = slugInput.value.trim();
    if (!slug) {
      setEditorMessage("Add a URL slug before previewing.", true);
      return;
    }
    window.open(`/learn/skill-builders/${encodeURIComponent(slug)}?preview=1`, "_blank", "noopener");
  }

  async function duplicateBuilder(id: string): Promise<void> {
    if (editor.hidden === false && !confirmLeave()) return;
    try {
      const response = await fetch(`/api/watson/skill-builders/${encodeURIComponent(id)}/duplicate`, {
        method: "POST",
      });
      const body = (await response.json()) as { ok?: boolean; error?: string; builder?: { id: string } };
      if (!response.ok || !body.ok || !body.builder) {
        if (listStatus) listStatus.textContent = body.error || "The Skill Builder could not be duplicated.";
        return;
      }
      await openEditor(body.builder.id);
      setEditorMessage("Draft copy created.");
    } catch {
      if (listStatus) listStatus.textContent = "The Skill Builder could not be duplicated.";
    }
  }

  titleInput.addEventListener("input", () => {
    if (hydrating || slugManual) return;
    slugInput.value = slugFromTitle(titleInput.value);
    updateSlugPreview();
  });
  slugInput.addEventListener("input", () => {
    if (hydrating) return;
    slugManual = true;
    updateSlugPreview();
  });

  editor.querySelector("[data-action='back']")?.addEventListener("click", () => {
    if (!confirmLeave()) return;
    revealHome(true);
  });
  editor.querySelector("[data-action='save-draft']")?.addEventListener("click", () => void save("draft"));
  editor.querySelector("[data-action='publish']")?.addEventListener("click", () => void save("publish"));
  editor.querySelector("[data-action='unpublish']")?.addEventListener("click", () => void save("unpublish"));
  editor.querySelector("[data-action='preview']")?.addEventListener("click", () => void preview());
  editor.querySelector("[data-sb-new]")?.addEventListener("click", () => void openEditor(null));
  home.querySelector("[data-sb-new]")?.addEventListener("click", () => void openEditor(null));

  editor.querySelectorAll<HTMLButtonElement>("[data-add]").forEach((button) => {
    button.addEventListener("click", () => {
      const name = button.dataset.add;
      if (name === "bullets") textRow("bullets", "data-bullet-text", "Point");
      if (name === "learnBullets") textRow("learnBullets", "data-learn-text", "Point");
      if (name === "includesBullets") textRow("includesBullets", "data-includes-text", "Point");
      if (name === "questions") textRow("questions", "data-question-text", "Question");
      if (name === "steps") richRow("steps", "Step");
      if (name === "videos") videoRow("videos");
      if (name === "furtherVideos") videoRow("furtherVideos");
      if (name === "links") linkRow();
    });
  });

  const fileInput = editor.querySelector<HTMLInputElement>("[data-thumbnail-file]");
  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void uploadThumbnail(file);
    fileInput.value = "";
  });
  field("thumbnailUrl").addEventListener("input", () => {
    if (hydrating) return;
    showThumbnailPreview(field("thumbnailUrl").value);
  });
  editor.querySelector("[data-thumbnail-remove]")?.addEventListener("click", () => setThumbnail(""));

  async function uploadThumbnail(file: File): Promise<void> {
    setEditorMessage("Uploading image…");
    try {
      const dataBase64 = await readBase64(file);
      const response = await fetch("/api/watson/skill-builders/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, mimeType: file.type, dataBase64 }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string; url?: string };
      if (!response.ok || !body.ok || !body.url) {
        setEditorMessage(body.error || "The image could not be saved.", true);
        return;
      }
      setThumbnail(body.url);
      setEditorMessage("Image added. Save the draft to keep it.");
    } catch {
      setEditorMessage("The image could not be saved.", true);
    }
  }

  wireRich(editor);
  window.addEventListener("beforeunload", (event) => {
    if (editor.hidden || !isDirty()) return;
    event.preventDefault();
    event.returnValue = "";
  });
  window.addEventListener("popstate", () => {
    if (!editor.hidden && isDirty() && !confirmLeave()) {
      const url = new URL(window.location.href);
      if (currentId) url.searchParams.set("id", currentId);
      else url.searchParams.set("edit", "new");
      window.history.pushState({}, "", url);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (id) void openEditor(id, false);
    else if (params.get("edit") === "new") void openEditor(null, false);
    else revealHome(false);
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("id")) void openEditor(params.get("id"), false);
  else if (params.get("edit") === "new") void openEditor(null, false);
  else void loadList();
}

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
