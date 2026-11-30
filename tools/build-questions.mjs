// Builds questions.js (safe to publish) from private/questions.src.json (keep private).
//
// Each accepted spelling of an answer is run through PBKDF2. The result gives
// (a) a lookup id and (b) a keystream that unlocks that answer's details.
// The game can only read an answer after a player types it. There is no
// master key in the published file.
//
// Usage: node tools/build-questions.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { pbkdf2Sync, createHash, randomBytes } from "node:crypto";

const ITER = 20000;   // slows down dictionary attacks; ~10ms per guess in a browser
const PAD = 96;       // every locked entry has the same length

const src = JSON.parse(readFileSync(new URL("../private/questions.src.json", import.meta.url), "utf8"));
const salt = randomBytes(9).toString("base64url"); // a new salt each build changes every entry

// Must match norm()/loose() in index.html exactly.
const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/^the\s+/, "").replace(/&/g, "and").replace(/[^a-z0-9]/g, "");
const loose = n => n[0] + n.slice(1).replace(/[aeiouy]/g, "").replace(/(.)\1+/g, "$1");
const surname = name => name.split(" ").slice(1).join(" ");

function lock(pid, key, payload) {
  const bits = pbkdf2Sync(key, `${salt}|${pid}`, ITER, 32, "sha256");
  const ks = Buffer.concat([1, 2, 3].map(i => createHash("sha256").update(Buffer.concat([bits, Buffer.from([i])])).digest()));
  const pt = Buffer.from(JSON.stringify(payload).padEnd(PAD, " "), "utf8");
  if (pt.length > PAD) throw new Error(`Answer too long to lock: ${payload.n}`);
  return [bits.subarray(0, 8).toString("hex"), Buffer.from(pt.map((b, i) => b ^ ks[i])).toString("base64")];
}

const problems = [];
const prompts = src.prompts.map(P => {
  if (!P.a.some(r => r[0] === P.k)) problems.push(`${P.id}: Kirillion "${P.k}" is not in the answer list`);
  const names = P.a.map(r => r[0]);
  if (new Set(names).size !== names.length) problems.push(`${P.id}: duplicate answer names`);

  // Collect exact keys per answer
  const sCount = {};
  if (P.p) P.a.forEach(r => { const s = norm(surname(r[0])); sCount[s] = (sCount[s] || 0) + 1; });
  const exact = new Map();   // key -> answer name
  const clash = new Set();
  const add = (map, key, name) => { if (map.has(key) && map.get(key) !== name) clash.add(key); else map.set(key, name); };
  P.a.forEach(([name, , ...al]) => {
    [name, ...al].map(norm).filter(Boolean).forEach(k => add(exact, k, name));
    if (P.p) { const s = norm(surname(name)); if (s.length >= 4 && sCount[s] === 1) add(exact, s, name); }
  });
  clash.forEach(k => { exact.delete(k); problems.push(`${P.id}: alias "${k}" points at two answers; dropped`); });

  // Typo-tolerant "loose" keys (no vowels, no doubled letters). Dropped if they collide.
  const looseMap = new Map(), lclash = new Set();
  for (const [k, name] of exact) if (k.length >= 5) {
    const l = "~" + loose(k);
    if (looseMap.has(l) && looseMap.get(l) !== name) lclash.add(l); else looseMap.set(l, name);
  }
  lclash.forEach(l => looseMap.delete(l));

  const info = Object.fromEntries(P.a.map(([n, r]) => [n, { n, r, k: n === P.k ? 1 : 0 }]));
  const e = {};
  for (const [k, name] of [...exact, ...looseMap]) { const [id, c] = lock(P.id, k, info[name]); e[id] = c; }

  // Rarities are published (no names) so the "expected player" curve still works.
  const rs = P.a.map(r => r[1]);
  return { id: P.id, cat: P.cat, q: P.q, n: P.a.length, rs, ki: names.indexOf(P.k), e };
});

if (problems.length) console.warn("Warnings:\n  " + problems.join("\n  "));
const out = { v: 1, salt, iter: ITER, prompts };
writeFileSync(new URL("../questions.js", import.meta.url),
  "/* Kirillion question bank. Answers are locked and only open when a player types them. Generated file; do not edit. */\n" +
  "window.KIRILLION_DATA=" + JSON.stringify(out) + ";\n");
console.log(`Built questions.js: ${prompts.length} prompts, ${prompts.reduce((a, p) => a + Object.keys(p.e).length, 0)} locked entries.`);
