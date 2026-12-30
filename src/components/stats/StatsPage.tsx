import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Flame, Timer, Trophy } from 'lucide-react'
import { format } from 'date-fns'
import {
  buildDailyCompletionSeries,
  buildDailyFocusSeries,
  calculateProductivityScore,
} from '@lib/statsUtils'
import {
  BklitAreaChart,
  BklitBarChart,
  BklitHeatmapChart,
} from '@components/ui/bklit-charts'
import { StreakBadge, TrophyAchievements } from '@components/ui/trophy-streak'
import type { HabitWithLogs, PomodoroSession, Task } from '@/types'

/**
 * Productivity Statistics & Analytics dashboard powered by bklit-style
 * d3-scale SVG charts and Trophy UI streaks & badges (100% offline-ready).
 */
export function StatsPage() {
  const { data: allTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'stats'],
    queryFn: () => window.api.tasks.getAllForStats(),
  })

  const { data: sessions = [] } = useQuery<PomodoroSession[]>({
    queryKey: ['pomodoro', 'sessions'],
    queryFn: () => window.api.pomodoro.getSessions(30),
  })

  const { data: habits = [] } = useQuery<HabitWithLogs[]>({
    queryKey: ['habits'],
    queryFn: () => window.api.habits.getAll(),
  })

  const completionSeries = useMemo(
    () => buildDailyCompletionSeries(allTasks, 14),
    [allTasks]
  )

  const focusSeries = useMemo(
    () => buildDailyFocusSeries(sessions, 14),
    [sessions]
  )

  const heatmapSeries = useMemo(
    () => buildDailyCompletionSeries(allTasks, 28),
    [allTasks]
  )

  const { currentStreak, bestStreak, recent7 } = useMemo(() => {
    let cur = 0
    for (let i = heatmapSeries.length - 1; i >= 0; i--) {
      if (heatmapSeries[i].count > 0) cur++
      else break
    }
    let best = 0
    let run = 0
    for (const day of heatmapSeries) {
      if (day.count > 0) {
        run++
        if (run > best) best = run
      } else {
        run = 0
      }
    }
    const last7 = heatmapSeries.slice(-7).map((d) => d.count > 0)
    return { currentStreak: cur, bestStreak: best, recent7: last7 }
  }, [heatmapSeries])

  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const completedToday = allTasks.filter(
    (t) => t.completed && t.completedAt?.startsWith(todayStr)
  ).length
  const totalCompleted = allTasks.filter((t) => t.completed).length
  const focusMinutesToday = sessions
    .filter((s) => s.completed && s.startedAt.startsWith(todayStr))
    .reduce((sum, s) => sum + s.durationMinutes, 0)
  const totalFocusMinutes = sessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.durationMinutes, 0)
  const habitsDoneToday = habits.filter((h) => h.todayCount >= h.targetCount).length
  const score = calculateProductivityScore(
    completedToday,
    focusMinutesToday,
    habitsDoneToday
  )

  return (
    <div className="flex-1 overflow-y-auto px-6 pt-3 pb-8 space-y-5 fluid-scroll">
      {/* Trophy UI Streak Banner */}
      <StreakBadge
        length={currentStreak}
        bestStreak={bestStreak}
        frequency="daily"
        recentDays={recent7}
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          icon={<CheckCircle2 size={18} className="text-[#34C759]" />}
          label="Tasks Completed"
          value={String(totalCompleted)}
          sub={`${completedToday} today`}
        />
        <KpiCard
          icon={<Timer size={18} className="text-[#4772FA]" />}
          label="Focus Time"
          value={`${totalFocusMinutes}m`}
          sub={`${focusMinutesToday}m today`}
        />
        <KpiCard
          icon={<Flame size={18} className="text-[#FF9500]" />}
          label="Habits Today"
          value={`${habitsDoneToday}/${habits.length}`}
          sub="Daily check-ins"
        />
        <KpiCard
          icon={<Trophy size={18} className="text-[#7066EE]" />}
          label="Today's Score"
          value={`${score}/100`}
          sub="Weighted index"
        />
      </div>

      {/* bklit-ui Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white/[0.04] border border-[var(--color-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)] mb-3">
            Tasks Completed (Last 14 Days)
          </h2>
          <BklitBarChart data={completionSeries} accentColor="#4772FA" unit="tasks" />
        </div>

        <div className="p-4 rounded-2xl bg-white/[0.04] border border-[var(--color-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)] mb-3">
            Focus Minutes (Last 14 Days)
          </h2>
          <BklitAreaChart data={focusSeries} accentColor="#7066EE" unit="min" />
        </div>
      </div>

      {/* 28-day Completion Heatmap */}
      <div className="p-4 rounded-2xl bg-white/[0.04] border border-[var(--color-border)]">
        <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)] mb-3">
          28-Day Completion Heatmap
        </h2>
        <BklitHeatmapChart data={heatmapSeries} />
      </div>

      {/* Trophy UI Badges */}
      <TrophyAchievements
        totalCompleted={totalCompleted}
        currentStreak={currentStreak}
        totalFocusMinutes={totalFocusMinutes}
        habitCheckInsToday={habitsDoneToday}
      />
    </div>
  )
}

interface KpiCardProps {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
}

function KpiCard({ icon, label, value, sub }: KpiCardProps) {
  return (
    <div className="p-4 rounded-2xl bg-white/[0.04] border border-[var(--color-border)]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12px] text-[var(--color-text-secondary)]">{label}</span>
        {icon}
      </div>
      <p className="text-[22px] font-bold tabular-nums text-[var(--color-text-primary)]">
        {value}
      </p>
      <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">{sub}</p>
    </div>
  )
}
