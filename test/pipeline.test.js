import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE, runChecks, gate, applyFix, xThread, linkedIn, discord, seo, slugify, STEPS } from "../src/pipeline.js";

const URL = "https://www.grass.io/learn/grass-points-explained";

test("a number that is not in the source sheet blocks publishing, with the source value as the fix", () => {
  const c = runChecks(SAMPLE);
  assert.equal(c.facts.length, 1);
  assert.match(c.facts[0].msg, /2,000,000/);
  assert.equal(c.facts[0].fix.to, 1000000);
  assert.equal(gate(c, {}, true).canPublish, false);
});

test("a dead link blocks publishing until it is fixed", () => {
  const c = runChecks(SAMPLE);
  assert.equal(c.links.length, 1);
  assert.match(c.links[0].msg, /404/);
});

test("fixing every blocking issue still needs a person to approve", () => {
  let md = SAMPLE;
  for (const i of [...runChecks(md).facts, ...runChecks(md).links]) md = applyFix(md, i);
  const c = runChecks(md);
  assert.equal(c.facts.length + c.links.length, 0);
  assert.equal(gate(c, {}, false).canPublish, false);
  assert.equal(gate(c, {}, true).canPublish, true);
});

test("an override with a reason unblocks a single issue", () => {
  const c = runChecks(SAMPLE);
  const ov = { [`fact:${c.facts[0].text}`]: "Confirmed with ops on Slack", [`link:${c.links[0].text}`]: "Page goes live with this post" };
  assert.equal(gate(c, ov, true).canPublish, true);
});

test("voice rules catch banned words and long sentences, and the fix removes the word", () => {
  const v = runChecks(SAMPLE).voice;
  assert.ok(v.some((i) => /revolutionary/.test(i.msg)));
  assert.ok(v.some((i) => /words, limit/.test(i.msg)));
  const fixed = applyFix(SAMPLE, v.find((i) => i.fix?.word));
  assert.ok(!/revolutionary/i.test(fixed));
  assert.match(fixed, /This model means/);
});

test("every X post fits in 280 characters and the last one carries the link", () => {
  const posts = xThread(SAMPLE, URL);
  assert.equal(posts.length, 5);
  for (const p of posts) assert.ok(p.length <= 280, `${p.length}: ${p}`);
  assert.ok(posts.at(-1).includes(URL));
  assert.match(posts[0], /^1\/5 /);
});

test("SEO metadata is derived, not typed", () => {
  const s = seo(SAMPLE);
  assert.equal(s.slug, "grass-points-explained-in-two-minutes");
  assert.ok(s.desc.length <= 156);
  assert.equal(slugify("  Hello, World!  "), "hello-world");
});

test("LinkedIn and Discord drafts link to the post", () => {
  assert.ok(linkedIn(SAMPLE, URL).endsWith(URL));
  assert.ok(discord(SAMPLE, URL).includes(`<${URL}>`));
});

test("the time ledger adds up to 10 hours by hand and 2 automated", () => {
  assert.equal(STEPS.reduce((a, s) => a + s.manual, 0), 600);
  assert.equal(STEPS.reduce((a, s) => a + s.auto, 0), 120);
});
