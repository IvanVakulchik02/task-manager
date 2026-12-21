import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useListMutation } from '../api'

interface Props {
  title: string
  onClose: () => void
  onSubmit: () => Promise<unknown>
  confirmText: string
  danger?: boolean
  children: React.ReactNode
}
export function Dialog({ title, onClose, onSubmit, confirmText, danger, children }: Props) {
  const save = useListMutation(onClose)
  return (
    <Modal
      opened
      centered
      onClose={() => {
        if (!save.isPending) onClose()
      }}
      title={
        <Text fw={650} size="lg">
          {title}
        </Text>
      }
      closeButtonProps={{ 'aria-label': 'Закрыть' }}
      radius="lg"
      padding="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!save.isPending) save.mutate(onSubmit)
        }}
      >
        <Stack>
          {children}
          {save.error && <Alert color="red">{save.error.message}</Alert>}
          <Group justify="flex-end" mt="sm">
            <Button type="button" variant="default" disabled={save.isPending} onClick={onClose}>
              Отмена
            </Button>
            <Button loading={save.isPending} color={danger ? 'red' : undefined} type="submit">
              {confirmText}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
