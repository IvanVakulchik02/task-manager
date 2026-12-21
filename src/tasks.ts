import type { Task } from './model'

const priorityRank = { high: 0, medium: 1, low: 2 }
const warningWindow = 48 * 60 * 60 * 1000

export function urgency(task: Task, now: number) {
  if (task.status === 'done') return null
  if (task.deadline < now) return 'red'
  return task.deadline - now <= warningWindow ? 'yellow' : null
}

function group(task: Task, now: number) {
  if (task.status === 'done') return 2
  return task.deadline < now ? 0 : 1
}

export function sortTasks(tasks: Task[], now: number) {
  return tasks.toSorted(
    (a, b) =>
      group(a, now) - group(b, now) ||
      a.deadline - b.deadline ||
      priorityRank[a.priority] - priorityRank[b.priority],
  )
}

export function summarize(tasks: Task[], now: number) {
  const counts = { new: 0, in_progress: 0, done: 0, overdue: 0 }
  let hasUpcoming = false
  for (const task of tasks) {
    counts[task.status]++
    const color = urgency(task, now)
    if (color === 'red') counts.overdue++
    if (color === 'yellow') hasUpcoming = true
  }
  return {
    ...counts,
    progress: tasks.length ? Math.round((100 * counts.done) / tasks.length) : 0,
    urgency: counts.overdue ? 'red' : hasUpcoming ? 'yellow' : null,
  } as const
}
