import * as XLSX from 'xlsx'
import type { Resume } from '../types'

interface ExportRow {
  排名: number
  姓名: string
  匹配度: number
  推荐等级: string
  经验年限: string
  学历: string
  邮箱: string
  电话: string
  技能匹配: string
  筛选理由: string
}

const HEADERS: Array<keyof ExportRow> = [
  '排名',
  '姓名',
  '匹配度',
  '推荐等级',
  '经验年限',
  '学历',
  '邮箱',
  '电话',
  '技能匹配',
  '筛选理由',
]

function buildRows(resumes: Resume[]): ExportRow[] {
  const scored = resumes
    .filter((r) => r.result)
    .sort((a, b) => (b.result?.matchScore ?? 0) - (a.result?.matchScore ?? 0))

  return scored.map((r, i) => {
    const result = r.result!
    const matched = result.skillMatches.filter((s) => s.matched).map((s) => s.skill)
    const unmatched = result.skillMatches.filter((s) => !s.matched).map((s) => s.skill)
    return {
      排名: i + 1,
      姓名: r.parsed?.name || r.fileName,
      匹配度: result.matchScore,
      推荐等级: result.recommendation,
      经验年限:
        r.parsed?.yearsOfExperience != null && r.parsed.yearsOfExperience >= 0
          ? `${r.parsed.yearsOfExperience} 年`
          : '未知',
      学历: r.parsed?.education || '未知',
      邮箱: r.parsed?.email || '',
      电话: r.parsed?.phone || '',
      技能匹配: `匹配：${matched.join('、') || '无'}；未匹配：${unmatched.join('、') || '无'}`,
      筛选理由: result.reasons.join('；'),
    }
  })
}

function csvCell(v: string): string {
  if (v.includes(',') || v.includes('"') || v.includes('\n')) {
    return `"${v.replace(/"/g, '""')}"`
  }
  return v
}

function timestamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function exportCSV(resumes: Resume[], jobTitle = '岗位'): void {
  const rows = buildRows(resumes)
  const lines = [HEADERS.join(',')]
  for (const row of rows) {
    lines.push(HEADERS.map((h) => csvCell(String(row[h]))).join(','))
  }
  const csv = '\uFEFF' + lines.join('\r\n')
  download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${jobTitle}_筛选结果_${timestamp()}.csv`)
}

export function exportExcel(resumes: Resume[], jobTitle = '岗位'): void {
  const rows = buildRows(resumes)
  const ws = XLSX.utils.json_to_sheet(rows, { header: HEADERS })
  // 设置列宽，提升可读性
  ws['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 8 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 24 },
    { wch: 16 },
    { wch: 50 },
    { wch: 60 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '筛选结果')
  XLSX.writeFile(wb, `${jobTitle}_筛选结果_${timestamp()}.xlsx`)
}
