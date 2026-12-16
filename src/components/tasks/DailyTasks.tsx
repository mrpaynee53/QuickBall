import { Icon } from "@/components/ui/Icon";
import type { DailyTasks as DailyTasksData } from "@/server/modules/tasks/tasks-logic";

/** Shows today's task progress. Display only: the server counts everything. */
export function DailyTasks({ data }: { data: DailyTasksData }) {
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
      <p className="task-note">
        Beş görevi bitirince 1 Gold Pack kazanacaksın. Maç görevleri maç sistemi gelince açılacak; ödül o zamana kadar kilitli.
        Görevler her gün 00:00&apos;da (Türkiye saati) sıfırlanır.
      </p>
    </section>
  );
}
