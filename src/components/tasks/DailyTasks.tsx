import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { DailyTasks as DailyTasksData } from "@/server/modules/tasks/tasks-logic";
import { DailyRewardButton } from "./DailyRewardButton";

/** Shows today's task progress and the reward. Display only: the server counts everything and gives the reward. */
export function DailyTasks({ data }: { data: DailyTasksData & { rewardClaimed?: boolean } }) {
  return (
    <section className="panel" aria-label="Günlük görevler">
      <div className="panel-head">
        <h2>Günlük görevler</h2>
        <span className="badge">
          {data.tasks.filter((t) => t.done).length}/{data.tasks.length}
        </span>
      </div>
      <ul className="task-list">
        {data.tasks.map((t) => (
          <li key={t.id} className={`task${t.done ? " is-done" : ""}${t.active ? "" : " is-locked"}`}>
            <span className="task-mark" aria-hidden="true">
              {t.done ? <Icon name="box" size={16} /> : null}
            </span>
            <span className="task-title">{t.title}</span>
            <span className="task-progress">{t.active ? `${t.progress}/${t.target}` : "Yakında"}</span>
          </li>
        ))}
      </ul>
      {data.allDone ? (
        data.rewardClaimed ? (
          <p className="task-note">
            Bugünün ödülünü aldın. Açılmamış Gold Pack&apos;in varsa <Link href="/packs">Paketler sayfasından</Link> açabilirsin.
          </p>
        ) : (
          <div style={{ marginTop: "var(--space-4)" }}>
            <DailyRewardButton />
          </div>
        )
      ) : null}
      <p className="task-note">Beş görevi bitirince 1 Gold Pack kazanırsın. Görevler her gün 00:00&apos;da (Türkiye saati) sıfırlanır.</p>
    </section>
  );
}
