import { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import ScoreRing, { scoreColor } from '../components/ScoreRing'
import KeywordHighlight from '../components/KeywordHighlight'
import { computeMatchScore, deriveRecommendation } from '../lib/scoring'
import type { Recommendation } from '../types'
import { ArrowLeftIcon, CheckIcon, XIcon, SparklesIcon } from '../components/Icons'

const RECO_CLASS: Record<Recommendation, string> = {
  强烈推荐: 'tag-success',
  推荐: 'tag-primary',
  待定: 'tag-warning',
  不推荐: 'tag-danger',
}

export default function ResumeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { resumes, activeJob } = useAppStore()
  const resume = resumes.find((r) => r.id === id)

  const keywords = useMemo(
    () => [...(activeJob?.skills ?? []), ...(activeJob?.preferredSkills ?? [])],
    [activeJob],
  )

  if (!resume) {
    return (
      <div>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/results')}>
          <ArrowLeftIcon /> 返回
        </button>
        <div className="card">
          <div className="empty-state">未找到该简历</div>
        </div>
      </div>
    )
  }

  const result = resume.result
  const parsed = resume.parsed
  // 综合分随当前岗位权重实时重算（不重新调用大模型）
  const effectiveScore = result
    ? computeMatchScore(
        result.assessments,
        activeJob?.weights ?? { skills: 50, experience: 30, education: 20 },
      )
    : 0
  const effectiveRecommendation = result ? deriveRecommendation(effectiveScore) : null

  return (
    <div>
      <button className="btn btn-ghost btn-sm" style={{ marginBottom: 12 }} onClick={() => navigate('/results')}>
        <ArrowLeftIcon /> 返回筛选结果
      </button>

      <div className="card detail-header">
        <ScoreRing score={effectiveScore} size={76} />
        <div className="detail-header-info">
          <div className="detail-name">
            {parsed?.name ?? resume.fileName}
            {effectiveRecommendation && (
              <span className={`tag ${RECO_CLASS[effectiveRecommendation]}`}>
                {effectiveRecommendation}
              </span>
            )}
          </div>
          <div className="detail-meta">
            {parsed?.email && <span>邮箱：{parsed.email}</span>}
            {parsed?.phone && <span>电话：{parsed.phone}</span>}
          </div>
          <div className="detail-meta">
            {parsed?.yearsOfExperience != null && parsed.yearsOfExperience >= 0 && (
              <span>工作年限：{parsed.yearsOfExperience} 年</span>
            )}
            {parsed?.education && parsed.education !== '未知' && <span>学历：{parsed.education}</span>}
            {parsed?.school && <span>院校：{parsed.school}</span>}
          </div>
          {parsed?.summary && <div className="detail-summary">{parsed.summary}</div>}
        </div>
      </div>

      {!result && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <SparklesIcon />
            </div>
            <p>该简历尚未评分，请前往「筛选结果」点击「开始筛选」</p>
          </div>
        </div>
      )}

      {result && (
        <>
          <div className="card">
            <div className="card-header">
              <span className="card-title">评分明细</span>
            </div>
            <div className="grid grid-3">
              {result.assessments.map((a) => (
                <div key={a.label} className="assess-card">
                  <div className="assess-card-head">
                    <span>{a.label}</span>
                    <span style={{ color: scoreColor(a.score), fontWeight: 700 }}>{a.score}</span>
                  </div>
                  <div className="match-bar">
                    <div
                      className="match-bar-fill"
                      style={{ transform: `scaleX(${a.score / 100})`, background: scoreColor(a.score) }}
                    />
                  </div>
                  <div className="assess-card-comment">{a.comment || '—'}</div>
                  <div className="assess-card-req">
                    <span className="hint">要求：{a.required || '—'}</span>
                    <span className="hint">实际：{a.actual || '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">关键技能匹配明细</span>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>岗位技能</th>
                  <th>匹配</th>
                  <th>简历证据</th>
                </tr>
              </thead>
              <tbody>
                {result.skillMatches.map((sm) => (
                  <tr key={sm.skill}>
                    <td style={{ fontWeight: 500 }}>{sm.skill}</td>
                    <td>
                      {sm.matched ? (
                        <span className="tag tag-success">
                          <CheckIcon width={12} height={12} /> 匹配
                        </span>
                      ) : sm.related && sm.related.length > 0 ? (
                        <span className="tag tag-warning" title={`相关技能：${sm.related.join('、')}`}>
                          〜 相关经验
                        </span>
                      ) : (
                        <span className="tag tag-danger">
                          <XIcon width={12} height={12} /> 未匹配
                        </span>
                      )}
                    </td>
                    <td className="evidence-cell">
                      {sm.evidence ? <KeywordHighlight text={sm.evidence} keywords={keywords} /> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">筛选理由摘要</span>
            </div>
            <ul className="reason-list">
              {result.reasons.map((reason, i) => (
                <li key={i}>
                  <KeywordHighlight text={reason} keywords={keywords} />
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-2">
            <div className="card">
              <div className="card-header">
                <span className="card-title" style={{ color: 'var(--success)' }}>
                  优势
                </span>
              </div>
              <ul className="reason-list">
                {result.strengths.length > 0 ? (
                  result.strengths.map((s, i) => (
                    <li key={i}>
                      <KeywordHighlight text={s} keywords={keywords} />
                    </li>
                  ))
                ) : (
                  <li className="hint">—</li>
                )}
              </ul>
            </div>
            <div className="card">
              <div className="card-header">
                <span className="card-title" style={{ color: 'var(--danger)' }}>
                  不足
                </span>
              </div>
              <ul className="reason-list">
                {result.weaknesses.length > 0 ? (
                  result.weaknesses.map((s, i) => (
                    <li key={i}>
                      <KeywordHighlight text={s} keywords={keywords} />
                    </li>
                  ))
                ) : (
                  <li className="hint">—</li>
                )}
              </ul>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">简历原文</span>
          <span className="hint">技能关键词已高亮</span>
        </div>
        <pre className="raw-text">
          <KeywordHighlight text={resume.rawText} keywords={keywords} />
        </pre>
      </div>
    </div>
  )
}
