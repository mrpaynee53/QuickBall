import Link from "next/link";
import type { computeWeeklyTasks } from "@/server/modules/tasks/weekly-logic";
import { DailyRewardButton } from "./DailyRewardButton";

/** Compact weekly list under the daily tasks: one thin progress bar per task. */
export function WeeklyTasks({ data }: { data: ReturnType<typeof computeWeeklyTasks> & { rewardClaimed: boolean } }) {
  return (
    <section className="panel" aria-label="Haftalık görevler">
      <div className="panel-head">
        <h2>Haftalık görevler</h2>
        <span className="badge">Special Pack</span>
      </div>
      <ul className="week-list">
        {data.tasks.map((t) => (
          <li key={t.id} className={t.done ? "is-done" : undefined}>
            <span>{t.title}</span>
            <span>{t.done ? "✓" : `${t.progress}/${t.target}`}</span>
            <progress value={t.progress} max={t.target} aria-label={t.title} />
          </li>
        ))}
      </ul>
      {data.allDone && !data.rewardClaimed ? <DailyRewardButton url="/api/tasks/weekly" pack="Special Pack" /> : null}
      <p className="task-note">
        {data.rewardClaimed ? (
          <>Bu haftanın ödülünü aldın. <Link href="/packs">Paketlere git</Link></>
        ) : (
          "Dördünü bitir, 1 Special Pack kazan. Pazartesi 00:00'da sıfırlanır."
        )}
      </p>
    </section>
  );
}
