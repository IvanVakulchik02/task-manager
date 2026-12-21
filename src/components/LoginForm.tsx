import { useState } from 'react'
import { Alert, Button, Group, Paper, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react'
import { loginSchema, type Credentials } from '../model'

interface Props {
  onLogin: (credentials: Credentials) => void
  pending: boolean
  error?: string
}

const demo = { email: 'admin@example.com', password: 'Admin123!' }

export function LoginForm({ onLogin, pending, error }: Props) {
  const [fields, setFields] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<Partial<Credentials>>({})

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const result = loginSchema.safeParse(fields)
    if (!result.success) {
      const issues = result.error.flatten().fieldErrors
      setErrors({ email: issues.email?.[0], password: issues.password?.[0] })
      return
    }
    setErrors({})
    onLogin(result.data)
  }

  return (
    <form noValidate onSubmit={submit}>
      <Stack gap="md">
        <TextInput
          size="md"
          label="Email"
          placeholder="you@example.com"
          type="email"
          autoComplete="email"
          leftSection={<Mail size={17} />}
          value={fields.email}
          disabled={pending}
          error={errors.email}
          onChange={(e) => {
            setFields({ ...fields, email: e.target.value })
            setErrors({ ...errors, email: undefined })
          }}
        />
        <PasswordInput
          size="md"
          label="Пароль"
          placeholder="Введите пароль"
          autoComplete="current-password"
          visibilityToggleButtonProps={{ 'aria-label': 'Показать или скрыть пароль' }}
          leftSection={<LockKeyhole size={17} />}
          value={fields.password}
          disabled={pending}
          error={errors.password}
          onChange={(e) => {
            setFields({ ...fields, password: e.target.value })
            setErrors({ ...errors, password: undefined })
          }}
        />
        {error && <Alert color="red">{error}</Alert>}
        <Button
          type="submit"
          size="md"
          mt={4}
          loading={pending}
          rightSection={<ArrowRight size={17} />}
        >
          Войти
        </Button>
        <Paper bg="var(--mantine-color-indigo-light)" p="md" mt="xs">
          <Group justify="space-between" mb={6}>
            <Text fw={600} size="sm">
              Демо-доступ
            </Text>
            <Button
              type="button"
              size="compact-xs"
              variant="white"
              disabled={pending}
              onClick={() => {
                setFields(demo)
                setErrors({})
              }}
            >
              Заполнить
            </Button>
          </Group>
          <Text size="sm" c="dimmed">
            {demo.email} · {demo.password}
          </Text>
        </Paper>
      </Stack>
    </form>
  )
}
