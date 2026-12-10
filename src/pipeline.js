// Blog-to-everywhere pipeline: plain functions, no network, no keys.
// In production the draft step calls an LLM with a structured output; every check below runs on whatever it returns.

// Source sheet: the only facts a draft may state. Paraphrased from grass.io public pages.
export const FACTS = [
  { id: "F1", text: "Uptime Points are earned by keeping your device connected to the network.", src: "grass.io/learn" },
  { id: "F2", text: "Network Points are earned when the network routes web data requests through your connection.", src: "grass.io/learn" },
  { id: "F3", text: "Each day a fixed pool of 1,000,000 Network Points is shared by how much bandwidth was actively used.", src: "grass.io/learn" },
  { id: "F4", text: "Grass runs on Windows, Mac, Linux and Android.", src: "grass.io/learn" },
  { id: "F5", text: "Grass is certified by AppEsteem and whitelisted by Avast, Microsoft Defender and McAfee.", src: "grass.io/learn" },
  { id: "F6", text: "In October 2024 the Grass Foundation airdropped 100 million tokens to more than 2 million users.", src: "grass.io/learn" },
];

// Links the checker knows about. The real step sends a HEAD request; this table stands in for it.
export const LINK_STATUS = {
  "https://www.grass.io/learn": 200,
  "https://app.getgrass.io/register": 200,
  "https://www.grass.io/download": 200,
  "https://www.getgrass.io/blog/points-explained": 404,
};

export const DEFAULT_VOICE = {
  banned: ["revolutionary", "game-changer", "unlock", "seamless", "skyrocket", "to the moon"],
  maxWords: 26,
};

export const SAMPLE = `# Grass Points, explained in two minutes

You run Grass, and your unused bandwidth gets counted. Here is how that count works.

## Two kinds of points
Uptime Points come from keeping your device connected. Network Points come when the network actually routes web data requests through your connection.

## The daily pool
Every day a fixed pool of 2,000,000 Network Points is shared out by how much of your bandwidth was used. This revolutionary model means a steady connection matters more than a fast one, because the network picks connections that stay up and respond well, and those are the ones it keeps coming back to across the day.

## Where it runs
Grass runs on Windows, Mac, Linux and Android. It is certified by AppEsteem. More on points: [the full guide](https://www.getgrass.io/blog/points-explained).

## Start now
[Download Grass](https://www.grass.io/download) and keep it running.`;

const nums = (s) => (s.match(/\d[\d,.]*\s*(?:million|billion)?/gi) || []).map(normNum).filter((n) => n !== null);
function normNum(raw) {
  const m = raw.trim().toLowerCase();
  let n = parseFloat(m.replace(/,/g, ""));
  if (Number.isNaN(n)) return null;
  if (m.includes("million")) n *= 1e6;
  if (m.includes("billion")) n *= 1e9;
  return n;
}

export function sentences(md) {
  return md
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .flatMap((l) => l.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

const words = (s) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) || []);
// The source fact sharing the most words with a sentence, if it has a number and shares at least three words.
export function closestFact(s) {
  const w = words(s);
  let best = null, score = 2;
  for (const f of FACTS) {
    if (!nums(f.text).length) continue;
    const k = [...words(f.text)].filter((x) => w.has(x)).length;
    if (k > score) { best = f; score = k; }
  }
  return best;
}

// Every number in the draft must appear in the source sheet.
export function checkFacts(md) {
  const issues = [];
  for (const s of sentences(md)) {
    for (const n of nums(s)) {
      // A number passes only if a fact holds that number and is about the same thing (shares two or more words).
      const w = words(s);
      const backed = FACTS.some((f) => nums(f.text).includes(n) && [...words(f.text)].filter((x) => w.has(x)).length >= 2);
      if (!backed) {
        const near = closestFact(s);
        issues.push({ kind: "fact", text: s, msg: `${n.toLocaleString("en-US")} is not in the source sheet`, fix: near ? { from: n, to: nums(near.text)[0], fact: near.id } : null });
      }
    }
  }
  return issues;
}

export function links(md) {
  return [...md.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => ({ label: m[1], url: m[2] }));
}

export function checkLinks(md) {
  return links(md)
    .map((l) => ({ ...l, status: LINK_STATUS[l.url] ?? "unknown" }))
    .filter((l) => l.status !== 200)
    .map((l) => ({ kind: "link", text: l.url, msg: l.status === "unknown" ? "not checked yet, needs a person" : `returns ${l.status}`, fix: l.status === 404 ? { url: l.url, to: "https://www.grass.io/learn" } : null }));
}

