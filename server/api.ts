import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import express, { type ErrorRequestHandler, type Response } from 'express'
import { z } from 'zod'
import { listSchema, loginSchema, taskSchema } from '../src/model.ts'
import { createStore } from './database.ts'

const email = 'admin@example.com'
const lifetime = 24 * 60 * 60 * 1000
const id = z.coerce.number().int().positive()
const statusSchema = taskSchema.pick({ status: true })

function changed(res: Response, count: number | bigint) {
  if (count) res.sendStatus(204)
  else res.status(404).json({ message: 'Запись не найдена' })
}

export function createApi(db: DatabaseSync) {
  const store = createStore(db)
  const app = express()
  const api = express.Router()
  app.use('/api', api)
  api.use(express.json())
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const token = req.headers.cookie?.match(/(?:^|;\s*)session=([^;]+)/)?.[1] ?? ''
    const session = db
      .prepare('SELECT 1 FROM sessions WHERE token=? AND expires>?')
      .get(token, Date.now())
    res.locals.token = token
    res.locals.email = session ? email : null
    next()
  })
  api.get('/session', (_, res) => {
    res.json({ email: res.locals.email })
  })
  api.post('/session', (req, res) => {
    const user = loginSchema.parse(req.body)
    if (user.email.toLowerCase() !== email || user.password !== 'Admin123!') {
      res.status(401).json({ message: 'Неверный email или пароль' })
      return
    }
    const token = randomUUID()
    db.prepare('DELETE FROM sessions WHERE expires <= ? OR token = ?').run(
      Date.now(),
      res.locals.token,
    )
    db.prepare('INSERT INTO sessions VALUES (?,?)').run(token, Date.now() + lifetime)
    res
      .cookie('session', token, {
        maxAge: lifetime,
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure,
      })
      .json({ email })
  })
  api.delete('/session', (_, res) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(res.locals.token)
    res.clearCookie('session').sendStatus(204)
  })
  api.use((_, res, next) => {
    if (!res.locals.email) res.status(401).json({ message: 'Войдите снова' })
    else next()
  })
  api.get('/lists', (_, res) => {
    res.json(store.readLists())
  })
  api.post('/lists', (req, res) => {
    const { title } = listSchema.parse(req.body)
    res.status(201).json({ id: store.addList(title) })
  })
  api.put('/lists/:id', (req, res) => {
    const { title } = listSchema.parse(req.body)
    changed(
      res,
      db.prepare('UPDATE lists SET title=? WHERE id=?').run(title, id.parse(req.params.id)).changes,
    )
  })
  api.delete('/lists/:id', (req, res) => {
    changed(res, db.prepare('DELETE FROM lists WHERE id=?').run(id.parse(req.params.id)).changes)
  })
  api.post('/lists/:id/tasks', (req, res) => {
    const listId = id.parse(req.params.id)
    const data = taskSchema.parse(req.body)
    if (!db.prepare('SELECT 1 FROM lists WHERE id=?').get(listId)) {
      res.status(404).json({ message: 'Список не найден' })
      return
    }
    res.status(201).json({ id: store.addTask(listId, data) })
  })
  api.put('/tasks/:id', (req, res) => {
    const data = taskSchema.parse(req.body)
    const result = db
      .prepare(
        `UPDATE tasks SET title=$title,description=$description,status=$status,
      priority=$priority,deadline=$deadline WHERE id=$id`,
      )
      .run({ ...data, id: id.parse(req.params.id) })
    changed(res, result.changes)
  })
  api.patch('/tasks/:id', (req, res) => {
    const { status } = statusSchema.parse(req.body)
    changed(
      res,
      db.prepare('UPDATE tasks SET status=? WHERE id=?').run(status, id.parse(req.params.id))
        .changes,
    )
  })
  api.delete('/tasks/:id', (req, res) => {
    changed(res, db.prepare('DELETE FROM tasks WHERE id=?').run(id.parse(req.params.id)).changes)
  })
  api.use((_, res) => {
    res.status(404).json({ message: 'Маршрут не найден' })
  })
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      res.status(400).json({ message: 'Проверьте введённые данные' })
    } else {
      console.error(error)
      res.status(500).json({ message: 'Ошибка сервера' })
    }
  }
  api.use(errors)
  return app
}
