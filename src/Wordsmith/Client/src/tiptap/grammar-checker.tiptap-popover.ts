import type { Editor } from "@umbraco-cms/backoffice/tiptap";
import { addIgnoredWord, getIgnoredWords } from "../services/ignored-words.client.js";
import { isIgnorableIssue } from "../services/scan-result.utils.js";
import { applyIssueSuggestion, dismissIssues, getIssueById } from "./grammar-checker.shared.js";

const issueSelector = "[data-grammar-issue-id]";
const hideDelayMs = 250;
const maxSuggestions = 5;

// Whether the current user is an admin (so may add to the ignore list) is the same for every
// editor, so ask once. A failed request is not cached and just hides the "Ignore word" button.
let canManageIgnoredWords: Promise<boolean> | undefined;
function getCanManageIgnoredWords(): Promise<boolean> {
  canManageIgnoredWords ??= getIgnoredWords()
    .then((ignored) => ignored.canManage)
    .catch(() => {
      canManageIgnoredWords = undefined;
      return false;
    });
  return canManageIgnoredWords;
}

/**
 * A small card that appears when the author hovers an underlined word: what is wrong, the
 * suggested fixes as buttons, and (for admins) "Ignore word". It lives on `document.body` and is
 * positioned from the word's on-screen rectangle, so it is not clipped by the editor or the
 * backoffice's shadow DOM.
 */
export class GrammarIssuePopover {
  readonly #editor: Editor;
  readonly #element: HTMLElement;
  #currentId?: string;
  #hideTimer?: ReturnType<typeof setTimeout>;

  constructor(editor: Editor) {
    this.#editor = editor;

    this.#element = document.createElement("div");
    this.#element.setAttribute("role", "dialog");
    this.#element.setAttribute("aria-label", "Spelling and grammar suggestion");
    Object.assign(this.#element.style, {
      position: "fixed",
      zIndex: "100000",
      display: "none",
      maxWidth: "360px",
      minWidth: "220px",
      boxSizing: "border-box",
      padding: "10px 12px",
      background: "var(--uui-color-surface, #fff)",
      color: "var(--uui-color-text, #1b264f)",
      border: "1px solid var(--uui-color-border, #d8d7d9)",
      borderRadius: "8px",
      boxShadow: "0 4px 16px rgba(0, 0, 0, 0.18)",
      font: "13px/1.4 var(--uui-font-family, Lato, Helvetica, Arial, sans-serif)",
    });
    this.#element.addEventListener("mouseenter", () => this.#cancelHide());
    this.#element.addEventListener("mouseleave", () => this.#scheduleHide());
    document.body.appendChild(this.#element);

    const dom = editor.view.dom;
    dom.addEventListener("mouseover", this.#onMouseOver);
    dom.addEventListener("mouseout", this.#onMouseOut);
    editor.on("update", this.#hide);
    editor.on("destroy", this.destroy);
    window.addEventListener("scroll", this.#hide, true);
  }

  destroy = () => {
    this.#cancelHide();
    this.#editor.view.dom.removeEventListener("mouseover", this.#onMouseOver);
    this.#editor.view.dom.removeEventListener("mouseout", this.#onMouseOut);
    this.#editor.off("update", this.#hide);
    this.#editor.off("destroy", this.destroy);
    window.removeEventListener("scroll", this.#hide, true);
    this.#element.remove();
  };

  #issueElementFrom(target: EventTarget | null): HTMLElement | undefined {
    return target instanceof Element ? (target.closest(issueSelector) as HTMLElement | null) ?? undefined : undefined;
  }

  #onMouseOver = (event: Event) => {
    const issueElement = this.#issueElementFrom(event.target);
    if (!issueElement) {
      return;
    }

    this.#cancelHide();
    void this.#show(issueElement);
  };

  #onMouseOut = (event: Event) => {
    if (this.#issueElementFrom(event.target)) {
      this.#scheduleHide();
    }
  };

  #cancelHide() {
    clearTimeout(this.#hideTimer);
  }

  #scheduleHide() {
    this.#cancelHide();
    this.#hideTimer = setTimeout(this.#hide, hideDelayMs);
  }

  #hide = () => {
    this.#cancelHide();
    this.#currentId = undefined;
    this.#element.style.display = "none";
  };

