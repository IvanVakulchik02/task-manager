import { useState } from 'react'
import { Link } from 'react-router'
import {
  ActionIcon,
  Badge,
  Button,
  CloseButton,
  Group,
  Menu,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { Clock3, Ellipsis, Folder, Pencil, Plus, Search, Trash2, TriangleAlert } from 'lucide-react'
import { api } from './api'
import type { TaskList } from './model'
import { summarize } from './tasks'
import { Dialog } from './components/Dialog'

type ListDialog = { kind: 'create' } | { kind: 'rename' | 'delete'; list: TaskList }
const counters = [
  ['new', 'Новые'],
  ['in_progress', 'В работе'],
  ['done', 'Готово'],
  ['overdue', 'Просрочено'],
] as const
const palette = ['indigo', 'teal', 'grape', 'blue', 'pink']

function ListCard({
  list,
  now,
  open,
}: {
  list: TaskList
  now: number
  open: (dialog: ListDialog) => void
}) {
  const summary = summarize(list.tasks, now)
  const color = palette[list.id % palette.length]
  return (
    <Paper component="article" withBorder className="list-card" p="lg" radius="lg">
      <Group justify="space-between" wrap="nowrap">
        <ThemeIcon size={42} radius="md" variant="light" color={color}>
          <Folder size={23} />
        </ThemeIcon>
        <Group gap="xs" wrap="nowrap">
          {summary.urgency === 'red' && (
            <Badge variant="light" color="red" leftSection={<TriangleAlert size={13} />}>
              Просрочка
            </Badge>
          )}
          {summary.urgency === 'yellow' && (
            <Badge variant="light" color="yellow" leftSection={<Clock3 size={13} />}>
              До 48 часов
            </Badge>
          )}
          <Menu position="bottom-end" shadow="md" width={188}>
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                className="card-menu"
                aria-label={'Действия со списком ' + list.title}
              >
                <Ellipsis size={20} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<Pencil size={15} />}
                onClick={() => open({ kind: 'rename', list })}
              >
                Переименовать
              </Menu.Item>
              <Menu.Item
                leftSection={<Trash2 size={15} />}
                color="red"
                onClick={() => open({ kind: 'delete', list })}
              >
                Удалить
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
      <Title order={2} size="xl" my="lg">
        <Link className="list-link" to={'/lists/' + list.id}>
          {list.title}
        </Link>
      </Title>
      <Group justify="space-between" gap={4} className="counters">
        {counters.map(([key, label]) => (
          <div key={key}>
            <Text fw={650} size="lg" c={key === 'overdue' && summary.overdue ? 'red' : undefined}>
              {summary[key]}
            </Text>
            <Text size="xs" c="dimmed">
              {label}
            </Text>
          </div>
        ))}
      </Group>
      <Group justify="space-between" mt="lg" mb={7}>
        <Text c="dimmed" size="xs">
          Выполнено {summary.done} из {list.tasks.length}
        </Text>
        <Text size="xs" fw={600}>
          {summary.progress}%
        </Text>
      </Group>
      <Progress
        value={summary.progress}
        aria-label="Прогресс"
        color={summary.progress === 100 ? 'teal' : 'indigo'}
        size="sm"
      />
    </Paper>
  )
}

export function ListsPage({ lists, now }: { lists: TaskList[]; now: number }) {
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<ListDialog | null>(null)
  const [title, setTitle] = useState('')
  const filtered = lists.filter((list) =>
    list.title.toLowerCase().includes(search.trim().toLowerCase()),
  )
  function open(next: ListDialog) {
    setTitle(next.kind === 'rename' ? next.list.title : '')
    setDialog(next)
  }
  const close = () => setDialog(null)
  return (
    <Stack gap="xl">
      <Group justify="space-between">
        <Group gap="sm">
          <Title size="h2">Мои списки</Title>
          <Badge variant="light" size="lg" color="gray">
            {lists.length}
          </Badge>
        </Group>
        <Button leftSection={<Plus size={18} />} onClick={() => open({ kind: 'create' })}>
          Новый список
        </Button>
      </Group>
      <TextInput
        maw={400}
        aria-label="Поиск списков"
        placeholder="Поиск списков"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        leftSection={<Search size={17} />}
        rightSection={
          search && <CloseButton size="sm" aria-label="Очистить" onClick={() => setSearch('')} />
        }
      />
      {filtered.length ? (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          {filtered.map((list) => (
            <ListCard key={list.id} list={list} now={now} open={open} />
          ))}
        </SimpleGrid>
      ) : (
        <Paper withBorder p="xl">
          <Text ta="center" c="dimmed">
            {lists.length
              ? 'Списки не найдены. Попробуйте другой запрос.'
              : 'Создайте первый список, чтобы добавить задачи.'}
          </Text>
        </Paper>
      )}
      {dialog &&
        (dialog.kind === 'delete' ? (
          <Dialog
            title="Удалить список?"
            danger
            confirmText="Удалить"
            onClose={close}
            onSubmit={() => api.deleteList(dialog.list.id)}
          >
            <Text style={{ overflowWrap: 'anywhere' }}>
              Список «{dialog.list.title}» и все его задачи будут удалены без возможности
              восстановления.
            </Text>
          </Dialog>
        ) : (
          <Dialog
            title={dialog.kind === 'create' ? 'Новый список' : 'Переименовать список'}
            confirmText={dialog.kind === 'create' ? 'Создать' : 'Сохранить'}
            onClose={close}
            onSubmit={() =>
              api
                .saveList(title, dialog.kind === 'rename' ? dialog.list.id : undefined)
                .then(() => setSearch(''))
            }
          >
            <TextInput
              data-autofocus
              required
              withAsterisk={false}
              label="Название"
              maxLength={100}
              pattern=".*[^ ].*"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Dialog>
        ))}
    </Stack>
  )
}
