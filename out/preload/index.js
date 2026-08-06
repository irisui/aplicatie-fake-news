"use strict";
const electron = require("electron");
const api = {
  // Projects
  getProjects: () => electron.ipcRenderer.invoke("get-projects"),
  createProject: (title, genre, description) => electron.ipcRenderer.invoke("create-project", title, genre, description),
  updateProject: (id, title, genre, description) => electron.ipcRenderer.invoke("update-project", id, title, genre, description),
  deleteProject: (id) => electron.ipcRenderer.invoke("delete-project", id),
  // Chapters
  getChapters: (projectId) => electron.ipcRenderer.invoke("get-chapters", projectId),
  createChapter: (projectId, title) => electron.ipcRenderer.invoke("create-chapter", projectId, title),
  updateChapter: (id, title) => electron.ipcRenderer.invoke("update-chapter", id, title),
  deleteChapter: (id) => electron.ipcRenderer.invoke("delete-chapter", id),
  reorderChapters: (projectId, orderedIds) => electron.ipcRenderer.invoke("reorder-chapters", projectId, orderedIds),
  // Scenes
  getScenes: (chapterId) => electron.ipcRenderer.invoke("get-scenes", chapterId),
  createScene: (chapterId, title, objective) => electron.ipcRenderer.invoke("create-scene", chapterId, title, objective),
  updateScene: (id, data) => electron.ipcRenderer.invoke("update-scene", id, data),
  deleteScene: (id) => electron.ipcRenderer.invoke("delete-scene", id),
  reorderScenes: (chapterId, orderedIds) => electron.ipcRenderer.invoke("reorder-scenes", chapterId, orderedIds),
  // Characters
  getCharacters: (projectId) => electron.ipcRenderer.invoke("get-characters", projectId),
  createCharacter: (projectId, data) => electron.ipcRenderer.invoke("create-character", projectId, data),
  updateCharacter: (id, data) => electron.ipcRenderer.invoke("update-character", id, data),
  deleteCharacter: (id) => electron.ipcRenderer.invoke("delete-character", id),
  // Feedback
  getFeedback: (sceneId) => electron.ipcRenderer.invoke("get-feedback", sceneId),
  createFeedback: (sceneId, rating, notes) => electron.ipcRenderer.invoke("create-feedback", sceneId, rating, notes),
  // Corpus
  getCorpusDocuments: () => electron.ipcRenderer.invoke("get-corpus-documents"),
  getCorpusDocument: (id) => electron.ipcRenderer.invoke("get-corpus-document", id),
  importCorpus: (folderPath) => electron.ipcRenderer.invoke("import-corpus", folderPath),
  // File dialogs
  selectFolder: () => electron.ipcRenderer.invoke("select-folder")
};
electron.contextBridge.exposeInMainWorld("api", api);
