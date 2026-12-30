import { Award, CheckCircle2, Flame, Sparkles, Timer, Trophy } from 'lucide-react'

interface StreakBadgeProps {
  length: number
  bestStreak: number
  frequency?: 'daily' | 'weekly'
  recentDays?: boolean[]
}

/**
 * Trophy UI (https://github.com/trophyso/ui) inspired Streak Badge
 * powered by local offline SQLite completion & habit history.
 */
export function StreakBadge({
  length,
  bestStreak,
  frequency = 'daily',
  recentDays = [],
}: StreakBadgeProps) {
  const isHot = length >= 3

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-input)]">
      <div className="flex items-center gap-3">
        <div
          className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-300 hover:scale-105 ${
            isHot
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
          }`}
        >
          <Flame size={22} className={isHot ? 'fill-amber-400/40' : ''} />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="text-[18px] font-bold tabular-nums text-[var(--color-text-primary)]">
              {length} {frequency === 'daily' ? 'day' : 'week'} streak
            </span>
            {isHot && (
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                On Fire
              </span>
            )}
          </div>
          <p className="text-[12px] text-[var(--color-text-secondary)]">
            Best streak: <span className="font-semibold text-[var(--color-text-primary)]">{bestStreak}</span> days
          </p>
        </div>
      </div>

      {recentDays.length > 0 && (
        <div className="flex items-center gap-1.5" aria-label="Last 7 days streak">
          {recentDays.map((active, i) => (
            <span
              key={i}
              className={`w-3.5 h-3.5 rounded-full border transition-all duration-300 ${
                active
                  ? 'bg-amber-400 border-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                  : 'bg-[var(--color-bg-surface)] border-[var(--color-border)]'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface TrophyAchievementsProps {
  totalCompleted: number
  currentStreak: number
  totalFocusMinutes: number
  habitCheckInsToday: number
}

interface BadgeDef {
  id: string
  title: string
  description: string
  unlocked: boolean
  progress: number
  target: number
  icon: React.ReactNode
}

/**
 * Trophy UI inspired local achievement badges computed offline from SQLite.
 */
export function TrophyAchievements({
  totalCompleted,
  currentStreak,
  totalFocusMinutes,
  habitCheckInsToday,
}: TrophyAchievementsProps) {
  const badges: BadgeDef[] = [
    {
      id: 'first-task',
      title: 'First Step',
      description: 'Complete your first task',
      unlocked: totalCompleted >= 1,
      progress: Math.min(totalCompleted, 1),
      target: 1,
      icon: <CheckCircle2 size={16} className="text-emerald-400" />,
    },
    {
      id: 'momentum-10',
      title: 'Momentum',
      description: 'Complete 10 tasks',
      unlocked: totalCompleted >= 10,
      progress: Math.min(totalCompleted, 10),
      target: 10,
      icon: <Sparkles size={16} className="text-[#4772FA]" />,
    },
    {
      id: 'streak-7',
      title: 'Week Warrior',
      description: 'Reach a 7-day completion streak',
      unlocked: currentStreak >= 7,
      progress: Math.min(currentStreak, 7),
      target: 7,
      icon: <Flame size={16} className="text-amber-400" />,
    },
    {
      id: 'focus-60',
      title: 'Deep Focus',
      description: 'Log 60+ Pomodoro focus minutes',
      unlocked: totalFocusMinutes >= 60,
      progress: Math.min(totalFocusMinutes, 60),
      target: 60,
      icon: <Timer size={16} className="text-[#7066EE]" />,
    },
    {
      id: 'habit-daily',
      title: 'Consistent',
      description: 'Check in to a habit today',
      unlocked: habitCheckInsToday >= 1,
      progress: Math.min(habitCheckInsToday, 1),
      target: 1,
      icon: <Award size={16} className="text-cyan-400" />,
    },
  ]

  const unlockedCount = badges.filter((b) => b.unlocked).length

  return (
    <div className="p-4 rounded-2xl bg-white/[0.04] border border-[var(--color-border)] space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy size={15} className="text-amber-400" />
          <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)]">
            Trophies & Badges
          </h2>
        </div>
        <span className="text-[11.5px] font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] tabular-nums">
          {unlockedCount} / {badges.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {badges.map((badge) => {
          const pct = Math.round((badge.progress / badge.target) * 100)
          return (
            <div
              key={badge.id}
              className={`p-3 rounded-xl border transition-all duration-300 ${
                badge.unlocked
                  ? 'border-[var(--color-primary)]/35 bg-[var(--color-primary-light)]/40'
                  : 'border-[var(--color-border)] bg-[var(--color-bg-input)] opacity-75'
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className="p-1.5 rounded-lg bg-[var(--color-bg-popover)] border border-[var(--color-border)]">
                  {badge.icon}
                </span>
                <span className="text-[12.5px] font-semibold text-[var(--color-text-primary)] truncate">
                  {badge.title}
                </span>
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)] mb-2 leading-snug">
                {badge.description}
              </p>
              <div className="h-1.5 rounded-full bg-[var(--color-bg-popover)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
