import { QueryClient, useMutation } from '@tanstack/react-query'
import type { Credentials, Session, Task, TaskInput, TaskList } from './model'

export const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10000 } },
})

async function request<T = void>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const response = await fetch('/api' + path, {
    method,
    headers: payload ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    if (response.status === 401 && path !== '/session') {
      client.setQueryData(['session'], { email: null })
      client.removeQueries({ queryKey: ['lists'] })
    }
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'Не удалось выполнить запрос')
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

export const api = {
  session: () => request<Session>('/session'),
  login: (credentials: Credentials) => request<Session>('/session', 'POST', credentials),
  logout: () => request('/session', 'DELETE'),
  lists: () => request<TaskList[]>('/lists'),
  saveList: (title: string, id?: number) =>
    id === undefined
      ? request<{ id: number }>('/lists', 'POST', { title })
      : request('/lists/' + id, 'PUT', { title }),
  deleteList: (id: number) => request('/lists/' + id, 'DELETE'),
  saveTask: (listId: number, task: TaskInput, id?: number) =>
    id === undefined
      ? request<{ id: number }>(`/lists/${listId}/tasks`, 'POST', task)
      : request('/tasks/' + id, 'PUT', task),
  setStatus: (id: number, status: Task['status']) => request('/tasks/' + id, 'PATCH', { status }),
  deleteTask: (id: number) => request('/tasks/' + id, 'DELETE'),
}

export function useListMutation(onSaved?: () => void) {
  return useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['lists'] })
      onSaved?.()
    },
  })
}
