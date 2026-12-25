import type { computeWeeklyTasks } from "@/server/modules/tasks/weekly-logic";
import { TaskReward } from "./DailyRewardButton";
import { TaskList } from "./DailyTasks";

export function WeeklyTasks({ data }: { data: ReturnType<typeof computeWeeklyTasks> & { rewardClaimed: boolean } }) {
  return (
    <section className="panel" aria-label="Haftalık görevler">
      <div className="panel-head">
        <h2>Haftalık görevler</h2>
        <TaskReward done={data.tasks.filter((t) => t.done).length} total={data.tasks.length} claimed={data.rewardClaimed} url="/api/tasks/weekly" pack="Special Pack" />
      </div>
      <TaskList tasks={data.tasks} />
      <small className="panel-note">Her pazartesi 00:00’da sıfırlanır (Türkiye saati).</small>
    </section>
  );
}
