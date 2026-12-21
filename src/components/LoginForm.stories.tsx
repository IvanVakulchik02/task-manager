import type { Meta, StoryObj } from '@storybook/react'
import { expect, fn, userEvent, within } from '@storybook/test'
import { LoginForm } from './LoginForm'

const meta = {
  component: LoginForm,
  args: { onLogin: fn(), pending: false },
} satisfies Meta<typeof LoginForm>
export default meta
type Story = StoryObj<typeof meta>

export const Submit: Story = {
  play: async ({ canvasElement, args }) => {
    const screen = within(canvasElement)
    await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com')
    await userEvent.type(screen.getByLabelText('Пароль'), 'Admin123!')
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }))
    await expect(args.onLogin).toHaveBeenCalledWith({
      email: 'admin@example.com',
      password: 'Admin123!',
    })
  },
}
export const Empty: Story = {
  play: async ({ canvasElement, args }) => {
    const screen = within(canvasElement)
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }))
    await expect(screen.getByText('Введите корректный email')).toBeVisible()
    await expect(screen.getByText('Минимум 8 символов')).toBeVisible()
    await expect(args.onLogin).not.toHaveBeenCalled()
  },
}
export const InvalidEmail: Story = {
  play: async ({ canvasElement, args }) => {
    const screen = within(canvasElement)
    await userEvent.type(screen.getByLabelText('Email'), 'bad@')
    await userEvent.type(screen.getByLabelText('Пароль'), 'Admin123!{enter}')
    await expect(screen.getByText('Введите корректный email')).toBeVisible()
    await expect(args.onLogin).not.toHaveBeenCalled()
  },
}
export const Demo: Story = {
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement)
    await userEvent.click(screen.getByRole('button', { name: 'Заполнить' }))
    await expect(screen.getByLabelText('Email')).toHaveValue('admin@example.com')
    await expect(screen.getByLabelText('Пароль')).toHaveValue('Admin123!')
  },
}
export const Pending: Story = {
  args: { pending: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Войти' })).toBeDisabled()
  },
}
