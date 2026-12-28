"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { computeWeeklyTasks } from "@/server/modules/tasks/weekly-logic";
import { TaskReward } from "./DailyRewardButton";
import { TaskList } from "./DailyTasks";

export function WeeklyTasks({ data }: { data: ReturnType<typeof computeWeeklyTasks> & { rewardClaimed: boolean; resetAt: number } }) {
  const router = useRouter();
  useEffect(() => {
    let refreshed = false;
    function checkReset() {
      if (!refreshed && Date.now() >= data.resetAt && !document.hidden) {
        refreshed = true;
        router.refresh();
      }
    }
    const timer = window.setTimeout(checkReset, Math.max(0, data.resetAt - Date.now()) + 500);
    document.addEventListener("visibilitychange", checkReset);
    window.addEventListener("pageshow", checkReset);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkReset);
      window.removeEventListener("pageshow", checkReset);
    };
  }, [data.resetAt, router]);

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
