// Asks for the Gemini API key with hidden input, checks it, and saves it to the git-ignored .env.
// Run with: npm run setup:gemini
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PROJECT = "ttycntukyrmhniyafixk";
const MODEL = "gemini-3.5-flash-lite";
const ENV = new URL("../.env", import.meta.url);

if (!process.stdin.isTTY) {
  console.error("Run this in a terminal window, so the key can be typed in.");
  process.exit(1);
}

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          process.stdout.write("\nStopped. Nothing was changed.\n");
          process.exit(1);
        }
        if (char === "\r" || char === "\n") {
          process.stdin.off("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          return resolve(value.trim());
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") {
          value += char;
          process.stdout.write(hidden ? "*" : char);
        }
      }
    };
    process.stdin.on("data", onData);
  });
}

const env = existsSync(ENV) ? readFileSync(ENV, "utf8") : "";
const current = env.match(/^GEMINI_API_KEY=(.*)$/m)?.[1].trim() ?? "";

const typed = await ask(`Gemini API key${current ? " (press Enter to keep the saved one)" : ""}: `, true);
const key = typed || current;
if (!key) {
  console.error("No key entered. Get one at https://aistudio.google.com/apikey");
  process.exit(1);
}

process.stdout.write("Checking the key with Google... ");
let check;
try {
  check = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}`, { headers: { "x-goog-api-key": key } });
} catch {
  console.error("could not reach Google. Check your internet and run this again.");
  process.exit(1);
}
if (!check.ok) {
  const reason = check.status === 404 ? `this key can't use ${MODEL}` : check.status === 429 ? "the key's limit is used up" : "Google refused the key";
  console.error(`${reason} (${check.status}). Nothing was saved.`);
  process.exit(1);
}
console.log("it works.");

const line = `GEMINI_API_KEY=${key}`;
writeFileSync(ENV, current || /^GEMINI_API_KEY=/m.test(env) ? env.replace(/^GEMINI_API_KEY=.*$/m, () => line) : `${env}${env && !env.endsWith("\n") ? "\n" : ""}${line}\n`);
console.log("Saved to .env, which git ignores.");

const send = await ask("Give it to the live site's server (Supabase) now? You need to have run `npx supabase login`. (y/N): ");
if (send.toLowerCase() === "y") {
  // Through a short-lived file, so the key never appears in the process list.
  const dir = mkdtempSync(join(tmpdir(), "mesa-"));
  const file = join(dir, "secret.env");
  try {
    writeFileSync(file, `${line}\n`, { mode: 0o600 });
    const run = spawnSync(`npx supabase secrets set --env-file "${file}" --project-ref ${PROJECT}`, { stdio: "inherit", shell: true });
    if (run.status === 0) console.log("Done. Quick Post can use Gemini once the draft-post function is deployed.");
    else console.error("Supabase did not take the key. Run `npx supabase login`, then run this again and press Enter to keep the key.");
    process.exitCode = run.status ?? 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
