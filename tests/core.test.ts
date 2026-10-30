import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/lib/csv";
import { designSchema, normalizeSections, SECTION_KEYS } from "../src/lib/settings-schema";
import { readingTime, safeHref, slugify, stripHtml } from "../src/lib/utils";

test("slugify produces URL-safe slugs", () => {
  assert.equal(slugify("The Drafts I Didn’t Keep!"), "the-drafts-i-didnt-keep");
  assert.equal(slugify("  Café  au   lait "), "cafe-au-lait");
  assert.equal(slugify("---"), "");
});

test("safeHref blocks dangerous schemes", () => {
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("//evil.example"), "#");
  assert.equal(safeHref("/books"), "/books");
  assert.equal(safeHref("https://example.com"), "https://example.com");
  assert.equal(safeHref("mailto:a@b.co"), "mailto:a@b.co");
});

test("CSV escapes quotes, commas and spreadsheet formulas", () => {
  const csv = toCsv(["a", "b"], [["=SUM(A1)", 'He said "hi", twice']]);
  assert.equal(csv, 'a,b\r\n\'=SUM(A1),"He said ""hi"", twice"');
});

test("reading time and HTML stripping", () => {
  assert.equal(stripHtml("<p>Hello&nbsp;<strong>world</strong></p>"), "Hello world");
  assert.equal(readingTime(`<p>${"word ".repeat(660)}</p>`), 3);
  assert.equal(readingTime(""), 1);
});

test("homepage sections are normalised: every key once, stored order kept", () => {
  const result = normalizeSections([
    { key: "newsletter", visible: false, eyebrow: "", title: "", subtitle: "" },
    { key: "newsletter", visible: true, eyebrow: "", title: "dup", subtitle: "" },
  ]);
  assert.equal(result.length, SECTION_KEYS.length);
  assert.equal(result[0].key, "newsletter");
  assert.equal(result[0].visible, false);
  assert.equal(new Set(result.map((s) => s.key)).size, SECTION_KEYS.length);
});

test("design schema rejects invalid colours and fills defaults", () => {
  assert.equal(designSchema.safeParse({ colors: { background: "red" } }).success, false);
  const parsed = designSchema.parse({});
  assert.equal(parsed.colors.background, "#F8F5EF");
  assert.equal(parsed.typography, "playfair-dm");
});
