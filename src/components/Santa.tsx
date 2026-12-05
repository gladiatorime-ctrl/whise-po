import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'

/**
 * Санта на санях один раз пролетает через экран — только на главной странице
 * и не чаще одного раза в 6 часов на устройстве. Показывается в новогодний сезон
 * (см. isNewYearSeason), отключается в настройках и при prefers-reduced-motion.
 * Не перехватывает клики.
 */
const KEY = 'nalichie.santa'
const COOLDOWN_MS = 6 * 60 * 60 * 1000
const DELAY_MS = 5000

function canFly(): boolean {
  try {
    const last = Number(localStorage.getItem(KEY) ?? 0)
    return !last || Date.now() - last > COOLDOWN_MS
  } catch {
    return true
  }
}

function markFlown() {
  try {
    localStorage.setItem(KEY, String(Date.now()))
  } catch {
    /* хранилище недоступно */
  }
}

export default function Santa() {
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  const [flying, setFlying] = useState(false)

  useEffect(() => {
    if (!onHome) {
      setFlying(false)
      return
    }
    if (!canFly()) return
    const id = window.setTimeout(() => {
      markFlown()
      setFlying(true)
    }, DELAY_MS)
    return () => window.clearTimeout(id)
  }, [onHome])

  if (!onHome || !flying) return null

  return (
    <div
      aria-hidden="true"
      className="santa-fly pointer-events-none fixed left-0 top-24 z-20 w-[300px] md:top-28 md:w-[380px]"
      style={{ animation: 'santa-pass 18s linear 0s 1 both', transform: 'translateX(-340px)' }}
      onAnimationEnd={() => setFlying(false)}
    >
      <div style={{ animation: 'santa-bob 2.6s ease-in-out infinite' }}>
        <svg viewBox="0 0 380 150" className="h-auto w-full overflow-visible drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]">
          {/* волшебный след */}
          {[
            [-14, 96, 3.2, 0],
            [-36, 108, 2.4, 0.4],
            [-58, 92, 3.6, 0.8],
            [-80, 112, 2.2, 0.2],
            [-104, 100, 3, 0.6],
          ].map(([cx, cy, r, d]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} fill="#fde68a">
              <animate attributeName="opacity" values="0.15;1;0.15" dur="1.4s" begin={`${d}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {/* упряжь */}
          <path d="M178 84 Q215 70 258 80" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="5 4" />
          {/* олень */}
          <g>
            <path d="M246 100 L226 118 M262 102 L252 124" stroke="#7c4a2a" strokeWidth="6" strokeLinecap="round" />
            <path d="M300 100 L322 114 M314 94 L338 100" stroke="#7c4a2a" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="281" cy="88" rx="38" ry="19" fill="#9a6338" />
            <ellipse cx="281" cy="96" rx="30" ry="9" fill="#c28a58" opacity=".6" />
            <path d="M246 82 Q238 74 240 66" fill="none" stroke="#9a6338" strokeWidth="6" strokeLinecap="round" />
            <path d="M306 76 L326 54" stroke="#9a6338" strokeWidth="12" strokeLinecap="round" />
            <ellipse cx="338" cy="50" rx="15" ry="12" fill="#9a6338" />
            <circle cx="352" cy="53" r="5" fill="#ef4444" />
            <circle cx="352" cy="53" r="9" fill="#ef4444" opacity=".25" />
            <circle cx="336" cy="46" r="2" fill="#111" />
            <path d="M330 40 Q326 26 316 20 M326 30 L338 22 M336 38 Q338 24 350 16 M340 28 L352 28" fill="none" stroke="#e8d5b0" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          {/* сани */}
          <path d="M18 118 H168 Q192 118 190 94" fill="none" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
          <path d="M44 118 V102 M120 118 V102 M160 118 V100" stroke="#fbbf24" strokeWidth="4" />
          <path d="M22 76 H168 Q176 76 172 90 Q166 104 150 104 H44 Q26 104 22 88 Z" fill="#dc2626" />
          <path d="M22 86 H174" stroke="#fbbf24" strokeWidth="3" />
          <path d="M22 76 Q18 66 28 64 H40 V76" fill="#b91c1c" />
          {/* мешок с подарками */}
          <ellipse cx="52" cy="62" rx="26" ry="22" fill="#a16207" />
          <path d="M40 44 Q52 36 64 44 L60 52 H44 Z" fill="#854d0e" />
          <path d="M46 44 H58" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" />
          <rect x="30" y="58" width="14" height="14" rx="2" fill="#22c55e" transform="rotate(-10 37 65)" />
          <rect x="68" y="50" width="12" height="12" rx="2" fill="#3b82f6" transform="rotate(12 74 56)" />
          {/* Санта */}
          <ellipse cx="116" cy="62" rx="24" ry="26" fill="#ef4444" />
          <rect x="96" y="66" width="40" height="6" fill="#111" />
          <rect x="111" y="64" width="10" height="10" rx="1.5" fill="#fbbf24" />
          <circle cx="116" cy="30" r="14" fill="#f8c9a0" />
          <path d="M101 34 Q116 70 131 34 Q124 46 116 46 Q108 46 101 34Z" fill="#fff" />
          <circle cx="116" cy="34" r="4" fill="#fff" />
          <circle cx="111" cy="28" r="1.7" fill="#111" />
          <circle cx="122" cy="28" r="1.7" fill="#111" />
          <circle cx="116" cy="31" r="2.6" fill="#f08a7a" />
          <path d="M101 25 Q104 4 128 8 Q142 12 146 24 Q134 14 120 20 Q108 24 101 25Z" fill="#ef4444" />
          <path d="M100 26 Q116 18 132 26 L131 31 Q116 24 101 31Z" fill="#fff" />
          <circle cx="147" cy="25" r="5" fill="#fff" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0 134 66;-16 134 66;0 134 66" dur="1.2s" repeatCount="indefinite" />
            <path d="M134 66 Q150 66 160 74" fill="none" stroke="#ef4444" strokeWidth="9" strokeLinecap="round" />
            <circle cx="161" cy="75" r="5" fill="#fff" />
          </g>
        </svg>
      </div>
    </div>
  )
}
