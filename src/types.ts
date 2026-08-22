export type EducationLevel = '不限' | '大专' | '本科' | '硕士' | '博士'

// 岗位需求（筛选条件 + 权重）
export interface JobRequirement {
  id: string
  title: string
  description: string
  skills: string[] // 必备技能
  preferredSkills: string[] // 加分技能（可选）
  minExperience: number // 最低经验年限
  education: EducationLevel // 最低学历
  weights: {
    skills: number // 技能权重
    experience: number // 经验权重
    education: number // 学历权重
  }
  createdAt: number
  updatedAt: number
}

export type ResumeSource = 'pdf' | 'word' | 'text'
export type ResumeStatus = 'parsing' | 'parsed' | 'scoring' | 'scored' | 'error'

// AI 解析出的结构化简历信息
export interface ParsedResume {
  name: string
  email: string
  phone: string
  education: string // 最高学历
  school: string
  yearsOfExperience: number
  skills: string[]
  summary: string
}

export interface SkillMatch {
  skill: string
  matched: boolean
  evidence: string
  related?: string[] // 未直接匹配时，存在同类/可迁移的相关技能
}

export interface CriterionAssessment {
  label: string // 维度名称，如「技能匹配」「工作经验」「学历」
  required: string
  actual: string
  matched: boolean
  score: number // 0-100
  comment: string
}

export type Recommendation = '强烈推荐' | '推荐' | '待定' | '不推荐'

export interface ScreeningResult {
  matchScore: number // 综合匹配度 0-100
  recommendation: Recommendation
  skillMatches: SkillMatch[]
  assessments: CriterionAssessment[]
  reasons: string[] // 筛选理由摘要
  strengths: string[]
  weaknesses: string[]
  model: string
  createdAt: number
}

export interface Resume {
  id: string
  fileName: string
  source: ResumeSource
  rawText: string
  status: ResumeStatus
  error?: string
  parsed?: ParsedResume
  result?: ScreeningResult
  createdAt: number
}

export interface ImportProgress {
  current: number
  total: number
  fileName: string
  stage: 'reading' | 'parsing' | 'scoring'
}
