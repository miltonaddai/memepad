import { spawn } from "node:child_process";

const workspaces = ["@memepad/api", "@memepad/web"];

const children = workspaces.map((workspace) =>
  spawn(`npm run dev -w ${workspace}`, { stdio: "inherit", shell: true }),
);

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

for (const child of children) {
  child.on("exit", (code) => {
    if (code) shutdown(code);
  });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
