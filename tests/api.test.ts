import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { DatabaseSync } from 'node:sqlite'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApi } from '../server/api'
import type { TaskList } from '../src/model'

const db = new DatabaseSync(':memory:')
const server = createApi(db).listen(0, '127.0.0.1')
beforeAll(async () => {
  if (!server.listening) await once(server, 'listening')
})
afterAll(() => {
  server.close()
  db.close()
})
const credentials = { email: 'admin@example.com', password: 'Admin123!' }
function request(path: string, method = 'GET', body?: unknown, cookie = '') {
  const { port } = server.address() as AddressInfo
  return fetch('http://127.0.0.1:' + port + '/api' + path, {
    method,
    headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
async function signIn() {
  const res = await request('/session', 'POST', credentials)
  expect(res.status).toBe(200)
  return res.headers.get('set-cookie')!.split(';')[0]
}

it('защищает чтение и запись без авторизации', async () => {
  expect((await request('/lists')).status).toBe(401)
  expect((await request('/lists', 'POST', { title: 'Тест' })).status).toBe(401)
  expect(
    (await request('/session', 'POST', { ...credentials, password: 'Incorrect' })).status,
  ).toBe(401)
})
it('отзывает сессию при выходе', async () => {
  const cookie = await signIn()
  expect(await (await request('/session', 'GET', undefined, cookie)).json()).toEqual({
    email: credentials.email,
  })
  await request('/session', 'DELETE', undefined, cookie)
  expect((await request('/lists', 'GET', undefined, cookie)).status).toBe(401)
})
it('отклоняет пустые названия и невалидные задачи', async () => {
  const cookie = await signIn()
  expect((await request('/lists', 'POST', { title: ' ' }, cookie)).status).toBe(400)
  expect((await request('/lists/1/tasks', 'POST', { title: 'Без даты' }, cookie)).status).toBe(400)
})
it('сохраняет изменения и удаляет задачи вместе со списком', async () => {
  const cookie = await signIn()
  const call = (path: string, method?: string, body?: unknown) =>
    request(path, method, body, cookie)
  const read = async (): Promise<TaskList[]> => (await call('/lists')).json()
  const { id } = await (await call('/lists', 'POST', { title: 'Первый' })).json()
  const url = '/lists/' + id
  await call(url, 'PUT', { title: 'Второй' })
  const data = {
    title: 'Задача',
    status: 'new',
    deadline: 1893456000000,
    description: 'Детали',
    priority: 'low',
  }
  const task = await (await call(url + '/tasks', 'POST', data)).json()
  await call('/tasks/' + task.id, 'PATCH', { status: 'done' })
  expect((await read()).find((list) => list.id === id)).toEqual({
    id,
    title: 'Второй',
    tasks: [{ ...data, listId: id, id: task.id, status: 'done' }],
  })
  await call(url, 'DELETE')
  expect((await read()).some((list) => list.id === id)).toBe(false)
  expect((await call('/tasks/' + task.id, 'DELETE')).status).toBe(404)
})
