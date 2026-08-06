import { readdirSync, readFileSync } from 'fs'
import { join, extname, basename } from 'path'
import mammoth from 'mammoth'
import pdfParse from 'pdf-parse'
import { upsertCorpusDocument } from './database'

function categorizeByFilename(filename: string): string {
  const lower = filename.toLowerCase()
  if (lower.includes('dialog')) return 'Dialog'
  if (lower.includes('scen')) return 'Structura scenei'
  if (lower.includes('personaj') || lower.includes('fisa')) return 'Personaje'
  if (lower.includes('storytelling') || lower.includes('story')) return 'Storytelling'
  if (lower.includes('proza') || lower.includes('scurt')) return 'Proza scurta'
  if (lower.includes('manual') || lower.includes('creativ')) return 'Scriere creativa'
  if (lower.includes('verificare') || lower.includes('revis')) return 'Revizuire'
  if (lower.includes('sfat') || lower.includes('principi')) return 'Sfaturi'
  return 'General'
}

async function extractDocx(filePath: string): Promise<string> {
  const buffer = readFileSync(filePath)
  const result = await mammoth.extractRawText({ buffer })
  return result.value
}

async function extractPdf(filePath: string): Promise<string> {
  const buffer = readFileSync(filePath)
  const result = await pdfParse(buffer)
  return result.text
}

export async function importCorpusFromFolder(folderPath: string): Promise<{ imported: number; skipped: number; errors: string[] }> {
  const result = { imported: 0, skipped: 0, errors: [] as string[] }

  let files: string[]
  try {
    files = readdirSync(folderPath)
  } catch {
    result.errors.push(`Nu pot accesa folderul: ${folderPath}`)
    return result
  }

  for (const file of files) {
    const ext = extname(file).toLowerCase()
    if (ext !== '.docx' && ext !== '.pdf') {
      result.skipped++
      continue
    }

    // Skip temp files
    if (file.startsWith('~$')) {
      result.skipped++
      continue
    }

    const filePath = join(folderPath, file)
    const category = categorizeByFilename(file)

    try {
      let text = ''
      if (ext === '.docx') {
        text = await extractDocx(filePath)
      } else if (ext === '.pdf') {
        text = await extractPdf(filePath)
      }

      if (text.trim()) {
        upsertCorpusDocument(basename(file), text, category)
        result.imported++
      } else {
        result.skipped++
      }
    } catch (err) {
      result.errors.push(`Eroare la ${file}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  return result
}
