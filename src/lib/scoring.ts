import type {
  JobRequirement,
  ParsedResume,
  ScreeningResult,
  SkillMatch,
  CriterionAssessment,
  Recommendation,
} from '../types'
import { DEEPSEEK_MODEL } from '../config'

const RECOMMENDATIONS: Recommendation[] = ['强烈推荐', '推荐', '待定', '不推荐']

export function buildSystemPrompt(): string {
  return `你是一名资深的招聘面试官与简历筛选专家。你的任务分两步：
1. 从简历中提取候选人关键信息（姓名、联系方式、学历、毕业院校、工作年限、技能等）；
2. 根据给定的岗位要求，对候选人进行客观的匹配度评分。

要求：
- 简历可能是中文或英文，请准确理解后输出。
- 只依据简历中明确出现的内容进行判断，严禁臆测或编造。
- 所有评分均为 0-100 的整数。
- 必须输出严格的 JSON 对象，不要输出任何 JSON 以外的文字、注释或 Markdown 代码块。

输出 JSON 结构（所有字段必须齐全）：
{
  "name": "候选人姓名，未识别则填 \"未知\"",
  "email": "邮箱，未识别填空字符串",
  "phone": "电话，未识别填空字符串",
  "education": "最高学历，如 本科/硕士/大专/高中 等，未识别填 \"未知\"",
  "school": "毕业院校，未识别填空字符串",
  "yearsOfExperience": 工作年限数字,
  "skills": ["从简历中识别出的技能列表"],
  "summary": "一句话概括候选人背景",
  "skillMatches": [
    {"skill": "岗位必备技能名", "matched": true或false, "related": ["相关技能名1", "相关技能名2"], "evidence": "简历中的证据或相关技能说明"}
  ],
  "assessments": [
    {"label": "技能匹配", "required": "岗位技能要求概述", "actual": "候选人技能现状", "matched": true或false, "score": 0到100, "comment": "一句话说明"},
    {"label": "工作经验", "required": "要求年限", "actual": "实际年限", "matched": true或false, "score": 0到100, "comment": "一句话说明"},
    {"label": "学历", "required": "要求学历", "actual": "实际学历", "matched": true或false, "score": 0到100, "comment": "一句话说明"}
  ],
  "reasons": ["筛选理由1", "筛选理由2", "筛选理由3"],
  "strengths": ["优势1", "优势2"],
  "weaknesses": ["不足1", "不足2"],
  "recommendation": "强烈推荐 / 推荐 / 待定 / 不推荐 四选一"
}

注意：skillMatches 数组中的每一项 skill 必须严格对应岗位的每一项必备技能，一一列出。

skillMatches 的三态判断规则：
- 若简历明确具备该技能 → matched=true，related 为空数组，evidence 写简历中的具体证据。
- 若简历不具备该技能，但具备同类、可快速迁移的相关技能（例如：岗位要求 Vue，候选人掌握 React/Angular 等其他前端框架；岗位要求 MySQL，候选人掌握 PostgreSQL；岗位要求 Webpack，候选人掌握 Vite/Rollup）→ matched=false，related 填入这些相关技能名（1-3 个），evidence 写"候选人掌握 XX，与 YY 同类，可快速迁移"。
- 若完全无任何相关技能 → matched=false，related 为空数组，evidence 填 "未提及"。`
}

export function buildUserPrompt(job: JobRequirement, resumeText: string): string {
  return `【岗位要求】
岗位名称：${job.title}
岗位描述：${job.description || '（无）'}
必备技能：${job.skills.join('、')}
加分技能：${job.preferredSkills.length ? job.preferredSkills.join('、') : '（无）'}
最低经验年限：${job.minExperience > 0 ? `${job.minExperience} 年` : '不限'}
最低学历：${job.education}

【简历内容】
${resumeText}

请对以上简历进行信息提取与岗位匹配评分，并输出 JSON。`
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function asNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v.map((x) => asString(x)).filter(Boolean)
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)))
}

