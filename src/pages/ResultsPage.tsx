import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import type { Resume, Recommendation } from '../types'
import { chatJSON } from '../lib/deepseek'
import { buildSystemPrompt, buildUserPrompt, parseScreeningResult, computeMatchScore, deriveRecommendation } from '../lib/scoring'
import { exportCSV, exportExcel } from '../lib/export'
import ScoreRing, { scoreColor } from '../components/ScoreRing'
import KeywordHighlight from '../components/KeywordHighlight'
import CompareChart from '../components/CompareChart'
import { CheckIcon, XIcon, RefreshIcon, SparklesIcon, SearchIcon, DownloadIcon } from '../components/Icons'

const RECO_CLASS: Record<Recommendation, string> = {
  强烈推荐: 'tag-success',
  推荐: 'tag-primary',
  待定: 'tag-warning',
  不推荐: 'tag-danger',
}

interface RankedResume extends Resume {
  effectiveScore: number
  effectiveRecommendation: Recommendation
}

type SortBy = 'score' | 'name'

export default function ResultsPage() {
  const {
    jobs,
    activeJobId,
    setActiveJobId,
    activeJob,
    resumes,
    updateResume,
    autoScoreRequested,
    setAutoScoreRequested,
  } = useAppStore()
  const navigate = useNavigate()
  const [scoring, setScoring] = useState(false)
  const [progress, setProgress] = useState<{ current: number; total: number; name: string } | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<SortBy>('score')

  const scoredCount = useMemo(
    () => resumes.filter((r) => r.status === 'scored' && r.result).length,
    [resumes],
  )

  async function runScoring(targets: Resume[]) {
    if (!activeJob) {
      setError('请先在「岗位配置」中创建并选择岗位')
      return
    }
    const job = activeJob
    setScoring(true)
    setError(null)
    setProgress({ current: 0, total: targets.length, name: '' })

    const system = buildSystemPrompt()
    let done = 0
    const CONCURRENCY = 3

    async function scoreOne(resume: Resume) {
      updateResume(resume.id, { status: 'scoring', error: undefined })
      try {
        const user = buildUserPrompt(job, resume.rawText)
        const raw = await chatJSON(system, user)
        const { parsed, result } = parseScreeningResult(raw, job)
        updateResume(resume.id, { status: 'scored', parsed, result, error: undefined })
      } catch (e) {
        updateResume(resume.id, {
          status: 'error',
          error: e instanceof Error ? e.message : '评分失败',
        })
      } finally {
        done++
        setProgress({ current: done, total: targets.length, name: resume.fileName })
      }
    }

    // 并发评分（最多 3 个并行），加速批量处理
    const queue = [...targets]
    const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      while (queue.length > 0) {
        const resume = queue.shift()!
        await scoreOne(resume)
      }
    })
    await Promise.all(workers)

    setScoring(false)
    setProgress(null)
  }

  // 一键演示：载入演示数据后自动触发评分
  useEffect(() => {
    if (!autoScoreRequested) return
    setAutoScoreRequested(false)
    const pending = resumes.filter((r) => !r.result)
    if (pending.length > 0) void runScoring(pending)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoScoreRequested])

  function startScoring() {
    const pending = resumes.filter((r) => r.status !== 'scored' || !r.result)
    if (pending.length === 0) {
      setError('所有简历均已评分，可点击「重新筛选全部」重新评分')
      return
    }
    void runScoring(pending)
  }

  function rescoreAll() {
    void runScoring(resumes)
  }

  const ranked = useMemo(() => {
    const weights = activeJob?.weights ?? { skills: 50, experience: 30, education: 20 }
    const scored = resumes
      .filter((r) => r.status === 'scored' && r.result)
      .map((r) => {
        const score = computeMatchScore(r.result!.assessments, weights)
        return {
          ...r,
          effectiveScore: score,
          effectiveRecommendation: deriveRecommendation(score),
        } satisfies RankedResume
      })
      .sort((a, b) => {
        if (sortBy === 'name')
          return (a.parsed?.name ?? a.fileName).localeCompare(b.parsed?.name ?? b.fileName)
        return b.effectiveScore - a.effectiveScore
      })
    const unscored = resumes.filter((r) => r.status !== 'scored' || !r.result)
    return { scored, unscored }
  }, [resumes, sortBy, activeJob])

  const avgScore = useMemo(() => {
    const list = ranked.scored
    if (list.length === 0) return 0
    return Math.round(list.reduce((s, r) => s + r.effectiveScore, 0) / list.length)
  }, [ranked.scored])

  const highlightKeywords = useMemo(
    () => [...(activeJob?.skills ?? []), ...(activeJob?.preferredSkills ?? [])],
    [activeJob],
  )

  const compareCandidates = useMemo(
    () =>
      ranked.scored.map((r) => ({
        id: r.id,
        name: r.parsed?.name ?? r.fileName,
        assessments: r.result!.assessments,
      })),
    [ranked.scored],
  )

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">筛选结果</h1>
          <p className="page-desc">匹配度排名 · 技能明细 · 筛选理由</p>
        </div>
      </div>

      <div className="card">
        <div className="result-toolbar">
          <div className="result-job-select">
            <label className="label" style={{ marginBottom: 0 }}>
              当前岗位
            </label>
            <select
              className="select"
              value={activeJobId ?? ''}
              onChange={(e) => setActiveJobId(e.target.value)}
            >
              {jobs.length === 0 && <option value="">（未配置岗位）</option>}
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>

          <div className="result-actions">
            <button className="btn btn-outline" onClick={startScoring} disabled={scoring || resumes.length === 0}>
              <SparklesIcon /> 开始筛选
            </button>
            <button
              className="btn btn-outline"
              onClick={rescoreAll}
              disabled={scoring || resumes.length === 0}
            >
              <RefreshIcon /> 重新筛选全部
            </button>
            <button
              className="btn btn-primary"
              onClick={() => exportExcel(resumes, activeJob?.title)}
              disabled={scoredCount === 0}
            >
              <DownloadIcon /> 导出 Excel
            </button>
            <button
              className="btn btn-outline"
              onClick={() => exportCSV(resumes, activeJob?.title)}
              disabled={scoredCount === 0}
            >
              <DownloadIcon /> 导出 CSV
            </button>
          </div>
        </div>

        <div className="result-summary">
          <span>共 {resumes.length} 份简历</span>
          <span>·</span>
          <span>已评分 {scoredCount} 份</span>
          {scoredCount > 0 && (
            <>
              <span>·</span>
              <span>
                平均匹配度 <b style={{ color: scoreColor(avgScore) }}>{avgScore}</b>
              </span>
            </>
          )}
        </div>

        {error && <div className="alert alert-error" style={{ marginTop: 12 }}>{error}</div>}

        {scoring && progress && (
          <div className="scoring-box">
            <div className="scoring-box-head">
              <span className="spinner dark" />
              <span>
                正在评分 {progress.current}/{progress.total}
              </span>
              <span className="scoring-name">{progress.name}</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  transform: `scaleX(${progress.current / Math.max(1, progress.total)})`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {compareCandidates.length >= 2 && <CompareChart candidates={compareCandidates} />}

      {resumes.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <SearchIcon />
            </div>
            <p>还没有简历，请先前往「简历导入」上传或粘贴简历</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/import')}>
              去导入简历
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="sort-bar">
              <span className="card-title" style={{ padding: '0 16px' }}>
                候选人排名
              </span>
              <div className="sort-tabs">
                <button
                  className={`sort-tab${sortBy === 'score' ? ' active' : ''}`}
                  onClick={() => setSortBy('score')}
                >
                  按匹配度
                </button>
                <button
                  className={`sort-tab${sortBy === 'name' ? ' active' : ''}`}
                  onClick={() => setSortBy('name')}
                >
                  按姓名
                </button>
              </div>
            </div>

            <div className="result-list">
              {ranked.scored.map((r, i) => {
                const result = r.result!
                const matchedCount = result.skillMatches.filter((s) => s.matched).length
                return (
                  <div
                    key={r.id}
                    className="result-item"
                    onClick={() => navigate(`/results/${r.id}`)}
                  >
                    <div className={`rank-badge${i === 0 ? ' top1' : i === 1 ? ' top2' : i === 2 ? ' top3' : ''}`}>
                      {i + 1}
                    </div>
                    <ScoreRing score={r.effectiveScore} size={56} />
                    <div className="result-item-main">
                      <div className="result-item-name">
                        {r.parsed?.name ?? r.fileName}
                        <span className={`tag ${RECO_CLASS[r.effectiveRecommendation]}`}>
                          {r.effectiveRecommendation}
                        </span>
                      </div>
                      <div className="result-item-meta">
                        {r.parsed?.yearsOfExperience != null && r.parsed.yearsOfExperience >= 0
                          ? `${r.parsed.yearsOfExperience} 年经验`
                          : '经验未知'}
                        {' · '}
                        {r.parsed?.education && r.parsed.education !== '未知'
                          ? r.parsed.education
                          : '学历未知'}
                        {' · '}
                        技能匹配 {matchedCount}/{result.skillMatches.length}
                      </div>
                      <div className="result-item-skills">
                        {result.skillMatches.map((sm) => (
                          <span
                            key={sm.skill}
                            className={`tag ${
                              sm.matched
                                ? 'tag-success'
                                : sm.related && sm.related.length > 0
                                  ? 'tag-warning'
                                  : 'tag-danger'
                            }`}
                            title={
                              sm.matched
                                ? undefined
                                : sm.related && sm.related.length > 0
                                  ? `相关技能：${sm.related.join('、')}`
                                  : undefined
                            }
                          >
                            {sm.matched ? (
                              <CheckIcon width={11} height={11} />
                            ) : sm.related && sm.related.length > 0 ? (
                              <span aria-hidden>〜</span>
                            ) : (
                              <XIcon width={11} height={11} />
                            )}
                            {sm.skill}
                          </span>
                        ))}
                      </div>
                      {result.reasons.length > 0 && (
                        <div className="result-item-reason">
                          <KeywordHighlight text={result.reasons[0]} keywords={highlightKeywords} />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}

              {ranked.unscored.map((r) => (
                <div key={r.id} className="result-item unscored" onClick={() => navigate(`/results/${r.id}`)}>
                  <div className="rank-badge">–</div>
                  <div className="result-item-main">
                    <div className="result-item-name">
                      {r.fileName}
                      {r.status === 'error' ? (
                        <span className="tag tag-danger">解析/评分失败</span>
                      ) : (
                        <span className="tag tag-warning">未评分</span>
                      )}
                    </div>
                    <div className="result-item-meta">点击「开始筛选」进行评分</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
