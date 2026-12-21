import { describe, expect, it } from 'vitest'
import { sortTasks, summarize } from '../src/tasks'
import type { Task } from '../src/model'

const now = Date.UTC(2026, 4, 1, 12)
const hour = 3600000
function task(
  hours: number,
  status: Task['status'] = 'new',
  priority: Task['priority'] = 'medium',
): Task {
  return {
    id: 1,
    listId: 1,
    title: 'Тест',
    description: '',
    deadline: now + hours * hour,
    status,
    priority,
  }
}

describe('Порядок задач', () => {
  it('даёт просрочке преимущество перед срочной задачей', () => {
    const late = task(-4, 'in_progress', 'low'),
      soon = task(1, 'new', 'high')
    expect(sortTasks([soon, late], now)).toEqual([late, soon])
  })
  it('ставит ближайший срок выше приоритета', () => {
    const next = task(2, 'new', 'low'),
      later = task(4, 'new', 'high')
    expect(sortTasks([later, next], now)).toEqual([next, later])
  })
  it('упорядочивает одинаковые сроки от высокого приоритета к низкому', () => {
    const low = task(1, 'new', 'low'),
      medium = task(1),
      high = task(1, 'in_progress', 'high')
    expect(sortTasks([medium, low, high], now)).toEqual([high, medium, low])
  })
  it('отправляет выполненные в конец даже при прошедшем сроке', () => {
    const done = task(-5, 'done'),
      open = task(200)
    expect(sortTasks([done, open], now)).toEqual([open, done])
  })
  it('не меняет исходный массив', () => {
    const items = [task(2), task(1)]
    sortTasks(items, now)
    expect(items[0].deadline).toBe(now + 2 * hour)
  })
})

describe('Сводка списка', () => {
  it('обнуляет прогресс и счётчики пустого списка', () => {
    expect(summarize([], now)).toEqual({
      new: 0,
      in_progress: 0,
      done: 0,
      overdue: 0,
      progress: 0,
      urgency: null,
    })
  })
  it('считает просрочку дополнительно к статусу', () => {
    expect(summarize([task(-1), task(-3, 'in_progress'), task(4, 'done')], now)).toEqual({
      new: 1,
      in_progress: 1,
      done: 1,
      overdue: 2,
      progress: 33,
      urgency: 'red',
    })
  })
  it('не предупреждает о выполненных задачах', () => {
    expect(summarize([task(-1, 'done'), task(1, 'done')], now)).toMatchObject({
      urgency: null,
      overdue: 0,
      progress: 100,
    })
  })
  it('красный индикатор важнее жёлтого', () => {
    expect(summarize([task(-1), task(1)], now).urgency).toBe('red')
  })
  it('включает границу 48 часов', () => {
    expect(summarize([task(48)], now).urgency).toBe('yellow')
  })
  it('не предупреждает за 48 часов и одну миллисекунду', () => {
    expect(summarize([task(48)], now - 1).urgency).toBeNull()
  })
  it('не считает просроченной задачу в момент дедлайна', () => {
    expect(summarize([task(0)], now)).toMatchObject({ urgency: 'yellow', overdue: 0 })
  })
})
