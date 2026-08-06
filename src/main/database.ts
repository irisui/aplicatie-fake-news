import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'

let db: SqlJsDatabase
let dbPath: string

export async function initDatabase(): Promise<void> {
  dbPath = join(app.getPath('userData'), 'fictiune-master-nic.db')

  const SQL = await initSqlJs()

  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA foreign_keys = ON')
  createTables()
  saveDatabase()
}

function saveDatabase(): void {
  const data = db.export()
  const buffer = Buffer.from(data)
  writeFileSync(dbPath, buffer)
}

function createTables(): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      genre TEXT,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS characters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      physical_traits TEXT,
      personality TEXT,
      history TEXT,
      role TEXT,
      notes TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS scenes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chapter_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      word_count INTEGER DEFAULT 0,
      objective TEXT,
      status TEXT DEFAULT 'draft',
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      scene_id INTEGER NOT NULL,
      rating INTEGER,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS corpus_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      content_text TEXT,
      category TEXT DEFAULT 'general',
      imported_at TEXT DEFAULT (datetime('now'))
    )
  `)
}

function queryAll(sql: string, params: unknown[] = []): Record<string, unknown>[] {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)

  const results: Record<string, unknown>[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject()
    results.push(row as Record<string, unknown>)
  }
  stmt.free()
  return results
}

function queryOne(sql: string, params: unknown[] = []): Record<string, unknown> | undefined {
  const results = queryAll(sql, params)
  return results[0]
}

function runSql(sql: string, params: unknown[] = []): void {
  db.run(sql, params)
  saveDatabase()
}

// Projects
export function getAllProjects() {
  return queryAll('SELECT * FROM projects ORDER BY updated_at DESC')
}

export function createProject(title: string, genre: string, description: string) {
  runSql('INSERT INTO projects (title, genre, description) VALUES (?, ?, ?)', [title, genre, description])
  return queryOne('SELECT * FROM projects WHERE id = last_insert_rowid()')
}

export function updateProject(id: number, title: string, genre: string, description: string) {
  runSql("UPDATE projects SET title = ?, genre = ?, description = ?, updated_at = datetime('now') WHERE id = ?", [title, genre, description, id])
  return queryOne('SELECT * FROM projects WHERE id = ?', [id])
}

export function deleteProject(id: number) {
  runSql('DELETE FROM scenes WHERE chapter_id IN (SELECT id FROM chapters WHERE project_id = ?)', [id])
  runSql('DELETE FROM chapters WHERE project_id = ?', [id])
  runSql('DELETE FROM characters WHERE project_id = ?', [id])
  runSql('DELETE FROM projects WHERE id = ?', [id])
}

// Chapters
export function getChaptersByProject(projectId: number) {
  return queryAll('SELECT * FROM chapters WHERE project_id = ? ORDER BY order_index', [projectId])
}

export function createChapter(projectId: number, title: string) {
  const max = queryOne('SELECT COALESCE(MAX(order_index), -1) as max_order FROM chapters WHERE project_id = ?', [projectId])
  const nextOrder = ((max?.max_order as number) ?? -1) + 1
  runSql('INSERT INTO chapters (project_id, title, order_index) VALUES (?, ?, ?)', [projectId, title, nextOrder])
  return queryOne('SELECT * FROM chapters WHERE id = last_insert_rowid()')
}

export function updateChapter(id: number, title: string) {
  runSql('UPDATE chapters SET title = ? WHERE id = ?', [title, id])
  return queryOne('SELECT * FROM chapters WHERE id = ?', [id])
}

export function deleteChapter(id: number) {
  runSql('DELETE FROM scenes WHERE chapter_id = ?', [id])
  runSql('DELETE FROM chapters WHERE id = ?', [id])
}

export function reorderChapters(projectId: number, orderedIds: number[]) {
  orderedIds.forEach((id, index) => {
    db.run('UPDATE chapters SET order_index = ? WHERE id = ? AND project_id = ?', [index, id, projectId])
  })
  saveDatabase()
}

// Scenes
export function getScenesByChapter(chapterId: number) {
  return queryAll('SELECT * FROM scenes WHERE chapter_id = ? ORDER BY order_index', [chapterId])
}

export function createScene(chapterId: number, title: string, objective: string) {
  const max = queryOne('SELECT COALESCE(MAX(order_index), -1) as max_order FROM scenes WHERE chapter_id = ?', [chapterId])
  const nextOrder = ((max?.max_order as number) ?? -1) + 1
  runSql('INSERT INTO scenes (chapter_id, title, objective, order_index) VALUES (?, ?, ?, ?)', [chapterId, title, objective, nextOrder])
  return queryOne('SELECT * FROM scenes WHERE id = last_insert_rowid()')
}

export function updateScene(id: number, data: { title?: string; content?: string; word_count?: number; objective?: string; status?: string }) {
  const fields: string[] = []
  const values: unknown[] = []

  if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title) }
  if (data.content !== undefined) { fields.push('content = ?'); values.push(data.content) }
  if (data.word_count !== undefined) { fields.push('word_count = ?'); values.push(data.word_count) }
  if (data.objective !== undefined) { fields.push('objective = ?'); values.push(data.objective) }
  if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status) }

  if (fields.length === 0) return queryOne('SELECT * FROM scenes WHERE id = ?', [id])

  fields.push("updated_at = datetime('now')")
  values.push(id)

  runSql(`UPDATE scenes SET ${fields.join(', ')} WHERE id = ?`, values)
  return queryOne('SELECT * FROM scenes WHERE id = ?', [id])
}

export function deleteScene(id: number) {
  runSql('DELETE FROM feedback WHERE scene_id = ?', [id])
  runSql('DELETE FROM scenes WHERE id = ?', [id])
}

export function reorderScenes(chapterId: number, orderedIds: number[]) {
  orderedIds.forEach((id, index) => {
    db.run('UPDATE scenes SET order_index = ? WHERE id = ? AND chapter_id = ?', [index, id, chapterId])
  })
  saveDatabase()
}

// Characters
export function getCharactersByProject(projectId: number) {
  return queryAll('SELECT * FROM characters WHERE project_id = ? ORDER BY name', [projectId])
}

export function createCharacter(projectId: number, data: { name: string; physical_traits?: string; personality?: string; history?: string; role?: string; notes?: string }) {
  runSql('INSERT INTO characters (project_id, name, physical_traits, personality, history, role, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [projectId, data.name, data.physical_traits || '', data.personality || '', data.history || '', data.role || '', data.notes || ''])
  return queryOne('SELECT * FROM characters WHERE id = last_insert_rowid()')
}

export function updateCharacter(id: number, data: { name?: string; physical_traits?: string; personality?: string; history?: string; role?: string; notes?: string }) {
  const fields: string[] = []
  const values: unknown[] = []

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name) }
  if (data.physical_traits !== undefined) { fields.push('physical_traits = ?'); values.push(data.physical_traits) }
  if (data.personality !== undefined) { fields.push('personality = ?'); values.push(data.personality) }
  if (data.history !== undefined) { fields.push('history = ?'); values.push(data.history) }
  if (data.role !== undefined) { fields.push('role = ?'); values.push(data.role) }
  if (data.notes !== undefined) { fields.push('notes = ?'); values.push(data.notes) }

  if (fields.length === 0) return queryOne('SELECT * FROM characters WHERE id = ?', [id])

  values.push(id)
  runSql(`UPDATE characters SET ${fields.join(', ')} WHERE id = ?`, values)
  return queryOne('SELECT * FROM characters WHERE id = ?', [id])
}

export function deleteCharacter(id: number) {
  runSql('DELETE FROM characters WHERE id = ?', [id])
}

// Feedback
export function getFeedbackByScene(sceneId: number) {
  return queryAll('SELECT * FROM feedback WHERE scene_id = ? ORDER BY created_at DESC', [sceneId])
}

export function createFeedback(sceneId: number, rating: number, notes: string) {
  runSql('INSERT INTO feedback (scene_id, rating, notes) VALUES (?, ?, ?)', [sceneId, rating, notes])
  return queryOne('SELECT * FROM feedback WHERE id = last_insert_rowid()')
}

// Corpus
export function getAllCorpusDocuments() {
  return queryAll('SELECT id, filename, category, imported_at FROM corpus_documents ORDER BY filename')
}

export function getCorpusDocument(id: number) {
  return queryOne('SELECT * FROM corpus_documents WHERE id = ?', [id])
}

export function upsertCorpusDocument(filename: string, contentText: string, category: string) {
  const existing = queryOne('SELECT id FROM corpus_documents WHERE filename = ?', [filename])
  if (existing) {
    runSql("UPDATE corpus_documents SET content_text = ?, category = ?, imported_at = datetime('now') WHERE filename = ?",
      [contentText, category, filename])
  } else {
    runSql('INSERT INTO corpus_documents (filename, content_text, category) VALUES (?, ?, ?)',
      [filename, contentText, category])
  }
}
