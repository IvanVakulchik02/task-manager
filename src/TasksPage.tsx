import { useState } from 'react'
import { Link } from 'react-router'
import {
  ActionIcon,
  Alert,
  Anchor,
  Badge,
  Button,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Table,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { ArrowLeft, Clock3, Plus, Trash2 } from 'lucide-react'
import { api, useListMutation } from './api'
import type { Task, TaskList } from './model'
import { Dialog } from './components/Dialog'
import { StatusSelect, statuses } from './components/StatusSelect'
import { priorities, TaskEditor } from './components/TaskEditor'
import { sortTasks, urgency } from './tasks'

const formatDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
type TaskDialog = { kind: 'edit'; task?: Task } | { kind: 'delete'; task: Task }

interface RowProps {
  task: Task
  now: number
  open: (dialog: TaskDialog) => void
}
function TaskRow({ task, now, open }: RowProps) {
  const change = useListMutation()
  const priority = priorities.find((option) => option.value === task.priority)!
  const color = urgency(task, now)
  return (
    <Table.Tr>
      <Table.Td>
        <UnstyledButton
          className="task-name"
          td={task.status === 'done' ? 'line-through' : undefined}
          c={task.status === 'done' ? 'dimmed' : undefined}
          onClick={() => open({ kind: 'edit', task })}
        >
          {task.title}
        </UnstyledButton>
        {change.error && <Alert color="red">{change.error.message}</Alert>}
      </Table.Td>
      <Table.Td>
        <StatusSelect
          value={task.status}
          disabled={change.isPending}
          onChange={(status) => change.mutate(() => api.setStatus(task.id, status))}
        />
      </Table.Td>
      <Table.Td>
        <Badge variant="light" color={priority.color}>
          {priority.label}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Group
          gap={6}
          wrap="nowrap"
          c={color ?? 'dimmed'}
          title={color === 'red' ? 'Просрочено' : color ? 'Осталось до 48 часов' : undefined}
        >
          <Clock3 size={15} />
          <Text size="sm" component="time" dateTime={new Date(task.deadline).toISOString()}>
            {formatDate.format(task.deadline)}
          </Text>
        </Group>
      </Table.Td>
      <Table.Td>
        <ActionIcon
          variant="subtle"
          color="red"
          aria-label={'Удалить задачу ' + task.title}
          onClick={() => open({ kind: 'delete', task })}
        >
          <Trash2 size={16} />
        </ActionIcon>
      </Table.Td>
    </Table.Tr>
  )
}

export function TasksPage({ list, now }: { list: TaskList; now: number }) {
  const [filter, setFilter] = useState('all')
  const [dialog, setDialog] = useState<TaskDialog | null>(null)
  const close = () => setDialog(null)
  const visible = sortTasks(
    list.tasks.filter((task) => filter === 'all' || task.status === filter),
    now,
  )
  return (
    <Stack gap="xl">
      <Anchor component={Link} to="/lists" size="sm" w="fit-content">
        <Group gap={6}>
          <ArrowLeft size={16} />
          Все списки
        </Group>
      </Anchor>
      <Group justify="space-between">
        <Title size="h2">{list.title}</Title>
        <Button leftSection={<Plus size={18} />} onClick={() => setDialog({ kind: 'edit' })}>
          Новая задача
        </Button>
      </Group>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          Задачи · {visible.length} из {list.tasks.length}
        </Text>
        <NativeSelect
          aria-label="Фильтр по статусу"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          data={[{ value: 'all', label: 'Все статусы' }, ...statuses]}
        />
      </Group>
      <Paper radius="lg" withBorder className="tasks">
        {visible.length ? (
          <Table verticalSpacing="md" horizontalSpacing="lg" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Название</Table.Th>
                <Table.Th w={192}>Статус</Table.Th>
                <Table.Th w={145}>Приоритет</Table.Th>
                <Table.Th w={234}>Дедлайн</Table.Th>
                <Table.Th w={60} aria-label="Действия" />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((task) => (
                <TaskRow key={task.id} task={task} open={setDialog} now={now} />
              ))}
            </Table.Tbody>
          </Table>
        ) : (
          <Text ta="center" p="xl" c="dimmed">
            {list.tasks.length ? 'Нет задач с таким статусом' : 'В списке пока нет задач'}
          </Text>
        )}
      </Paper>
      {dialog?.kind === 'edit' && (
        <TaskEditor
          task={dialog.task}
          listId={list.id}
          onClose={close}
          onCreate={() => setFilter('all')}
        />
      )}
      {dialog?.kind === 'delete' && (
        <Dialog
          title="Удалить задачу?"
          danger
          confirmText="Удалить"
          onClose={close}
          onSubmit={() => api.deleteTask(dialog.task.id)}
        >
          <Text style={{ overflowWrap: 'anywhere' }}>
            Задача «{dialog.task.title}» будет удалена без возможности восстановления.
          </Text>
        </Dialog>
      )}
    </Stack>
  )
}
