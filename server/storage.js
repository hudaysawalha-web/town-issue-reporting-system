import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const emptyState = () => ({ counter: 0, reports: [], confirmations: [], blockedLogs: [], accountPhones: [], verifiedPhones: [] });

export function createStorage({ dataDir = path.join(import.meta.dirname, "data"), uploadDir = path.join(import.meta.dirname, "uploads") } = {}) {
  const dbPath = path.join(dataDir, "db.json");
  let writeQueue = Promise.resolve();

  async function ensureDirectories() {
    await Promise.all([mkdir(dataDir, { recursive: true }), mkdir(uploadDir, { recursive: true })]);
  }

  async function initialize() {
    await ensureDirectories();
    try {
      await readFile(dbPath, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await writeState(emptyState());
    }
  }

  async function readState() {
    await ensureDirectories();
    try {
      const parsed = JSON.parse(await readFile(dbPath, "utf8"));
      return { ...emptyState(), ...parsed, reports: Array.isArray(parsed.reports) ? parsed.reports : [] };
    } catch (error) {
      if (error.code === "ENOENT") return emptyState();
      throw error;
    }
  }

  async function writeState(state) {
    await ensureDirectories();
    const temporaryPath = `${dbPath}.${process.pid}.tmp`;
    await writeFile(temporaryPath, JSON.stringify(state, null, 2), { mode: 0o600 });
    await rename(temporaryPath, dbPath);
  }

  function mutate(callback) {
    const task = writeQueue.then(async () => {
      const state = await readState();
      const result = await callback(state);
      await writeState(state);
      return result;
    });
    writeQueue = task.then(() => undefined, () => undefined);
    return task;
  }

  return { dbPath, uploadDir, initialize, read: readState, mutate };
}
