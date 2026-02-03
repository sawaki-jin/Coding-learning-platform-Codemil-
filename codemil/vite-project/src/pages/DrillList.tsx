"use client"

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { drillTitles } from "./drills/titles"

type Level = "やさしい" | "ふつう" | "むずかしい"

type Drill = {
  id: number
  title: string
  level: Level
}

// difficulty(DB)を正規化
const normalizeDifficulty = (raw: unknown): Level => {
  if (raw == null) return "むずかしい"
  if (typeof raw === "number") {
    if (raw <= 1) return "やさしい"
    if (raw === 2) return "ふつう"
    return "むずかしい"
  }
  const s = String(raw).toLowerCase()
  if (s.includes("やさ") || s.includes("easy")) return "やさしい"
  if (s.includes("ふつ") || s.includes("普") || s.includes("normal") || s.includes("medium")) return "ふつう"
  if (s.includes("むず") || s.includes("難") || s.includes("hard")) return "むずかしい"
  return "むずかしい"
}

export default function DrillList() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [overallProgress, setOverallProgress] = useState<number>(0)
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set())
  const [drills, setDrills] = useState<Drill[]>([])

  // ドリル情報をAPIから取得（/api/drill/:id を 1..15 でループ）。
  // 備考: 最大ID(15)は仮。将来APIに一覧エンドポイントができたら差し替え。
  useEffect(() => {
    let aborted = false
    const load = async () => {
      try {
        const maxId = 15
        const results = await Promise.all(
          Array.from({ length: maxId }, (_, i) => i + 1).map(async (id) => {
            try {
              const res = await fetch(`/api/drill/${id}`, { credentials: "include" })
              if (!res.ok) return null
              const data = await res.json()
              const apiId = Number((data as any)?.drill_id ?? id)
              const title = String(drillTitles[apiId] ?? data?.title ?? `Drill ${apiId}`)
              const level = normalizeDifficulty((data as any)?.difficulty)
              return { id: apiId, title, level } as Drill
            } catch {
              return { id, title: String(drillTitles[id] ?? `Drill ${id}`), level: "むずかしい" } as Drill
            }
          })
        )
        const list = results.filter(Boolean) as Drill[]
        if (!aborted) setDrills(list)
      } catch {
        if (!aborted) setDrills([])
      }
    }
    void load()
    return () => { aborted = true }
  }, [])

  // DBから進捗を取得して、選択中難易度の平均進捗(%)を算出する
  useEffect(() => {
    let aborted = false
    const load = async () => {
      try {
        const list = drills
        if (list.length === 0) {
          if (!aborted) setOverallProgress(0)
          if (!aborted) setCompletedIds(new Set())
          return
        }
        // 未ログインなら0%
        if (!user) {
          if (!aborted) setOverallProgress(0)
          if (!aborted) setCompletedIds(new Set())
          return
        }
        const token = await user.getIdToken()
        const results = await Promise.all(
          list.map(async (d) => {
            try {
              const res = await fetch(`/api/drill/${d.id}/progress`, {
                headers: { Authorization: `Bearer ${token}` },
              })
              if (!res.ok) return false
              const data = await res.json()
              return !!data?.completed_at
            } catch {
              return false
            }
          })
        )
        const completedCount = results.filter(Boolean).length
        const percent = Math.round((completedCount / list.length) * 100)
        if (!aborted) setOverallProgress(percent)
        if (!aborted) {
          const ids = new Set<number>()
          results.forEach((ok, i) => { if (ok) ids.add(list[i].id) })
          setCompletedIds(ids)
        }
      } catch {
        if (!aborted) setOverallProgress(0)
        if (!aborted) setCompletedIds(new Set())
      }
    }
    if (drills.length > 0) void load()
    return () => { aborted = true }
  }, [drills, user])

  const levelConfig = {
    やさしい: {
      badgeColor: "bg-green-100 text-green-700 border-green-200",
      barColor: "bg-green-400",
      icon: "🌱",
    },
    ふつう: {
      badgeColor: "bg-yellow-100 text-yellow-700 border-yellow-200",
      barColor: "bg-yellow-400",
      icon: "🌿",
    },
    むずかしい: {
      badgeColor: "bg-red-100 text-red-700 border-red-200",
      barColor: "bg-red-400",
      icon: "🌸",
    },
  } as const

  // 並び替え（難易度/状態）
  const [sortKey, setSortKey] = useState<
    "default" | "level-asc" | "level-desc" | "status-asc" | "status-desc"
  >("default")
  const levelRank: Record<Level, number> = { やさしい: 0, ふつう: 1, むずかしい: 2 }
  const sorted = [...drills].sort((a, b) => {
    if (sortKey === "level-asc") return levelRank[a.level] - levelRank[b.level]
    if (sortKey === "level-desc") return levelRank[b.level] - levelRank[a.level]
    if (sortKey === "status-asc") {
      const va = completedIds.has(a.id) ? 1 : 0
      const vb = completedIds.has(b.id) ? 1 : 0
      return va - vb
    }
    if (sortKey === "status-desc") {
      const va = completedIds.has(a.id) ? 1 : 0
      const vb = completedIds.has(b.id) ? 1 : 0
      return vb - va
    }
    return a.id - b.id
  })

  return (
    <div className="min-h-screen p-4">
      {/* 一覧コンテナ */}
      <div className="max-w-5xl mx-auto">
        <div className={`border-2 rounded-lg shadow-2xl p-8 bg-gradient-to-br from-white via-gray-50 to-gray-100 relative overflow-hidden`}>
          {/* ドリルの学習内容（テーブル型） */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <div className="w-6 h-6 bg-gray-800 rounded-full text-white text-sm flex items-center justify-center">📝</div>
              学習内容（ドリル）
            </h3>
            <div className="flex items-center gap-2 text-sm">
              <label className="text-gray-600">並び替え:</label>
              <select
                className="px-2 py-1 border rounded-lg bg-white"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as any)}
                aria-label="並び替え"
              >
                <option value="default">デフォルト（ID順）</option>
                <option value="level-asc">難易度（やさしい→むずかしい）</option>
                <option value="level-desc">難易度（むずかしい→やさしい）</option>
                <option value="status-asc">状態（未学習→完了）</option>
                <option value="status-desc">状態（完了→未学習）</option>
              </select>
            </div>
          </div>

          <div className="mb-6">
              <div className="overflow-x-auto">
                <table className="min-w-full border rounded-lg overflow-hidden bg-white">
                  <thead className="bg-gray-100 text-gray-700">
                    <tr>
                      <th className="text-left text-sm font-semibold px-4 py-3 border-b text-center">No</th>
                      <th className="text-left text-sm font-semibold px-4 py-3 border-b">タイトル</th>
                      <th className="text-left text-sm font-semibold px-4 py-3 border-b">難易度</th>
                      <th className="text-left text-sm font-semibold px-4 py-3 border-b">状態</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((d) => {
                      const isDone = completedIds.has(d.id)
                      return (
                        <tr key={d.id} className={`border-b last:border-b-0 ${isDone ? "bg-emerald-50" : ""}`}>
                          <td className="px-4 py-3 text-base text-gray-600 text-center">{d.id}</td>
                          <td className="px-4 py-3">
                            <button onClick={() => navigate(`/drill/${d.id}`)} className={`text-left font-medium text-base hover:underline ${isDone ? "text-gray-600" : "text-gray-800"}`}>{d.title}</button>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${levelConfig[d.level].badgeColor}`}>
                              <span>{levelConfig[d.level].icon}</span>
                              <span>{d.level}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {isDone ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold">✅ 完了</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border bg-amber-100 text-amber-800 border-amber-300 font-semibold">🕓 未学習</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
          </div>

          {/* 進捗バー（全体） */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span>進捗</span>
              <span className="font-medium">{overallProgress}%</span>
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <div className={`h-full bg-blue-500 transition-all duration-300`} style={{ width: `${overallProgress}%` }} />
            </div>
          </div>

          {/* CTAボタン（続きから/最初から） */}
          <div className="text-center">
            {(() => {
              const firstId = drills[0]?.id
              const next = drills.find((d) => !completedIds.has(d.id))?.id ?? firstId
              return (
                <button onClick={() => next && navigate(`/drill/${next}`)} className={`bg-blue-500 hover:opacity-90 text-white font-black text-xl px-8 py-4 rounded-2xl shadow-lg transition-all hover:scale-105 hover:shadow-xl mx-auto`}>
                  {completedIds.size > 0 && completedIds.size < drills.length ? "続きから" : "始める"}
                </button>
              )
            })()}
          </div>
        </div>
      </div>
    </div>
  )
}
