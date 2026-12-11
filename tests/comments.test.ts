import assert from "node:assert/strict";
import { test } from "node:test";
import { COMMENTS_UNAVAILABLE_ERROR, submitCommentDraft } from "../src/client/comments.js";
import type { Comment, Page } from "../src/shared/types.js";
import { cleanCommentAuthor, cleanCommentText, MAX_COMMENT, ValidationError } from "../src/shared/validation.js";

process.env.PGLITE_DIR = "memory://";
const { handle } = await import("../src/server/handler.js");

async function call<T>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const response = await handle(
    new Request(`http://test.local${path}`, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const text = await response.text();
  return { status: response.status, data: (text ? JSON.parse(text) : undefined) as T };
}

test("AC2 : refuse un commentaire vide ou composé uniquement d'espaces, tabulations ou sauts de ligne", () => {
  for (const invalid of ["", "   ", "\t\t", "\n\r\n", " \t\n\r "]) {
    assert.throws(
      () => cleanCommentText(invalid),
      (err: unknown) => err instanceof ValidationError && err.message === "Les commentaires vides ne sont pas autorisés",
    );
  }
});

test("AC4 : refuse un commentaire de 2 001 unités UTF-16 (après normalisation LF) avec le message exact", () => {
  const tooLong = "a".repeat(MAX_COMMENT + 1);
  assert.throws(
    () => cleanCommentText(tooLong),
    (err: unknown) => err instanceof ValidationError && err.message === "Commentaire : 2000 caractères maximum.",
  );

  // Après normalisation \r\n -> \n, 1 999 'a' + '\r\n' + 'b' = 2 001 unités UTF-16
  const tooLongWithCrlf = `${"a".repeat(MAX_COMMENT - 1)}\r\nb`;
  assert.throws(
    () => cleanCommentText(tooLongWithCrlf),
    (err: unknown) => err instanceof ValidationError && err.message === "Commentaire : 2000 caractères maximum.",
  );
});

test("validation du nom d'auteur : obligatoire et nettoyé", () => {
  assert.equal(cleanCommentAuthor("  Hugo  "), "Hugo");
  assert.throws(() => cleanCommentAuthor("   "), ValidationError);
});

test("AC1 : publie un commentaire avec auteur et horodatage sans modifier le contenu de la page", async () => {
  const createdPage = await call<Page>("POST", "/api/pages", {
    title: "Planning Q4",
    blocks: [{ type: "paragraph", text: "Contenu initial" }],
  });
  assert.equal(createdPage.status, 201);
  const pageBefore = createdPage.data;

  const posted = await call<Comment>("POST", `/api/pages/${pageBefore.id}/comments`, {
    author: "Hugo",
    text: "Merci de vérifier le planning",
  });
  assert.equal(posted.status, 201);
  assert.equal(posted.data.pageId, pageBefore.id);
  assert.equal(posted.data.author, "Hugo");
  assert.equal(posted.data.text, "Merci de vérifier le planning");
  assert.ok(!Number.isNaN(Date.parse(posted.data.createdAt)), "horodatage ISO valide");

  const listed = await call<Comment[]>("GET", `/api/pages/${pageBefore.id}/comments`);
  assert.equal(listed.status, 200);
  assert.equal(listed.data.length, 1);
  assert.deepEqual(listed.data[0], posted.data);

  const pageAfter = await call<Page>("GET", `/api/pages/${pageBefore.id}`);
  assert.deepEqual(pageAfter.data, pageBefore, "la page ne doit pas être modifiée");
});

test("AC3 : publie sans troncature un commentaire de exactement 2 000 unités UTF-16 (après normalisation LF)", async () => {
  const createdPage = await call<Page>("POST", "/api/pages", { title: "Page limite" });
  const pageId = createdPage.data.id;

  // 1 998 'x' + '\r\n' + 'y' -> 2 000 unités UTF-16 après normalisation LF
  const rawText = `${"x".repeat(MAX_COMMENT - 2)}\r\ny`;
  const expectedText = `${"x".repeat(MAX_COMMENT - 2)}\ny`;
  assert.equal(expectedText.length, MAX_COMMENT);

  const posted = await call<Comment>("POST", `/api/pages/${pageId}/comments`, {
    author: "Hugo",
    text: rawText,
  });
  assert.equal(posted.status, 201);
  assert.equal(posted.data.text.length, MAX_COMMENT);
  assert.equal(posted.data.text, expectedText);

  const listed = await call<Comment[]>("GET", `/api/pages/${pageId}/comments`);
  assert.equal(listed.status, 200);
  assert.equal(listed.data[0]?.text, expectedText);
});

test("AC5 : échec du service d'enregistrement affiche le message exact, conserve le texte saisi et n'ajoute aucun commentaire", async () => {
  const draftText = "Commentaire important à ne pas perdre";
  const initial = {
    author: "Hugo",
    text: draftText,
    comments: [] as Comment[],
    error: null as string | null,
  };

  const next = await submitCommentDraft(initial, {
    create: async () => {
      throw new Error("500 Internal Server Error");
    },
  });

  assert.equal(next.error, COMMENTS_UNAVAILABLE_ERROR);
  assert.equal(next.error, "le service d'enregistrement des commentaires est indisponible");
  assert.equal(next.text, draftText);
  assert.equal(next.comments.length, 0);
});
