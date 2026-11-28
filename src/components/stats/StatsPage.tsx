import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckCircle2, Flame, Timer, Trophy } from 'lucide-react'
import { format } from 'date-fns'
import {
  buildDailyCompletionSeries,
  buildDailyFocusSeries,
  calculateProductivityScore,
} from '@lib/statsUtils'
import type { HabitWithLogs, PomodoroSession, Task } from '@/types'

/**
 * Productivity Statistics & Analytics dashboard powered by Recharts.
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
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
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

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)] mb-3">
            Tasks Completed (Last 14 Days)
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={completionSeries}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4772FA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)] mb-3">
            Focus Minutes (Last 14 Days)
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={focusSeries}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#7066EE"
                  fill="rgba(112, 102, 238, 0.2)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 28-day Completion Heatmap */}
      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)]">
        <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)] mb-3">
          28-Day Completion Heatmap
        </h2>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {heatmapSeries.map((day) => {
            const intensity =
              day.count === 0
                ? 'bg-[var(--color-bg-surface)]'
                : day.count <= 2
                ? 'bg-[#4772FA]/35'
                : day.count <= 4
                ? 'bg-[#4772FA]/70'
                : 'bg-[#4772FA]'
            return (
              <div
                key={day.date}
                title={`${day.date}: ${day.count} completed`}
                className={`h-7 rounded-md border border-[var(--color-border)] flex items-center justify-center text-[10px] font-medium ${intensity} ${
                  day.count > 2 ? 'text-white' : 'text-[var(--color-text-secondary)]'
                }`}
              >
                {day.count > 0 ? day.count : ''}
              </div>
            )
          })}
        </div>
      </div>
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
    <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12px] text-[var(--color-text-secondary)]">{label}</span>
        {icon}
      </div>
      <p className="text-[22px] font-bold text-[var(--color-text-primary)]">{value}</p>
      <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">{sub}</p>
    </div>
  )
}
