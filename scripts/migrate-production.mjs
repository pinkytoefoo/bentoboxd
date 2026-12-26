import { spawn } from "node:child_process";

const migrations = [
  "migrate-catalog.mjs",
  "migrate-profiles.mjs",
  "migrate-ratings.mjs",
  "migrate-comments.mjs",
  "migrate-moderation.mjs",
  "migrate-comment-flags.mjs",
  "migrate-account-management.mjs",
  "migrate-library.mjs",
  "migrate-reviews.mjs",
];

function run(script) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [`scripts/${script}`], {
      stdio: "inherit",
      env: process.env,
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${script} exited with ${code}`))
    );
  });
}

for (const migration of migrations) await run(migration);