  async #show(issueElement: HTMLElement) {
    const id = issueElement.getAttribute("data-grammar-issue-id");
    const issue = id ? getIssueById(this.#editor, id) : undefined;
    if (!id || !issue) {
      return;
    }

    if (id === this.#currentId && this.#element.style.display !== "none") {
      return;
    }

    this.#currentId = id;
    const canIgnore = this.#editor.isEditable && isIgnorableIssue(issue) && (await getCanManageIgnoredWords());
    if (this.#currentId !== id) {
      return; // The pointer moved on while we were checking permissions.
    }

    this.#render(id, canIgnore);
    this.#position(issueElement);
  }

  #render(id: string, canIgnore: boolean) {
    const issue = getIssueById(this.#editor, id);
    if (!issue) {
      this.#hide();
      return;
    }

    const content = document.createDocumentFragment();

    const header = document.createElement("div");
    Object.assign(header.style, { display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" });
    header.append(
      this.#label(issue.issueType, issue.issueType === "spelling" ? "#8a2626" : "#224d8f", issue.issueType === "spelling" ? "#fbe0e0" : "#e6f0ff"),
      this.#label(issue.source, "#53606c", "#eff2f5"),
    );
    content.appendChild(header);

    const message = document.createElement("div");
    message.textContent = issue.message;
    content.appendChild(message);

    const actions = document.createElement("div");
    Object.assign(actions.style, { display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" });

    for (const suggestion of issue.suggestions.slice(0, maxSuggestions)) {
      actions.appendChild(
        this.#button(suggestion, true, () => {
          applyIssueSuggestion(this.#editor, id, suggestion);
          this.#hide();
        }),
      );
    }

    if (canIgnore) {
      actions.appendChild(
        this.#button("Ignore word", false, async () => {
          this.#hide();
          try {
            await addIgnoredWord(issue.originalText);
          } catch {
            return; // Leave the underline in place if the word could not be saved.
          }

          const word = issue.originalText.trim().toLowerCase();
          dismissIssues(
            this.#editor,
            (candidate) => isIgnorableIssue(candidate) && candidate.originalText.trim().toLowerCase() === word,
          );
        }),
      );
    }

    if (actions.childElementCount > 0) {
      content.appendChild(actions);
    }

    this.#element.replaceChildren(content);
    this.#element.style.display = "block";
  }

  #label(text: string, color: string, background: string): HTMLElement {
    const label = document.createElement("span");
    label.textContent = text;
    Object.assign(label.style, {
      color,
      background,
      borderRadius: "999px",
      padding: "1px 8px",
      fontSize: "11px",
      fontWeight: "600",
      textTransform: "capitalize",
    });
    return label;
  }

  #button(text: string, primary: boolean, onClick: () => void): HTMLElement {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    Object.assign(button.style, {
      cursor: "pointer",
      padding: "3px 10px",
      borderRadius: "4px",
      font: "inherit",
      border: primary ? "1px solid #1b6a44" : "1px solid var(--uui-color-border-standalone, #c2c2c2)",
      background: primary ? "#e9f8ef" : "var(--uui-color-surface, #fff)",
      color: primary ? "#1b6a44" : "inherit",
      fontWeight: primary ? "700" : "400",
    });
    // Keep the editor's selection and focus while the button is pressed.
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", onClick);
    return button;
  }

  #position(issueElement: HTMLElement) {
    const rect = issueElement.getBoundingClientRect();
    const popover = this.#element.getBoundingClientRect();
    const margin = 6;

    const fitsBelow = rect.bottom + margin + popover.height <= window.innerHeight;
    const top = fitsBelow ? rect.bottom + margin : Math.max(margin, rect.top - margin - popover.height);
    const left = Math.min(Math.max(margin, rect.left), Math.max(margin, window.innerWidth - popover.width - margin));

    this.#element.style.top = `${top}px`;
    this.#element.style.left = `${left}px`;
  }
}
