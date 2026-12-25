import { Icon } from "@/components/ui/Icon";
import type { DailyTasks as DailyTasksData } from "@/server/modules/tasks/tasks-logic";
import { TaskReward } from "./DailyRewardButton";

type Row = { id: string; title: string; progress: number; target: number; done: boolean; active?: boolean };

/** The task rows, shared by the daily and weekly panels. */
export function TaskList({ tasks }: { tasks: readonly Row[] }) {
  return (
    <ul className="task-list">
      {tasks.map((t) => (
        <li key={t.id} className={`task${t.done ? " is-done" : ""}${t.active === false ? " is-locked" : ""}`}>
          <span className="task-mark" aria-hidden="true">
            {t.done ? <Icon name="box" size={16} /> : null}
          </span>
          <span className="task-title">{t.title}</span>
          <span className="task-progress">{t.active === false ? "Yakında" : `${t.progress}/${t.target}`}</span>
        </li>
      ))}
    </ul>
  );
}

/** Shows today's task progress and the reward. Display only: the server counts everything and gives the reward. */
export function DailyTasks({ data }: { data: DailyTasksData & { rewardClaimed?: boolean } }) {
  return (
    <section className="panel" aria-label="Günlük görevler">
      <div className="panel-head">
        <h2>Günlük görevler</h2>
        <TaskReward done={data.tasks.filter((t) => t.done).length} total={data.tasks.length} claimed={Boolean(data.rewardClaimed)} url="/api/tasks/claim" pack="Gold Pack" />
      </div>
      <TaskList tasks={data.tasks} />
      <small className="panel-note">Her gün 00:00’da sıfırlanır (Türkiye saati).</small>
    </section>
  );
}
