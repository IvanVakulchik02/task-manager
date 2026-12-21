import { useState } from 'react'
import { NativeSelect, SimpleGrid, Textarea, TextInput } from '@mantine/core'
import { api } from '../api'
import { taskSchema, type Task } from '../model'
import { Dialog } from './Dialog'
import { StatusSelect } from './StatusSelect'

export const priorities = [
  { value: 'low', label: 'Низкий', color: 'gray' },
  { value: 'medium', label: 'Средний', color: 'blue' },
  { value: 'high', label: 'Высокий', color: 'red' },
]

function toLocalInput(timestamp: number) {
  const date = new Date(timestamp)
  return new Date(timestamp - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

interface Props {
  listId: number
  task?: Task
  onClose: () => void
  onCreate: () => void
}
export function TaskEditor({ listId, task, onClose, onCreate }: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [priority, setPriority] = useState<Task['priority']>(task?.priority ?? 'medium')
  const [status, setStatus] = useState<Task['status']>(task?.status ?? 'new')
  const [deadline, setDeadline] = useState(toLocalInput(task?.deadline ?? Date.now() + 86400000))

  async function save() {
    const timestamp = new Date(deadline).getTime()
    if (!Number.isFinite(timestamp) || toLocalInput(timestamp) !== deadline)
      throw new Error('Проверьте дату и время')
    await api.saveTask(
      listId,
      { title, description, status, priority, deadline: timestamp },
      task?.id,
    )
    if (!task) onCreate()
  }
  return (
    <Dialog
      title={task ? 'Редактирование задачи' : 'Новая задача'}
      confirmText={task ? 'Сохранить' : 'Создать'}
      onClose={onClose}
      onSubmit={save}
    >
      <TextInput
        label="Название"
        data-autofocus
        maxLength={100}
        required
        withAsterisk={false}
        pattern=".*[^ ].*"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Textarea
        label="Описание"
        placeholder="Добавьте подробности"
        maxLength={4000}
        rows={4}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <StatusSelect label="Статус" value={status} onChange={setStatus} />
        <NativeSelect
          label="Приоритет"
          value={priority}
          data={priorities.map(({ value, label }) => ({ value, label }))}
          onChange={(e) => setPriority(taskSchema.shape.priority.parse(e.target.value))}
        />
      </SimpleGrid>
      <TextInput
        type="datetime-local"
        min="0001-01-01T00:00"
        max="9999-12-31T23:59"
        label="Дедлайн"
        required
        withAsterisk={false}
        value={deadline}
        onChange={(e) => setDeadline(e.target.value)}
      />
    </Dialog>
  )
}
