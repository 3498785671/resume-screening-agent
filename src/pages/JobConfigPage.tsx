import { useState } from 'react'
import { useAppStore } from '../store'
import { EDUCATION_LEVELS } from '../config'
import type { JobRequirement, EducationLevel } from '../types'
import { generateId } from '../hooks/useLocalStorage'
import TagInput from '../components/TagInput'
import { PlusIcon, TrashIcon, CheckIcon, SparklesIcon } from '../components/Icons'

function blankJob(): JobRequirement {
  return {
    id: generateId('job'),
    title: '',
    description: '',
    skills: [],
    preferredSkills: [],
    minExperience: 0,
    education: '不限',
    weights: { skills: 50, experience: 30, education: 20 },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export default function JobConfigPage() {
  const { jobs, activeJobId, setActiveJobId, saveJob, deleteJob, loadDemo, clearAll } =
    useAppStore()
  const [draft, setDraft] = useState<JobRequirement | null>(null)
  const [error, setError] = useState('')

  function startNew() {
    setDraft(blankJob())
    setError('')
  }

  function startEdit(job: JobRequirement) {
    setDraft({
      ...job,
      skills: [...job.skills],
      preferredSkills: [...job.preferredSkills],
    })
    setError('')
  }

  function save() {
    if (!draft) return
    if (!draft.title.trim()) {
      setError('请填写岗位名称')
      return
    }
    if (draft.skills.length === 0) {
      setError('请至少添加一项技能要求')
      return
    }
    const job: JobRequirement = {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      updatedAt: Date.now(),
    }
    saveJob(job)
    setActiveJobId(job.id)
    setDraft(null)
    setError('')
  }

  function updateWeights(key: 'skills' | 'experience' | 'education', value: number) {
    if (!draft) return
    setDraft({ ...draft, weights: { ...draft.weights, [key]: value } })
  }

  const weightTotal = draft
    ? draft.weights.skills + draft.weights.experience + draft.weights.education
    : 0

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">岗位需求配置</h1>
          <p className="page-desc">自定义岗位的筛选条件与权重，用于简历的自动匹配评分</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={loadDemo}>
            <SparklesIcon /> 载入演示数据
          </button>
          <button className="btn btn-primary" onClick={startNew}>
            <PlusIcon /> 新建岗位
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {jobs.length > 0 && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">已配置岗位（{jobs.length}）</span>
          </div>
          <div className="job-list">
            {jobs.map((job) => (
              <div
                key={job.id}
                className={`job-item${job.id === activeJobId ? ' active' : ''}`}
                onClick={() => setActiveJobId(job.id)}
              >
                <div className="job-item-main">
                  <div className="job-item-title">
                    {job.title}
                    {job.id === activeJobId && (
                      <span className="tag tag-success">
                        <CheckIcon width={12} height={12} /> 当前
                      </span>
                    )}
                  </div>
                  <div className="job-item-meta">
                    {job.minExperience > 0 ? `经验 ${job.minExperience} 年+` : '经验不限'} ·{' '}
                    {job.education}及以上 · 技能 {job.skills.length} 项
                  </div>
                  <div className="job-item-skills">
                    {job.skills.slice(0, 6).map((s) => (
                      <span key={s} className="tag">
                        {s}
                      </span>
                    ))}
                    {job.skills.length > 6 && (
                      <span className="tag">+{job.skills.length - 6}</span>
                    )}
                  </div>
                </div>
                <div className="job-item-actions" onClick={(e) => e.stopPropagation()}>
                  <button className="btn btn-ghost btn-sm" onClick={() => startEdit(job)}>
                    编辑
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => deleteJob(job.id)}
                    aria-label="删除岗位"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, textAlign: 'right' }}>
            <button className="btn btn-ghost btn-sm" onClick={clearAll}>
              清空全部数据
            </button>
          </div>
        </div>
      )}

      {draft && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">编辑岗位</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setDraft(null)}>
              取消
            </button>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="label">岗位名称 *</label>
              <input
                className="input"
                value={draft.title}
                placeholder="例如：高级前端工程师"
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label">最低经验年限</label>
              <input
                className="input"
                type="number"
                min={0}
                value={draft.minExperience}
                onChange={(e) =>
                  setDraft({ ...draft, minExperience: Math.max(0, Number(e.target.value)) })
                }
              />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="label">最低学历</label>
              <select
                className="select"
                value={draft.education}
                onChange={(e) =>
                  setDraft({ ...draft, education: e.target.value as EducationLevel })
                }
              >
                {EDUCATION_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="label">岗位描述（供 AI 参考）</label>
            <textarea
              className="textarea"
              value={draft.description}
              placeholder="描述岗位职责、工作内容、团队情况等，帮助 AI 更准确地判断匹配度"
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="label">必备技能要求 *</label>
            <TagInput
              value={draft.skills}
              onChange={(skills) => setDraft({ ...draft, skills })}
              placeholder="例如：React、TypeScript（回车或逗号添加）"
            />
          </div>

          <div className="form-group">
            <label className="label">加分技能（可选）</label>
            <TagInput
              value={draft.preferredSkills}
              onChange={(preferredSkills) => setDraft({ ...draft, preferredSkills })}
              placeholder="例如：Node.js、性能优化"
            />
          </div>

          <div className="form-group">
            <label className="label">评分权重</label>
            <p className="hint" style={{ marginBottom: 12 }}>
              三个维度按比例参与综合评分（当前合计 {weightTotal}%，AI 会按比例归一化）
            </p>
            <div className="weight-group">
              <WeightSlider
                label="技能匹配"
                value={draft.weights.skills}
                onChange={(v) => updateWeights('skills', v)}
              />
              <WeightSlider
                label="工作经验"
                value={draft.weights.experience}
                onChange={(v) => updateWeights('experience', v)}
              />
              <WeightSlider
                label="学历"
                value={draft.weights.education}
                onChange={(v) => updateWeights('education', v)}
              />
            </div>
          </div>

          <button className="btn btn-primary btn-lg" onClick={save}>
            保存岗位
          </button>
        </div>
      )}

      {!draft && jobs.length === 0 && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <SparklesIcon />
            </div>
            <p>还没有配置岗位需求，点击「新建岗位」开始，或「载入演示数据」快速体验</p>
          </div>
        </div>
      )}
    </div>
  )
}

function WeightSlider({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="weight-slider">
      <div className="weight-slider-label">
        <span>{label}</span>
        <span className="weight-value">{value}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}
