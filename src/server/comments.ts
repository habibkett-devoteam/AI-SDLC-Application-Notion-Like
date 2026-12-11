import { randomUUID } from "node:crypto";
import type { Comment } from "../shared/types.js";
import { cleanCommentAuthor, cleanCommentText, ValidationError } from "../shared/validation.js";
import { sql } from "./db.js";
import { HttpError } from "./errors.js";
import { getPage } from "./pages.js";

interface CommentRow {
  id: string;
  page_id: string;
  author: string;
  text: string;
  created_at: Date | string;
}

const iso = (value: Date | string): string => new Date(value).toISOString();

const toComment = (row: CommentRow): Comment => ({
  id: row.id,
  pageId: row.page_id,
  author: row.author,
  text: row.text,
  createdAt: iso(row.created_at),
});

function validated<T>(run: () => T): T {
  try {
    return run();
  } catch (err) {
    if (err instanceof ValidationError) throw new HttpError(400, err.message);
    throw err;
  }
}

export async function listComments(pageId: string): Promise<Comment[]> {
  await getPage(pageId);
  const rows = await sql<CommentRow>(
    "select id, page_id, author, text, created_at from comments where page_id = $1 order by created_at asc, id asc",
    [pageId],
  );
  return rows.map(toComment);
}

export async function createComment(
  pageId: string,
  input: { author?: unknown; text?: unknown },
): Promise<Comment> {
  const page = await getPage(pageId);
  if (page.trashedAt !== null) {
    throw new HttpError(409, "Impossible de commenter une page dans la corbeille.");
  }
  const author = validated(() => cleanCommentAuthor(input.author));
  const text = validated(() => cleanCommentText(input.text));
  const [row] = await sql<CommentRow>(
    `insert into comments (id, page_id, author, text)
     values ($1, $2, $3, $4)
     returning id, page_id, author, text, created_at`,
    [randomUUID(), pageId, author, text],
  );
  return toComment(row as CommentRow);
}
