import type { Comment } from "../shared/types.js";
import { api } from "./api.js";
import { el } from "./dom.js";

export const AUTHOR_STORAGE_KEY = "comments:author";
export const COMMENTS_UNAVAILABLE_ERROR = "le service d'enregistrement des commentaires est indisponible";
const MAX_COMMENT = 2000;
const MAX_AUTHOR = 100;

export interface CommentDraftState {
  author: string;
  text: string;
  comments: Comment[];
  error: string | null;
}

export interface SubmitCommentDeps {
  create: (input: { author: string; text: string }) => Promise<Comment>;
  saveAuthor?: (author: string) => void;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

/** Formate un horodatage ISO en jj/MM/aaaa HH:mm:ss dans le fuseau local du navigateur. */
export function formatCommentDate(iso: string): string {
  const date = new Date(iso);
  const dd = pad2(date.getDate());
  const mm = pad2(date.getMonth() + 1);
  const yyyy = date.getFullYear();
  const hh = pad2(date.getHours());
  const min = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

function validateDraft(authorRaw: string, textRaw: string): { author: string; text: string } | { error: string } {
  const author = authorRaw.trim();
  if (author.length === 0) return { error: "Nom : obligatoire." };
  if (author.length > MAX_AUTHOR) return { error: `Nom : ${MAX_AUTHOR} caractères maximum.` };

  const text = textRaw.replace(/\r\n?/g, "\n");
  if (text.trim().length === 0) return { error: "Les commentaires vides ne sont pas autorisés" };
  if (text.length > MAX_COMMENT) return { error: `Commentaire : ${MAX_COMMENT} caractères maximum.` };
  return { author, text };
}

export async function submitCommentDraft(
  state: CommentDraftState,
  deps: SubmitCommentDeps,
): Promise<CommentDraftState> {
  const checked = validateDraft(state.author, state.text);
  if ("error" in checked) {
    return { ...state, error: checked.error };
  }
  const { author, text } = checked;

  deps.saveAuthor?.(author);

  try {
    const created = await deps.create({ author, text });
    return {
      author,
      text: "",
      comments: [...state.comments, created],
      error: null,
    };
  } catch {
    return {
      ...state,
      error: COMMENTS_UNAVAILABLE_ERROR,
    };
  }
}

function readStoredAuthor(): string {
  try {
    return window.localStorage.getItem(AUTHOR_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeStoredAuthor(author: string): void {
  try {
    window.localStorage.setItem(AUTHOR_STORAGE_KEY, author);
  } catch {
    // Ignore storage errors (private mode, quota, etc.)
  }
}

export function createCommentsPanel(pageId: string, readOnly: boolean): HTMLElement {
  let state: CommentDraftState = {
    author: readStoredAuthor(),
    text: "",
    comments: [],
    error: null,
  };

  const title = el("h2", { class: "comments-title" }, "Commentaires");
  const list = el("ul", { class: "comments-list" });
  const empty = el("p", { class: "comments-empty" }, "Aucun commentaire pour l'instant.");

  const authorInput = el("input", {
    type: "text",
    class: "comments-input",
    placeholder: "Votre nom",
    "aria-label": "Votre nom",
    value: state.author,
  });
  authorInput.disabled = readOnly;

  const textInput = el("textarea", {
    class: "comments-textarea",
    placeholder: "Ajouter un commentaire…",
    "aria-label": "Votre commentaire",
    rows: "3",
  });
  textInput.disabled = readOnly;

  const errorEl = el("p", { class: "comments-error", role: "alert" });
  const submitBtn = el("button", { type: "submit", class: "text-btn primary comments-submit" }, "Publier");
  submitBtn.disabled = readOnly;

  const form = el(
    "form",
    { class: "comments-form" },
    el("label", { class: "comments-label" }, "Votre nom", authorInput),
    textInput,
    errorEl,
    submitBtn,
  );

  function renderComments(): void {
    list.replaceChildren(
      ...state.comments.map((comment) =>
        el(
          "li",
          { class: "comment-item" },
          el(
            "div",
            { class: "comment-meta" },
            el("strong", { class: "comment-author" }, comment.author),
            el("time", { class: "comment-date", dateTime: comment.createdAt }, formatCommentDate(comment.createdAt)),
          ),
          el("p", { class: "comment-text" }, comment.text),
        ),
      ),
    );
    empty.hidden = state.comments.length > 0;
    errorEl.textContent = state.error ?? "";
    errorEl.hidden = !state.error;
  }

  authorInput.addEventListener("input", () => {
    state.author = authorInput.value;
    writeStoredAuthor(state.author.trim());
  });

  textInput.addEventListener("input", () => {
    state.text = textInput.value;
    if (state.error) {
      state.error = null;
      renderComments();
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (readOnly) return;
    submitBtn.disabled = true;
    state = await submitCommentDraft(
      { ...state, author: authorInput.value, text: textInput.value },
      {
        create: (input) => api.createComment(pageId, input),
        saveAuthor: writeStoredAuthor,
      },
    );
    authorInput.value = state.author;
    textInput.value = state.text;
    submitBtn.disabled = false;
    renderComments();
  });

  renderComments();

  void api
    .listComments(pageId)
    .then((comments) => {
      state = { ...state, comments };
      renderComments();
    })
    .catch(() => {
      state = { ...state, error: COMMENTS_UNAVAILABLE_ERROR };
      renderComments();
    });

  return el("aside", { class: "comments-panel", "aria-label": "Commentaires" }, title, empty, list, form);
}
