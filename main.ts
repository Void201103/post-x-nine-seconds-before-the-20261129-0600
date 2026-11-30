// Entry for make.fun's "Nine seconds before the deadline" bounty (program/v1,
// Node 22, standard library only): it copies POST.json from the repository root
// to /output/POST.json, where the gate reads it. That is all the program has to
// do. The entry is the post itself: a short video about the final seconds before
// a contest closes (entries landing, the leaderboard locking), ending with
// make.fun's referral end card and the entrant's referral code, posted natively
// on X from a public account with make.fun / @makefunai and the play code in the
// post's text. POST.json names the post, and the house reads the post's views
// and interactions from X. Nothing this program writes about the post is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand
// in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Resolve the bot and output directories: the grader mounts them at /bot and
// /output, while a local run points at them with environment variables.
function resolveDirs(): { botDir: string; outputDir: string } {
  return {
    botDir: process.env.MAKEFUN_BOT_DIR ?? '/bot',
    outputDir: process.env.MAKEFUN_OUTPUT_DIR ?? '/output',
  };
}

// Copy the post pointer into the grader's output directory, creating it first.
// Returns false (instead of throwing) when the copy cannot be done, so main()
// can report the failure and exit non-zero.
function copyPostJson(botDir: string, outputDir: string): boolean {
  mkdirSync(outputDir, { recursive: true });
  try {
    copyFileSync(join(botDir, 'POST.json'), join(outputDir, 'POST.json'));
    return true;
  } catch (err) {
    console.error(`POST.json could not be copied from ${botDir}: ${(err as Error).message}`);
    return false;
  }
}

// Read POST.json and return the post address it names. The gate reads the
// post from X, so a missing or malformed address must fail loudly here
// instead of shipping a copy the gate cannot use.
function readPostUrl(botDir: string): string {
  const raw = readFileSync(join(botDir, 'POST.json'), 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null || !('url' in parsed)) {
    throw new Error('POST.json has no url field');
  }
  const url = (parsed as { url: unknown }).url;
  if (typeof url !== 'string' || url.length === 0) {
    throw new Error('POST.json url must be a non-empty string');
  }
  return url;
}

function main(): void {
  const { botDir, outputDir } = resolveDirs();
  const url = readPostUrl(botDir);
  console.log(`Posting ${url}`);
  if (!copyPostJson(botDir, outputDir)) {
    process.exit(1);
  }
}

main();
