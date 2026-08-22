import { useEffect, useRef, useState } from 'react'

interface ScoreRingProps {
  score: number
  size?: number
}

export function scoreColor(score: number): string {
  if (score >= 80) return '#16a34a'
  if (score >= 65) return '#2563eb'
  if (score >= 50) return '#d97706'
  return '#dc2626'
}

export default function ScoreRing({ score, size = 64 }: ScoreRingProps) {
  const stroke = 6
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r

  // 数字从当前值平滑滚动到目标值（首次挂载从 0 开始），圆弧同步填充
  const [display, setDisplay] = useState(0)
  const displayRef = useRef(0)

  useEffect(() => {
    const from = displayRef.current
    const to = Math.max(0, Math.min(100, Math.round(score)))
    if (from === to) return
    const duration = 1000 // 约 1 秒
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3) // easeOutCubic
      const val = Math.round(from + (to - from) * eased)
      displayRef.current = val
      setDisplay(val)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [score])

  const color = scoreColor(display)
  const offset = circ * (1 - Math.max(0, Math.min(100, display)) / 100)

  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="score-num">{display}</span>
    </div>
  )
}
