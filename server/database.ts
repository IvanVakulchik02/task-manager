import type { DatabaseSync } from 'node:sqlite'
import type { Task, TaskInput, TaskList } from '../src/model.ts'

export function createStore(db: DatabaseSync) {
  const fresh = !db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'lists'").get()
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS lists (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, listId INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
      title TEXT NOT NULL, description TEXT NOT NULL, status TEXT NOT NULL, priority TEXT NOT NULL, deadline INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
  `)

  function addList(title: string) {
    return Number(db.prepare('INSERT INTO lists(title) VALUES (?)').run(title).lastInsertRowid)
  }
  function addTask(listId: number, task: TaskInput) {
    const result = db
      .prepare(
        `INSERT INTO tasks(listId,title,description,status,priority,deadline)
      VALUES (?, $title, $description, $status, $priority, $deadline)`,
      )
      .run({ ...task }, listId)
    return Number(result.lastInsertRowid)
  }
  function readLists() {
    const lists = new Map<number, TaskList>()
    for (const row of db.prepare('SELECT * FROM lists ORDER BY id DESC').all()) {
      const id = Number(row.id)
      lists.set(id, { id, title: String(row.title), tasks: [] })
    }
    for (const row of db.prepare('SELECT * FROM tasks ORDER BY id').all()) {
      const task = row as unknown as Task
      lists.get(task.listId)!.tasks.push(task)
    }
    return [...lists.values()]
  }
  if (fresh) {
    const now = Math.floor(Date.now() / 60000) * 60000
    function seed(
      title: string,
      tasks: [string, Task['status'], Task['priority'], number, string?][],
    ) {
      const id = addList(title)
      for (const [name, status, priority, hours, description = ''] of tasks) {
        addTask(id, { title: name, description, status, priority, deadline: now + hours * 3600000 })
      }
    }
    seed('Личные дела', [
      ['Записаться на тренировку', 'new', 'low', 108],
      ['Продлить абонемент', 'done', 'medium', -48],
      ['Выбрать маршрут на выходные', 'in_progress', 'low', 96],
    ])
    seed('Контент-план', [
      [
        'Подготовить пост о релизе',
        'in_progress',
        'high',
        24,
        'Добавить скриншоты и ссылку на обновление.',
      ],
      ['Собрать вопросы подписчиков', 'new', 'medium', 72],
      ['Согласовать рубрики', 'done', 'medium', -12],
      ['Подготовить обложки', 'done', 'low', 3],
    ])
    seed('Запуск сайта', [
      [
        'Проверить мобильную версию',
        'in_progress',
        'high',
        -6,
        'Проверить меню, форму обратной связи и таблицу тарифов на узких экранах.',
      ],
      ['Настроить аналитику', 'new', 'medium', 20],
      ['Обновить тексты на главной', 'new', 'high', 20],
      ['Подключить домен', 'done', 'high', -24],
      ['Согласовать макеты', 'done', 'medium', -72],
      ['Настроить уведомления', 'in_progress', 'low', 90],
    ])
  }
  return { addList, addTask, readLists }
}
