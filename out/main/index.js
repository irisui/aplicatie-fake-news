"use strict";
const electron = require("electron");
const path = require("path");
const initSqlJs = require("sql.js");
const fs = require("fs");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");
let db;
let dbPath;
async function initDatabase() {
  dbPath = path.join(electron.app.getPath("userData"), "fictiune-master-nic.db");
  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  db.run("PRAGMA foreign_keys = ON");
  createTables();
  saveDatabase();
}
function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}
function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      genre TEXT,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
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
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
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
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      scene_id INTEGER NOT NULL,
      rating INTEGER,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS corpus_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      content_text TEXT,
      category TEXT DEFAULT 'general',
      imported_at TEXT DEFAULT (datetime('now'))
    )
  `);
}
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row);
  }
  stmt.free();
  return results;
}
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results[0];
}
function runSql(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
}
function getAllProjects() {
  return queryAll("SELECT * FROM projects ORDER BY updated_at DESC");
}
function createProject(title, genre, description) {
  runSql("INSERT INTO projects (title, genre, description) VALUES (?, ?, ?)", [title, genre, description]);
  return queryOne("SELECT * FROM projects WHERE id = last_insert_rowid()");
}
function updateProject(id, title, genre, description) {
  runSql("UPDATE projects SET title = ?, genre = ?, description = ?, updated_at = datetime('now') WHERE id = ?", [title, genre, description, id]);
  return queryOne("SELECT * FROM projects WHERE id = ?", [id]);
}
function deleteProject(id) {
  runSql("DELETE FROM scenes WHERE chapter_id IN (SELECT id FROM chapters WHERE project_id = ?)", [id]);
  runSql("DELETE FROM chapters WHERE project_id = ?", [id]);
  runSql("DELETE FROM characters WHERE project_id = ?", [id]);
  runSql("DELETE FROM projects WHERE id = ?", [id]);
}
function getChaptersByProject(projectId) {
  return queryAll("SELECT * FROM chapters WHERE project_id = ? ORDER BY order_index", [projectId]);
}
function createChapter(projectId, title) {
  const max = queryOne("SELECT COALESCE(MAX(order_index), -1) as max_order FROM chapters WHERE project_id = ?", [projectId]);
  const nextOrder = (max?.max_order ?? -1) + 1;
  runSql("INSERT INTO chapters (project_id, title, order_index) VALUES (?, ?, ?)", [projectId, title, nextOrder]);
  return queryOne("SELECT * FROM chapters WHERE id = last_insert_rowid()");
}
function updateChapter(id, title) {
  runSql("UPDATE chapters SET title = ? WHERE id = ?", [title, id]);
  return queryOne("SELECT * FROM chapters WHERE id = ?", [id]);
}
function deleteChapter(id) {
  runSql("DELETE FROM scenes WHERE chapter_id = ?", [id]);
  runSql("DELETE FROM chapters WHERE id = ?", [id]);
}
function reorderChapters(projectId, orderedIds) {
  orderedIds.forEach((id, index) => {
    db.run("UPDATE chapters SET order_index = ? WHERE id = ? AND project_id = ?", [index, id, projectId]);
  });
  saveDatabase();
}
function getScenesByChapter(chapterId) {
  return queryAll("SELECT * FROM scenes WHERE chapter_id = ? ORDER BY order_index", [chapterId]);
}
function createScene(chapterId, title, objective) {
  const max = queryOne("SELECT COALESCE(MAX(order_index), -1) as max_order FROM scenes WHERE chapter_id = ?", [chapterId]);
  const nextOrder = (max?.max_order ?? -1) + 1;
  runSql("INSERT INTO scenes (chapter_id, title, objective, order_index) VALUES (?, ?, ?, ?)", [chapterId, title, objective, nextOrder]);
  return queryOne("SELECT * FROM scenes WHERE id = last_insert_rowid()");
}
function updateScene(id, data) {
  const fields = [];
  const values = [];
  if (data.title !== void 0) {
    fields.push("title = ?");
    values.push(data.title);
  }
  if (data.content !== void 0) {
    fields.push("content = ?");
    values.push(data.content);
  }
  if (data.word_count !== void 0) {
    fields.push("word_count = ?");
    values.push(data.word_count);
  }
  if (data.objective !== void 0) {
    fields.push("objective = ?");
    values.push(data.objective);
  }
  if (data.status !== void 0) {
    fields.push("status = ?");
    values.push(data.status);
  }
  if (fields.length === 0) return queryOne("SELECT * FROM scenes WHERE id = ?", [id]);
  fields.push("updated_at = datetime('now')");
  values.push(id);
  runSql(`UPDATE scenes SET ${fields.join(", ")} WHERE id = ?`, values);
  return queryOne("SELECT * FROM scenes WHERE id = ?", [id]);
}
function deleteScene(id) {
  runSql("DELETE FROM feedback WHERE scene_id = ?", [id]);
  runSql("DELETE FROM scenes WHERE id = ?", [id]);
}
function reorderScenes(chapterId, orderedIds) {
  orderedIds.forEach((id, index) => {
    db.run("UPDATE scenes SET order_index = ? WHERE id = ? AND chapter_id = ?", [index, id, chapterId]);
  });
  saveDatabase();
}
function getCharactersByProject(projectId) {
  return queryAll("SELECT * FROM characters WHERE project_id = ? ORDER BY name", [projectId]);
}
function createCharacter(projectId, data) {
  runSql(
    "INSERT INTO characters (project_id, name, physical_traits, personality, history, role, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [projectId, data.name, data.physical_traits || "", data.personality || "", data.history || "", data.role || "", data.notes || ""]
  );
  return queryOne("SELECT * FROM characters WHERE id = last_insert_rowid()");
}
function updateCharacter(id, data) {
  const fields = [];
  const values = [];
  if (data.name !== void 0) {
    fields.push("name = ?");
    values.push(data.name);
  }
  if (data.physical_traits !== void 0) {
    fields.push("physical_traits = ?");
    values.push(data.physical_traits);
  }
  if (data.personality !== void 0) {
    fields.push("personality = ?");
    values.push(data.personality);
  }
  if (data.history !== void 0) {
    fields.push("history = ?");
    values.push(data.history);
  }
  if (data.role !== void 0) {
    fields.push("role = ?");
    values.push(data.role);
  }
  if (data.notes !== void 0) {
    fields.push("notes = ?");
    values.push(data.notes);
  }
  if (fields.length === 0) return queryOne("SELECT * FROM characters WHERE id = ?", [id]);
  values.push(id);
  runSql(`UPDATE characters SET ${fields.join(", ")} WHERE id = ?`, values);
  return queryOne("SELECT * FROM characters WHERE id = ?", [id]);
}
function deleteCharacter(id) {
  runSql("DELETE FROM characters WHERE id = ?", [id]);
}
function getFeedbackByScene(sceneId) {
  return queryAll("SELECT * FROM feedback WHERE scene_id = ? ORDER BY created_at DESC", [sceneId]);
}
function createFeedback(sceneId, rating, notes) {
  runSql("INSERT INTO feedback (scene_id, rating, notes) VALUES (?, ?, ?)", [sceneId, rating, notes]);
  return queryOne("SELECT * FROM feedback WHERE id = last_insert_rowid()");
}
function getAllCorpusDocuments() {
  return queryAll("SELECT id, filename, category, imported_at FROM corpus_documents ORDER BY filename");
}
function getCorpusDocument(id) {
  return queryOne("SELECT * FROM corpus_documents WHERE id = ?", [id]);
}
function upsertCorpusDocument(filename, contentText, category) {
  const existing = queryOne("SELECT id FROM corpus_documents WHERE filename = ?", [filename]);
  if (existing) {
    runSql(
      "UPDATE corpus_documents SET content_text = ?, category = ?, imported_at = datetime('now') WHERE filename = ?",
      [contentText, category, filename]
    );
  } else {
    runSql(
      "INSERT INTO corpus_documents (filename, content_text, category) VALUES (?, ?, ?)",
      [filename, contentText, category]
    );
  }
}
function categorizeByFilename(filename) {
  const lower = filename.toLowerCase();
  if (lower.includes("dialog")) return "Dialog";
  if (lower.includes("scen")) return "Structura scenei";
  if (lower.includes("personaj") || lower.includes("fisa")) return "Personaje";
  if (lower.includes("storytelling") || lower.includes("story")) return "Storytelling";
  if (lower.includes("proza") || lower.includes("scurt")) return "Proza scurta";
  if (lower.includes("manual") || lower.includes("creativ")) return "Scriere creativa";
  if (lower.includes("verificare") || lower.includes("revis")) return "Revizuire";
  if (lower.includes("sfat") || lower.includes("principi")) return "Sfaturi";
  return "General";
}
async function extractDocx(filePath) {
  const buffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}
async function extractPdf(filePath) {
  const buffer = fs.readFileSync(filePath);
  const result = await pdfParse(buffer);
  return result.text;
}
async function importCorpusFromFolder(folderPath) {
  const result = { imported: 0, skipped: 0, errors: [] };
  let files;
  try {
    files = fs.readdirSync(folderPath);
  } catch {
    result.errors.push(`Nu pot accesa folderul: ${folderPath}`);
    return result;
  }
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (ext !== ".docx" && ext !== ".pdf") {
      result.skipped++;
      continue;
    }
    if (file.startsWith("~$")) {
      result.skipped++;
      continue;
    }
    const filePath = path.join(folderPath, file);
    const category = categorizeByFilename(file);
    try {
      let text = "";
      if (ext === ".docx") {
        text = await extractDocx(filePath);
      } else if (ext === ".pdf") {
        text = await extractPdf(filePath);
      }
      if (text.trim()) {
        upsertCorpusDocument(path.basename(file), text, category);
        result.imported++;
      } else {
        result.skipped++;
      }
    } catch (err) {
      result.errors.push(`Eroare la ${file}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return result;
}
function registerIpcHandlers() {
  electron.ipcMain.handle("get-projects", () => getAllProjects());
  electron.ipcMain.handle("create-project", (_, title, genre, description) => createProject(title, genre, description));
  electron.ipcMain.handle("update-project", (_, id, title, genre, description) => updateProject(id, title, genre, description));
  electron.ipcMain.handle("delete-project", (_, id) => deleteProject(id));
  electron.ipcMain.handle("get-chapters", (_, projectId) => getChaptersByProject(projectId));
  electron.ipcMain.handle("create-chapter", (_, projectId, title) => createChapter(projectId, title));
  electron.ipcMain.handle("update-chapter", (_, id, title) => updateChapter(id, title));
  electron.ipcMain.handle("delete-chapter", (_, id) => deleteChapter(id));
  electron.ipcMain.handle("reorder-chapters", (_, projectId, orderedIds) => reorderChapters(projectId, orderedIds));
  electron.ipcMain.handle("get-scenes", (_, chapterId) => getScenesByChapter(chapterId));
  electron.ipcMain.handle("create-scene", (_, chapterId, title, objective) => createScene(chapterId, title, objective));
  electron.ipcMain.handle("update-scene", (_, id, data) => updateScene(id, data));
  electron.ipcMain.handle("delete-scene", (_, id) => deleteScene(id));
  electron.ipcMain.handle("reorder-scenes", (_, chapterId, orderedIds) => reorderScenes(chapterId, orderedIds));
  electron.ipcMain.handle("get-characters", (_, projectId) => getCharactersByProject(projectId));
  electron.ipcMain.handle("create-character", (_, projectId, data) => createCharacter(projectId, data));
  electron.ipcMain.handle("update-character", (_, id, data) => updateCharacter(id, data));
  electron.ipcMain.handle("delete-character", (_, id) => deleteCharacter(id));
  electron.ipcMain.handle("get-feedback", (_, sceneId) => getFeedbackByScene(sceneId));
  electron.ipcMain.handle("create-feedback", (_, sceneId, rating, notes) => createFeedback(sceneId, rating, notes));
  electron.ipcMain.handle("get-corpus-documents", () => getAllCorpusDocuments());
  electron.ipcMain.handle("get-corpus-document", (_, id) => getCorpusDocument(id));
  electron.ipcMain.handle("import-corpus", (_, folderPath) => importCorpusFromFolder(folderPath));
  electron.ipcMain.handle("select-folder", async () => {
    const result = await electron.dialog.showOpenDialog({
      properties: ["openDirectory"],
      title: "Selecteaza folderul cu documente"
    });
    return result.canceled ? null : result.filePaths[0];
  });
}
function createWindow() {
  const mainWindow = new electron.BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1e3,
    minHeight: 700,
    title: "Fictiune Master Nic",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      sandbox: false
    }
  });
  if (!electron.app.isPackaged && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
}
electron.app.whenReady().then(async () => {
  await initDatabase();
  registerIpcHandlers();
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
