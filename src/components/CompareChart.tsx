import { useState } from 'react'
import type { CriterionAssessment } from '../types'

export interface CompareCandidate {
  id: string
  name: string
  assessments: CriterionAssessment[]
}

const DIMENSIONS = ['技能匹配', '工作经验', '学历']
const PALETTE = ['#2563eb', '#16a34a', '#d97706']

interface CompareChartProps {
  candidates: CompareCandidate[]
}

export default function CompareChart({ candidates }: CompareChartProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  function toggle(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 3) return prev
      return [...prev, id]
    })
  }

  const selected = candidates.filter((c) => selectedIds.includes(c.id))

  function dimScore(c: CompareCandidate, dim: string): number {
    return c.assessments.find((a) => a.label === dim)?.score ?? 0
  }

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">候选人对比</span>
        <span className="hint">
          选择 2–3 名候选人，对比三项维度得分（{selectedIds.length}/3）
        </span>
      </div>

      {candidates.length === 0 ? (
        <p className="hint">暂无已评分候选人，完成评分后即可对比</p>
      ) : (
        <>
          <div className="compare-picker">
            {candidates.map((c) => {
              const active = selectedIds.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`compare-chip${active ? ' active' : ''}`}
                  onClick={() => toggle(c.id)}
                >
                  {c.name}
                </button>
              )
            })}
          </div>

          {selected.length >= 2 ? (
            <div className="compare-chart">
              <div className="compare-legend">
                {selected.map((c, i) => (
                  <span key={c.id} className="compare-legend-item">
                    <i style={{ background: PALETTE[i % PALETTE.length] }} />
                    {c.name}
                  </span>
                ))}
              </div>
              <div className="compare-groups">
                {DIMENSIONS.map((dim) => (
                  <div key={dim} className="compare-group">
                    <div className="compare-bars">
                      {selected.map((c, i) => {
                        const score = dimScore(c, dim)
                        return (
                          <div key={c.id} className="compare-bar-col">
                            <span className="compare-bar-val">{score}</span>
                            <div
                              className="compare-bar"
                              style={{
                                height: `${Math.max(2, score)}%`,
                                background: PALETTE[i % PALETTE.length],
                              }}
                            />
                          </div>
                        )
                      })}
                    </div>
                    <div className="compare-group-title">{dim}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="hint">请至少选择 2 名候选人以显示对比图</p>
          )}
        </>
      )}
    </div>
  )
}
