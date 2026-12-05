import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryOf, displayName, parsePathname, sanitizeName } from "../lib/files.ts";
import { isPublicAddress } from "../lib/net.ts";
import { frameBlockReason } from "../lib/frame.ts";
import { normalizeAddress } from "../lib/viewer.ts";

test("hides only the final extension", () => {
  for (const [input, out] of [["photo.png", "photo"], ["document.pdf", "document"], ["archive.zip", "archive"],
    ["my.project.backup.zip", "my.project.backup"], ["README", "README"], [".env", ".env"], ["odd.", "odd."]])
    assert.equal(displayName(input), out);
});

test("categories and names", () => {
  assert.equal(categoryOf("A.PNG"), "image");
  assert.equal(categoryOf("zip"), "other");
  assert.equal(sanitizeName("a/b?c#.txt"), "a_b_c_.txt");
  assert.equal(sanitizeName(".."), "file");
  assert.ok(sanitizeName("x".repeat(300) + ".pdf").endsWith(".pdf"));
});

test("pathname validation", () => {
  const id = "a".repeat(32);
  assert.deepEqual(parsePathname(`files/${id}/my file.v2.zip`), { id, name: "my file.v2.zip" });
  for (const bad of [`files/${id}/../x`, `files/${id}/..`, `other/${id}/x`, "files/short/x"]) assert.equal(parsePathname(bad), null);
});

test("blocks private addresses", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "2002:7f00:1::"])
    assert.equal(isPublicAddress(ip), false, ip);
  assert.equal(isPublicAddress("93.184.216.34"), true);
  assert.equal(isPublicAddress("2606:4700::1111"), true);
});

test("frame headers", () => {
  const us = "https://app.example.com", them = "https://other.test/page";
  assert.ok(frameBlockReason("DENY", null, them, us));
  assert.ok(frameBlockReason("SAMEORIGIN", null, them, us));
  assert.ok(frameBlockReason(null, "default-src 'self'; frame-ancestors 'none'", them, us));
  assert.equal(frameBlockReason("DENY", "frame-ancestors *", them, us), null);
  assert.equal(frameBlockReason(null, "frame-ancestors https://*.example.com", them, us), null);
  assert.equal(frameBlockReason(null, null, them, us), null);
});

test("viewer addresses", () => {
  const o = "https://app.test", id = "b".repeat(32), host = "x.public.blob.vercel-storage.com";
  assert.equal(normalizeAddress("example.com/a.html", o, []), "https://example.com/a.html");
  assert.equal(normalizeAddress("localhost:3001", o, []), "http://localhost:3001/");
  assert.equal(normalizeAddress(`/f/${id}`, o, []), `${o}/f/${id}`);
  assert.equal(normalizeAddress(`https://${host}/files/${id}/a%20b.pdf`, o, [host]), `${o}/f/${id}`);
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "", "two words", `${o}/settings`]) assert.equal(normalizeAddress(bad, o, []), null, bad);
});