export function checkVoice(md, voice = DEFAULT_VOICE) {
  const out = [];
  for (const s of sentences(md)) {
    for (const b of voice.banned) if (s.toLowerCase().includes(b)) out.push({ kind: "voice", text: s, msg: `uses “${b}”`, fix: { word: b } });
    const w = s.split(/\s+/).length;
    if (w > voice.maxWords) out.push({ kind: "voice", text: s, msg: `${w} words, limit is ${voice.maxWords}`, fix: null });
    if (s.includes("!")) out.push({ kind: "voice", text: s, msg: "exclamation mark", fix: null });
  }
  return out;
}

export function slugify(t) {
  return t.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60).replace(/-$/, "");
}

export function seo(md) {
  const title = (md.match(/^# (.+)$/m) || [, ""])[1].trim();
  const first = md.split("\n").find((l) => l.trim() && !l.startsWith("#")) || "";
  let desc = first.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
  if (desc.length > 155) desc = desc.slice(0, 152).replace(/\s+\S*$/, "") + "…";
  const issues = [];
  if (!title) issues.push({ kind: "seo", text: "title", msg: "no # title line", fix: null });
  else if (title.length > 60) issues.push({ kind: "seo", text: title, msg: `title is ${title.length} characters, keep it under 60`, fix: null });
  if (desc.length < 50) issues.push({ kind: "seo", text: desc || "description", msg: "first paragraph is too short for a description", fix: null });
  return { title, slug: slugify(title), desc, issues };
}

export function sections(md) {
  const out = [];
  let cur = null;
  for (const line of md.split("\n")) {
    if (line.startsWith("## ")) { cur = { h: line.slice(3).trim(), body: [] }; out.push(cur); }
    else if (cur && line.trim()) cur.body.push(line.trim());
  }
  return out.map((s) => ({ h: s.h, body: s.body.join(" ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }));
}

function fit(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "));
  return end > max * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
}

export function xThread(md, url) {
  const { title, desc } = seo(md);
  const secs = sections(md);
  const n = secs.length + 1;
  const posts = [fit(`${title}\n\n${desc}`, 280 - String(n).length - 4)];
  secs.forEach((s, i) => {
    const tag = `${i + 2}/${n}`;
    const last = i === secs.length - 1;
    const tail = last ? `\n\n${url}` : "";
    const room = 280 - tag.length - 2 - tail.length;
    posts.push(`${tag} ${fit(`${s.h}: ${s.body}`, room)}${tail}`);
  });
  posts[0] = `1/${n} ${posts[0]}`;
  return posts;
}

export function linkedIn(md, url) {
  const { title } = seo(md);
  const secs = sections(md).filter((s) => !/start|download/i.test(s.h));
  return `${title}\n\n${secs.map((s) => `→ ${fit(s.body, 140)}`).join("\n")}\n\nFull post: ${url}`;
}

export function discord(md, url) {
  const { title, desc } = seo(md);
  return `**New on the blog:** ${title}\n${desc}\n<${url}>`;
}

export function runChecks(md, voice) {
  const s = seo(md);
  return { facts: checkFacts(md), links: checkLinks(md), voice: checkVoice(md, voice), seo: s.issues, meta: s };
}

// Facts and links block publishing. Voice and SEO warn. Anything blocking can be overridden only with a written reason.
export function gate(checks, overrides = {}, approved = false) {
  const blocking = [...checks.facts, ...checks.links].filter((i) => !overrides[i.kind + ":" + i.text]);
  return { blocking, canPublish: blocking.length === 0 && approved };
}

export function applyFix(md, issue) {
  const f = issue.fix;
  if (!f) return md;
  if (issue.kind === "fact") return md.replace(f.from.toLocaleString("en-US"), f.to.toLocaleString("en-US"));
  if (issue.kind === "link") return md.split(f.url).join(f.to);
  if (issue.kind === "voice" && f.word) {
    return md.replace(new RegExp(`\\s*\\b${f.word}\\b`, "i"), "");
  }
  return md;
}

// Minutes per cycle. Manual numbers are my estimate of the ~10 hours in the post; week one replaces them with timings.
export const STEPS = [
  { step: "Research and sources", manual: 120, auto: 15, who: "agent gathers, person picks" },
  { step: "Brief and outline", manual: 60, auto: 10, who: "agent" },
  { step: "First draft", manual: 150, auto: 20, who: "agent, from the brief and source sheet" },
  { step: "Fact and link check", manual: 60, auto: 5, who: "rules, person resolves flags" },
  { step: "Edit and approve", manual: 45, auto: 35, who: "person, stays human" },
  { step: "SEO metadata and formatting", manual: 40, auto: 2, who: "rules" },
  { step: "Publish to CMS", manual: 25, auto: 3, who: "API, after approval" },
  { step: "X, LinkedIn, Discord drafts", manual: 90, auto: 25, who: "agent drafts, person posts" },
  { step: "Scheduling", manual: 10, auto: 5, who: "scheduler" },
];
