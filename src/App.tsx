import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useParams } from 'react-router'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  ActionIcon,
  Alert,
  Button,
  Center,
  Container,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
  useMantineColorScheme,
} from '@mantine/core'
import { ListChecks, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { api, client } from './api'
import { LoginForm } from './components/LoginForm'
import { ListsPage } from './ListsPage'
import { TasksPage } from './TasksPage'

const themes = [
  ['light', 'Светлая тема', Sun],
  ['dark', 'Тёмная тема', Moon],
  ['auto', 'Системная тема', Monitor],
] as const

function Header({ email }: { email?: string | null }) {
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      client.setQueryData(['session'], { email: null })
      client.removeQueries({ queryKey: ['lists'] })
    },
  })
  return (
    <header>
      <Container size="lg">
        <Group h={72} justify="space-between" wrap="nowrap">
          <Link to="/lists" className="brand">
            <span>
              <ListChecks size={23} />
            </span>
            Планер
          </Link>
          <Group gap="sm" wrap="nowrap">
            <Group gap={2} className="themes" wrap="nowrap">
              {themes.map(([value, label, Icon]) => (
                <ActionIcon
                  key={value}
                  title={label}
                  aria-label={label}
                  aria-pressed={value === colorScheme}
                  variant={value === colorScheme ? 'filled' : 'subtle'}
                  color={value === colorScheme ? 'indigo' : 'gray'}
                  onClick={() => setColorScheme(value)}
                >
                  <Icon size={16} />
                </ActionIcon>
              ))}
            </Group>
            {email && (
              <>
                <Text size="sm" visibleFrom="sm" c="dimmed" ml="xs">
                  {email}
                </Text>
                <ActionIcon
                  aria-label="Выйти"
                  title="Выйти"
                  variant="subtle"
                  color="gray"
                  loading={logout.isPending}
                  onClick={() => logout.mutate()}
                >
                  <LogOut size={18} />
                </ActionIcon>
              </>
            )}
          </Group>
        </Group>
        {logout.error && <Alert color="red">{logout.error.message}</Alert>}
      </Container>
    </header>
  )
}

function Login() {
  const login = useMutation({
    mutationFn: api.login,
    onSuccess: (session) => {
      client.setQueryData(['session'], session)
    },
  })
  return (
    <Center component="main" className="login">
      <Paper withBorder p={{ base: 'lg', xs: 34 }} radius="xl" w="100%" maw={426} shadow="xs">
        <Title order={1} size={28} mb={5}>
          Вход в Планер
        </Title>
        <Text c="dimmed" size="sm" mb="lg">
          Войдите, чтобы открыть свои списки задач.
        </Text>
        <LoginForm onLogin={login.mutate} pending={login.isPending} error={login.error?.message} />
      </Paper>
    </Center>
  )
}

function Workspace() {
  const { id } = useParams()
  const { data, error, refetch } = useQuery({ queryKey: ['lists'], queryFn: api.lists })
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])
  if (error) return <Failure retry={refetch} />
  if (!data) return <Loading />
  if (!id) return <ListsPage lists={data} now={now} />
  const list = data.find((item) => String(item.id) === id)
  return list ? (
    <TasksPage key={id} list={list} now={now} />
  ) : (
    <Stack align="center">
      <Title order={2}>Список не найден</Title>
      <Button component={Link} to="/lists">
        Все списки
      </Button>
    </Stack>
  )
}

function Loading() {
  return (
    <Center h="50vh">
      <Loader aria-label="Загрузка" />
    </Center>
  )
}
function Failure({ retry }: { retry: () => void }) {
  return (
    <Stack align="center" my="xl">
      <Alert color="red">Не удалось загрузить данные</Alert>
      <Button variant="light" onClick={retry}>
        Повторить
      </Button>
    </Stack>
  )
}

export function App() {
  const { data, error, refetch } = useQuery({ queryKey: ['session'], queryFn: api.session })
  if (!data) return error ? <Failure retry={refetch} /> : <Loading />
  return (
    <>
      <Header email={data.email} />
      {!data.email ? (
        <Login />
      ) : (
        <Container component="main" size="lg" py={{ base: 'xl', sm: 48 }}>
          <Routes>
            <Route path="/lists/:id?" element={<Workspace />} />
            <Route path="*" element={<Navigate to="/lists" replace />} />
          </Routes>
        </Container>
      )}
    </>
  )
}
