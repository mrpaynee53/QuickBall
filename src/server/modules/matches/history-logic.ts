/** Win / draw / loss record of a list of results. */
export function tally(rows: readonly { result: "win" | "loss" | "draw" }[]) {
  const record = { played: rows.length, win: 0, draw: 0, loss: 0 };
  for (const r of rows) record[r.result]++;
  return record;
}
