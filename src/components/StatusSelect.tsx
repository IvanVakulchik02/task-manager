import { NativeSelect } from '@mantine/core'
import { Circle, CircleCheck, CircleDashed } from 'lucide-react'
import type { Task } from '../model'
import { taskSchema } from '../model'

export const statuses = [
  { value: 'new', label: 'Новая' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'done', label: 'Готово' },
]
const icons = { new: Circle, in_progress: CircleDashed, done: CircleCheck }
const colors = { new: 'gray', in_progress: 'blue', done: 'teal' }

interface Props {
  value: Task['status']
  onChange: (value: Task['status']) => void
  disabled?: boolean
  label?: string
}
export function StatusSelect({ value, onChange, disabled, label }: Props) {
  const Icon = icons[value]
  return (
    <NativeSelect
      aria-label="Статус"
      label={label}
      data={statuses}
      disabled={disabled}
      value={value}
      leftSection={<Icon size={16} color={`var(--mantine-color-${colors[value]}-6)`} />}
      onChange={(e) => onChange(taskSchema.shape.status.parse(e.currentTarget.value))}
    />
  )
}
