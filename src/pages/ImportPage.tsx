import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import type { Resume } from '../types'
import { generateId } from '../hooks/useLocalStorage'
import { extractPdfText, extractDocxText, cleanText } from '../lib/resumeParser'
import { MAX_FILE_SIZE } from '../config'
import {
  UploadIcon,
  FileTextIcon,
  CheckIcon,
  XIcon,
  RankIcon,
  TrashIcon,
} from '../components/Icons'

type ItemStatus = 'parsing' | 'done' | 'error'
interface ImportItem {
  id: string
  fileName: string
  status: ItemStatus
  error?: string
}

function guessName(text: string): string {
  const firstLine = text.split('\n').find((l) => l.trim().length > 0) ?? '候选人'
  return firstLine.trim().slice(0, 20)
}

export default function ImportPage() {
  const { addResumes, resumes, clearResumes } = useAppStore()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<ImportItem[]>([])
  const [dragging, setDragging] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function patchItem(id: string, patch: Partial<ImportItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }

  async function processFiles(files: File[]) {
    setError('')
    const supported = files.filter((f) => /\.(pdf|docx)$/i.test(f.name))
    if (supported.length !== files.length) {
      setError('仅支持 PDF 与 .docx 格式，已自动忽略不支持的格式')
    }
    const valid = supported.filter((f) => f.size <= MAX_FILE_SIZE)
    if (valid.length !== supported.length) {
      setError(`超过 10MB 的文件已跳过`)
    }
    if (valid.length === 0) return

    for (const file of valid) {
      const id = generateId('f')
      setItems((prev) => [{ id, fileName: file.name, status: 'parsing' }, ...prev])
      try {
        const buf = await file.arrayBuffer()
        const isPdf = /\.pdf$/i.test(file.name)
        const text = cleanText(isPdf ? await extractPdfText(buf) : await extractDocxText(buf))
        if (!text) throw new Error('未提取到文本内容（可能是扫描件/图片型 PDF）')
        const resume: Resume = {
          id: generateId('resume'),
          fileName: file.name,
          source: isPdf ? 'pdf' : 'word',
          rawText: text,
          status: 'parsed',
          createdAt: Date.now(),
        }
        addResumes([resume])
        patchItem(id, { status: 'done' })
      } catch (e) {
        patchItem(id, {
          status: 'error',
          error: e instanceof Error ? e.message : '解析失败',
        })
      }
    }
    setNotice(`成功解析 ${valid.length} 份文件`)
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    const files = Array.from(e.dataTransfer.files)
    void processFiles(files)
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    void processFiles(files)
    e.target.value = ''
  }

  function importText() {
    const text = pasteText.trim()
    if (!text) {
      setError('请先粘贴简历内容')
      return
    }
    const parts = text
      .split(/\n\s*[-—]{3,}\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    const resumes: Resume[] = parts.map((part) => ({
      id: generateId('resume'),
      fileName: `${guessName(part)}.txt`,
      source: 'text',
      rawText: part,
      status: 'parsed',
      createdAt: Date.now(),
    }))
    addResumes(resumes)
    setPasteText('')
    setError('')
    setNotice(`已批量导入 ${resumes.length} 份文本简历`)
  }

  const doneCount = items.filter((i) => i.status === 'done').length
  const errorCount = items.filter((i) => i.status === 'error').length

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">简历导入</h1>
          <p className="page-desc">上传 PDF/Word 简历，或粘贴文本批量导入（当前已导入 {resumes.length} 份）</p>
        </div>
        <div className="page-actions">
          {resumes.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={clearResumes}>
              <TrashIcon /> 清空简历
            </button>
          )}
          <button
            className="btn btn-primary"
            onClick={() => navigate('/results')}
            disabled={resumes.length === 0}
          >
            <RankIcon /> 前往筛选结果
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && (
        <div className="alert alert-info">
          {notice}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">上传文件</span>
          <span className="hint">支持 .pdf / .docx，单文件 ≤ 10MB，支持多选</span>
        </div>
        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="dz-icon">
            <UploadIcon />
          </div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>
            点击选择文件，或将文件拖拽到此处
          </div>
          <div className="hint">支持 PDF 与 Word(.docx)，可一次选择多份简历</div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            multiple
            hidden
            onChange={handleFileChange}
          />
        </div>

        {items.length > 0 && (
          <div className="import-list">
            {items.map((it) => (
              <div key={it.id} className="import-item">
                <FileTextIcon width={18} height={18} className="import-file-icon" />
                <div className="import-item-name">{it.fileName}</div>
                <div className="import-item-status">
                  {it.status === 'parsing' && (
                    <>
                      <span className="spinner dark" />
                      <span>解析中…</span>
                    </>
                  )}
                  {it.status === 'done' && (
                    <>
                      <CheckIcon width={16} height={16} style={{ color: 'var(--success)' }} />
                      <span>完成</span>
                    </>
                  )}
                  {it.status === 'error' && (
                    <>
                      <XIcon width={16} height={16} style={{ color: 'var(--danger)' }} />
                      <span className="import-error">{it.error}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">粘贴文本导入</span>
          <span className="hint">多份简历之间用一行「---」分隔</span>
        </div>
        <textarea
          className="textarea"
          style={{ minHeight: 160 }}
          value={pasteText}
          placeholder={'在此粘贴一份或多份简历文本，多份之间用一行 --- 分隔\n\n例如：\n张三\n男 | 28岁 | 本科\n技能：React、TypeScript\n---\n李四\n女 | 32岁 | 硕士\n技能：Java、Spring'}
          onChange={(e) => setPasteText(e.target.value)}
        />
        <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
          <button className="btn btn-outline" onClick={importText} disabled={!pasteText.trim()}>
            <FileTextIcon /> 导入文本
          </button>
        </div>
      </div>

      {(doneCount > 0 || errorCount > 0) && (
        <div className="alert alert-info">
          本次解析完成 {doneCount} 份{errorCount > 0 ? `，失败 ${errorCount} 份` : ''}。可前往「筛选结果」进行 AI 评分。
        </div>
      )}
    </div>
  )
}
