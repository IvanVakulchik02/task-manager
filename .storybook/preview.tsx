import type { Preview } from '@storybook/react'
import { MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'

const preview: Preview = {
  decorators: [
    (Story) => (
      <MantineProvider>
        <div style={{ maxWidth: 400, margin: '48px auto' }}>
          <Story />
        </div>
      </MantineProvider>
    ),
  ],
}
export default preview
