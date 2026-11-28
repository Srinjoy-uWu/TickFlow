import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Flame, Plus, Trash2 } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { toast } from 'sonner'
import { calculateHabitStreak } from '@lib/statsUtils'
import type { HabitFrequency, HabitWithLogs } from '@/types'

const HABIT_ICONS = ['💧', '🏃', '📚', '🧘', '💪', '🥗', '✍️', '😴']
const HABIT_COLORS = ['#4772FA', '#34C759', '#FF9500', '#7066EE', '#FF3B30', '#00C7BE']

/**
 * TickTick-style Habit Tracker view with daily check-ins, streaks, and 7-day history dots.
 */
export function HabitsView() {
  const queryClient = useQueryClient()
  const [isCreating, setIsCreating] = useState(false)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(HABIT_ICONS[0])
  const [color, setColor] = useState(HABIT_COLORS[0])
  const [frequency, setFrequency] = useState<HabitFrequency>('daily')
  const [targetCount, setTargetCount] = useState(1)

  const { data: habits = [], isLoading } = useQuery<HabitWithLogs[]>({
    queryKey: ['habits'],
    queryFn: () => window.api.habits.getAll(),
  })

  const createHabit = useMutation({
    mutationFn: () =>
      window.api.habits.create({ name, icon, color, frequency, targetCount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] })
      setName('')
      setTargetCount(1)
      setIsCreating(false)
      toast.success('Habit created')
    },
  })

  const toggleCheckIn = useMutation({
    mutationFn: (habitId: number) => window.api.habits.toggleCheckIn(habitId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] })
    },
  })

  const deleteHabit = useMutation({
    mutationFn: (habitId: number) => window.api.habits.delete(habitId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] })
      toast.success('Habit deleted')
    },
  })

  const last7Days = Array.from({ length: 7 }, (_, i) =>
    format(subDays(new Date(), 6 - i), 'yyyy-MM-dd')
  )

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-[var(--color-text-secondary)]">
          Build consistency — check in daily to grow your streak
        </p>
        <button
          onClick={() => setIsCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] transition-colors"
        >
          <Plus size={15} />
          New Habit
        </button>
      </div>

      {isCreating && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) createHabit.mutate()
          }}
          className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Habit name (e.g. Drink 2L water)"
              className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
            <div className="flex items-center gap-2">
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)]"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekends">Weekends</option>
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={targetCount}
                onChange={(e) => setTargetCount(Math.max(1, Number(e.target.value)))}
                title="Target check-ins per day"
                className="w-16 px-2 py-1.5 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-1.5">
              {HABIT_ICONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-[15px] ${
                    icon === em ? 'bg-[var(--color-primary-light)] ring-1 ring-[var(--color-primary)]' : 'hover:bg-[var(--color-bg-hover)]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-4 h-4 rounded-full ${
                    color === c ? 'ring-2 ring-offset-1 ring-[var(--color-primary)]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-3 py-1 rounded-lg text-[12px] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="px-3 py-1 rounded-lg text-[12px] font-medium bg-[var(--color-primary)] text-white disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-[var(--color-bg-hover)] animate-pulse" />
          ))}
        </div>
      ) : habits.length === 0 ? (
        <div className="py-16 text-center text-[var(--color-text-secondary)]">
          <p className="text-[15px]">No habits yet</p>
          <p className="text-[13px] mt-1">Click &ldquo;New Habit&rdquo; to start tracking your daily routines</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {habits.map((habit) => {
            const streak = calculateHabitStreak(habit.logs, habit.targetCount)
            const isDoneToday = habit.todayCount >= habit.targetCount

            return (
              <div
                key={habit.id}
                className="group flex items-center gap-3.5 p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)] hover:border-[var(--color-primary)] transition-colors"
              >
                <button
                  type="button"
                  aria-label={`Check in ${habit.name}`}
                  onClick={() => toggleCheckIn.mutate(habit.id)}
                  className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-[18px] border-2 transition-transform active:scale-90"
                  style={{
                    borderColor: habit.color,
                    backgroundColor: isDoneToday ? habit.color : 'transparent',
                    color: isDoneToday ? '#FFFFFF' : 'inherit',
                  }}
                >
                  {isDoneToday ? <Check size={20} strokeWidth={3} /> : habit.icon}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[var(--color-text-primary)] truncate">
                      {habit.name}
                    </span>
                    <span className="text-[11px] text-[var(--color-text-secondary)]">
                      {habit.todayCount}/{habit.targetCount}
                    </span>
                  </div>

                  {/* 7-day mini dots */}
                  <div className="flex items-center gap-1.5 mt-2">
                    {last7Days.map((day) => {
                      const log = habit.logs.find((l) => l.logDate === day)
                      const done = (log?.count ?? 0) >= habit.targetCount
                      return (
                        <span
                          key={day}
                          title={day}
                          className="w-2.5 h-2.5 rounded-full border"
                          style={{
                            borderColor: done ? habit.color : 'var(--color-border)',
                            backgroundColor: done ? habit.color : 'transparent',
                          }}
                        />
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border)]">
                    <Flame size={12} className="text-[#FF9500]" />
                    {streak}d
                  </span>

                  <button
                    aria-label={`Delete ${habit.name}`}
                    onClick={() => deleteHabit.mutate(habit.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] transition-opacity"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
