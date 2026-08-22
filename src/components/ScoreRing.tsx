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
  const color = scoreColor(score)
  const offset = circ * (1 - Math.max(0, Math.min(100, score)) / 100)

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
      <span className="score-num">{score}</span>
    </div>
  )
}
