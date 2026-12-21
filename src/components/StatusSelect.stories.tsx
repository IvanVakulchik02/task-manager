import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import { StatusSelect } from './StatusSelect'
import type { Task } from '../model'

function Example({ initial }: { initial: Task['status'] }) {
  const [value, setValue] = useState(initial)
  return <StatusSelect value={value} onChange={setValue} />
}
const meta = { component: Example } satisfies Meta<typeof Example>
export default meta
type Story = StoryObj<typeof meta>
export const Start: Story = {
  args: { initial: 'new' },
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('combobox', { name: 'Статус' })
    await userEvent.selectOptions(field, 'В работе')
    await expect(field).toHaveValue('in_progress')
  },
}
export const Complete: Story = {
  args: { initial: 'in_progress' },
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('combobox', { name: 'Статус' })
    await userEvent.selectOptions(field, 'Готово')
    await expect(field).toHaveValue('done')
  },
}
