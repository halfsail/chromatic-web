import Dexie from "dexie";

export const db = new Dexie("PuzzleGameDB");

// v1 schema. When you add fields later, bump the version and add a
// db.version(2).stores({...}).upgrade(...) block rather than editing this one.
db.version(1).stores({
  settings: "id", // singleton row, id: 'settings'
  puzzleState: "id", // one row per played day, id: "YYYY-MM-DD" (see v2)
  stats: "id", // singleton row, id: 'stats'
  gameHistory: "++id, dateCompleted, puzzleId, won", // one row per completed puzzle
  achievements: "key", // one row per *unlocked* achievement
});

// v2: progress is saved per day. v1 kept today's daily in a "current" row and
// every other level in a shared "random" row; move both to their own day.
db.version(2)
  .stores({})
  .upgrade(async (tx) => {
    const table = tx.table("puzzleState");
    for (const id of ["current", "random"]) {
      const row = await table.get(id);
      if (!row) continue;
      const day = row.puzzleId.slice(0, 10);
      if (!(await table.get(day))) await table.put({ ...row, id: day });
      await table.delete(id);
    }
  });

export default db;
