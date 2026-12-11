import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanCommentAuthor, cleanCommentText, MAX_COMMENT, ValidationError } from "../src/shared/validation.js";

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
