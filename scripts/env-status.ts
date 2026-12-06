// List env var NAMES and whether they are set (never prints values).
import { config as loadDotenv } from "@dotenvx/dotenvx";

loadDotenv({ path: ".env.local", quiet: true, ignore: ["MISSING_ENV_FILE"] });
loadDotenv({ path: ".env", quiet: true, ignore: ["MISSING_ENV_FILE"] });

const names = [
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "APP_PASSWORD",
  "SESSION_SECRET",
  "APP_URL",
];
for (const n of names) {
  const v = process.env[n];
  const state = v === undefined ? "MISSING" : v.trim() === "" ? "EMPTY" : `set (length ${v.trim().length})`;
  console.log(n.padEnd(22), state);
}