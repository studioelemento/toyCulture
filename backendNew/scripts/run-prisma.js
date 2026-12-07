/**
 * Runs Prisma CLI after loading .env and building DATABASE_URL from DB_* vars.
 */
import { spawnSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const backendRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

await import("../utils/env.js");

const prismaBin = path.join(backendRoot, "node_modules", "prisma", "build", "index.js");
const args = process.argv.slice(2);

const result = spawnSync(process.execPath, [prismaBin, ...args], {
    stdio: "inherit",
    env: process.env,
    cwd: backendRoot,
});

process.exit(result.status ?? 1);