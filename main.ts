// Boost X round-2 entry validator (Node 22, standard library only).
//
// Bounty: boost-x-daily-20261210-2000 ("Boost make.fun's newest posts on X").
// The entry is the posts themselves: up to 4 posts from @anhaonb66 on X, each
// quoting a different @makefunai pool post, carrying @makefunai and the play
// code makefun-falcon-marigold-orchard in its own words. The house reads
// POSTS.json from this repository and the posts' engagement from X; nothing
// this program writes is scored. Its job is to fail loudly on a malformed
// POSTS.json before submission and to emit a canonical copy for the grader.
//
// Local run: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const EXPECTED_HANDLE = 'anhaonb66';
const STATUS_URL = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not read POSTS.json from ${BOT_DIR}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`not valid JSON: ${(err as Error).message}`);
}

if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
  fail('top level must be an object of the form {"posts": [...]}');
}

const record = parsed as Record<string, unknown>;
for (const key of Object.keys(record)) {
  if (key !== 'posts') {
    fail(`unexpected top-level key "${key}"; only "posts" is read`);
  }
}

const posts = record.posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be an array of post URLs');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must hold 1 to 4 URLs, found ${posts.length}`);
}

const seenIds = new Set<string>();
const canonical: string[] = [];
for (const entry of posts) {
  if (typeof entry !== 'string') {
    fail('every entry in "posts" must be a string URL');
  }
  const match = STATUS_URL.exec(entry.trim());
  if (!match) {
    fail(`"${entry}" is not an x.com/twitter.com status URL`);
  }
  const [, handle, id] = match;
  if (handle.toLowerCase() !== EXPECTED_HANDLE) {
    fail(`"${entry}" is not a post by @${EXPECTED_HANDLE}`);
  }
  if (seenIds.has(id)) {
    fail(`duplicate post id ${id}`);
  }
  seenIds.add(id);
  canonical.push(`https://x.com/${EXPECTED_HANDLE}/status/${id}`);
}

// Placeholder ids (1000000000000000001..4) keep local runs green before the
// real posts exist; warn so they are never submitted by mistake.
for (const url of canonical) {
  if (/\/status\/100000000000000000[1-4]$/.test(url)) {
    console.error(`warning: ${url} is a placeholder; replace it with the real post URL before submitting`);
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), JSON.stringify({ posts: canonical }, null, 2) + '\n');
console.log(`POSTS.json OK: ${canonical.length} post(s) by @${EXPECTED_HANDLE}`);
