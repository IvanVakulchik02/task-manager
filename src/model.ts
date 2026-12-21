import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email('Введите корректный email')),
  password: z.string().min(8, 'Минимум 8 символов').max(128, 'Максимум 128 символов'),
})
export const listSchema = z.object({
  title: z.string().trim().min(1, 'Введите название').max(100, 'Максимум 100 символов'),
})
export const taskSchema = listSchema.extend({
  description: z.string().trim().max(4000),
  status: z.enum(['new', 'in_progress', 'done']),
  priority: z.enum(['low', 'medium', 'high']),
  deadline: z.int().min(-62135596800000).max(253402300799999),
})

export type Credentials = z.infer<typeof loginSchema>
export type TaskInput = z.infer<typeof taskSchema>
export type Task = TaskInput & { id: number; listId: number }
export type TaskList = { id: number; title: string; tasks: Task[] }
export type Session = { email: string | null }