export function deriveRecommendation(matchScore: number): Recommendation {
  if (matchScore >= 80) return '强烈推荐'
  if (matchScore >= 65) return '推荐'
  if (matchScore >= 50) return '待定'
  return '不推荐'
}

// 根据三项维度分数 + 权重实时重算综合匹配度（无需重新调用大模型）
export function computeMatchScore(
  assessments: CriterionAssessment[],
  weights: { skills: number; experience: number; education: number },
): number {
  const scoreByLabel = new Map(assessments.map((a) => [a.label, a.score]))
  const s = scoreByLabel.get('技能匹配') ?? 0
  const e = scoreByLabel.get('工作经验') ?? 0
  const d = scoreByLabel.get('学历') ?? 0
  const total = weights.skills + weights.experience + weights.education || 1
  return clampScore((s * weights.skills + e * weights.experience + d * weights.education) / total)
}

function normalizeRecommendation(v: unknown, matchScore: number): Recommendation {
  if (typeof v === 'string' && RECOMMENDATIONS.includes(v as Recommendation)) {
    return v as Recommendation
  }
  return deriveRecommendation(matchScore)
}

function normalizeAssessments(raw: unknown): CriterionAssessment[] {
  const canonical = ['技能匹配', '工作经验', '学历']
  const items: CriterionAssessment[] = canonical.map((label) => ({
    label,
    required: '',
    actual: '',
    matched: false,
    score: 0,
    comment: '',
  }))

  if (!Array.isArray(raw)) return items

  const list = raw as Record<string, unknown>[]
  // 优先按 label 匹配
  const byLabel = new Map<string, Record<string, unknown>>()
  for (const item of list) {
    const label = asString(item?.label)
    if (label) byLabel.set(label, item)
  }
  canonical.forEach((label, i) => {
    const src = byLabel.get(label) ?? list[i]
    if (!src) return
    items[i] = {
      label,
      required: asString(src.required),
      actual: asString(src.actual),
      matched: src.matched === true,
      score: clampScore(asNumber(src.score)),
      comment: asString(src.comment),
    }
  })
  return items
}

function normalizeSkillMatches(raw: unknown, job: JobRequirement): SkillMatch[] {
  const result: SkillMatch[] = job.skills.map((skill) => ({
    skill,
    matched: false,
    evidence: '',
  }))
  if (!Array.isArray(raw)) return result
  const list = raw as Record<string, unknown>[]
  const bySkill = new Map<string, Record<string, unknown>>()
  for (const item of list) {
    const skill = asString(item?.skill)
    if (skill) bySkill.set(skill, item)
  }
  result.forEach((m) => {
    const src = bySkill.get(m.skill)
    if (src) {
      m.matched = src.matched === true
      m.evidence = asString(src.evidence) || (m.matched ? '' : '未提及')
      m.related = asStringArray(src.related)
    }
  })
  return result
}

export function parseScreeningResult(
  raw: Record<string, unknown>,
  job: JobRequirement,
): { parsed: ParsedResume; result: ScreeningResult } {
  const assessments = normalizeAssessments(raw.assessments)

  // 按岗位权重计算综合匹配度
  const matchScore = computeMatchScore(assessments, job.weights)

  const parsed: ParsedResume = {
    name: asString(raw.name) || '未知',
    email: asString(raw.email),
    phone: asString(raw.phone),
    education: asString(raw.education) || '未知',
    school: asString(raw.school),
    yearsOfExperience: asNumber(raw.yearsOfExperience),
    skills: asStringArray(raw.skills),
    summary: asString(raw.summary),
  }

  const result: ScreeningResult = {
    matchScore,
    recommendation: normalizeRecommendation(raw.recommendation, matchScore),
    skillMatches: normalizeSkillMatches(raw.skillMatches, job),
    assessments,
    reasons: asStringArray(raw.reasons),
    strengths: asStringArray(raw.strengths),
    weaknesses: asStringArray(raw.weaknesses),
    model: DEEPSEEK_MODEL,
    createdAt: Date.now(),
  }

  return { parsed, result }
}
