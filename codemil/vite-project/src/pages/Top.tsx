"use client"

import { useState,useCallback, useEffect } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { resolveAvatarUrl } from "@/lib/profile";


export default function TopPage() {
  const { user } = useAuth()
  // 旧タブ表示は廃止（画像デザインのカード表示に変更）

  type ApiProfile = {
    displayName: string | null;
    username: string | null;
    avatarFilename?: string | null;
    photoURL?: string | null;
    level?: number | null;
    backgroundFilename?: string | null;
  }


  const [profileName, setProfileName] = useState<string | null>(null)
  const [textbookProgress, setTextbookProgress] = useState<number>(0)
  const [drillProgress, setDrillProgress] = useState<number>(0)
  const [textbookCompletedCount, setTextbookCompletedCount] = useState<number>(0)
  const [drillCompletedCount, setDrillCompletedCount] = useState<number>(0)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null)
  const [perfectCount, setPerfectCount] = useState<number>(0)
  // ランキングページのコードを流用：上位10取得しトップページでは上位3のみ表示

  const fetchProfileName = useCallback(async () => {
    if (!user) { setProfileName(null); setAvatarUrl(null); setBackgroundUrl(null); return }
    try {
      const token = await user.getIdToken()
      const res = await fetch("/api/profile", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        setProfileName(null)
        setAvatarUrl(user.photoURL ?? null)
        setBackgroundUrl(null)
        return
      }
      const data: ApiProfile = await res.json()
      const name =
        (data.displayName && data.displayName.trim()) ||
        (data.username && data.username.trim()) ||
        null
      setProfileName(name)
      setAvatarUrl(
        resolveAvatarUrl(
          { avatarFilename: data.avatarFilename ?? null, photoURL: data.photoURL ?? null },
          user.photoURL ?? null
        )
      )
      setBackgroundUrl(data.backgroundFilename ? `/${data.backgroundFilename}` : null)
    } catch {
      setProfileName(null)
      setAvatarUrl(user?.photoURL ?? null)
      setBackgroundUrl(null)
    }
  }, [user])


  useEffect(() => { void fetchProfileName() }, [fetchProfileName])

  // 満点（100点）獲得問題総数取得
  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        if (!user) { if (!aborted) setPerfectCount(0); return }
        const token = await user.getIdToken()
        const r = await fetch('/api/questions/perfectCount/me', {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        })
        if (!r.ok) { if (!aborted) setPerfectCount(0); return }
        const j = await r.json()
        const value = typeof j.perfectCount === 'number' ? j.perfectCount : 0
        if (!aborted) setPerfectCount(value)
      } catch {
        if (!aborted) setPerfectCount(0)
      }
    })()
    return () => { aborted = true }
  }, [user])

  // 期間限定ランキング（トップページ簡易表示用）
  function Medal({ rank, className = "" }: { rank: number; className?: string }) {
    if (rank === 1) return <span title="Gold" role="img" aria-label="Gold medal" className={className}>🥇</span>
    if (rank === 2) return <span title="Silver" role="img" aria-label="Silver medal" className={className}>🥈</span>
    if (rank === 3) return <span title="Bronze" role="img" aria-label="Bronze medal" className={className}>🥉</span>
    return <span className={`text-slate-400 tabular-nums ${className}`}>#{rank}</span>
  }

  type RankRow = {
      user_id: number;
      name: string;
      total_score: number;
      total_time: number; // 秒
      rank: number;
      avatar_filename?: string | null;
  };

  const [top, setTop] = useState<RankRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errTop, setErrTop] = useState<string | null>(null)

  useEffect(() => {
    (async () => {
      setLoading(true)
      try {
        const r = await fetch('/api/ranking/top', { credentials: 'include' })
        if (!r.ok) throw new Error(await r.text())
        const j = await r.json()
        setTop(j.top ?? [])
      } catch (e: any) {
        setErrTop(e?.message ?? String(e))
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  // 進捗（教科書/ドリル）を取得
  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        // 未ログインなら0%
        if (!user) {
          if (!aborted) { setTextbookProgress(0); setDrillProgress(0) }
          return
        }
        const token = await user.getIdToken()

        // 教科書: 完了レッスンID一覧から全体割合を算出（総レッスン数は現状14）
        try {
          const r = await fetch("/api/textbooks/progress/me", { headers: { Authorization: `Bearer ${token}` } })
          if (r.ok) {
            const j = await r.json()
            const completedIds: number[] = Array.isArray(j.completedIds) ? j.completedIds : []
            const TOTAL_LESSONS = 14 // TODO: 章構成変更時は更新
            const pct = Math.max(0, Math.min(100, Math.round((completedIds.length / TOTAL_LESSONS) * 100)))
            if (!aborted) {
              setTextbookProgress(pct)
              setTextbookCompletedCount(completedIds.length)
            }
          } else {
            if (!aborted) setTextbookProgress(0)
          }
        } catch {
          if (!aborted) setTextbookProgress(0)
        }

        // ドリル: 1..15 を候補に存在チェック→存在するIDに対して progress を確認して割合を算出
        try {
          const maxId = 15
          const ids = await Promise.all(
            Array.from({ length: maxId }, (_, i) => i + 1).map(async (id) => {
              try {
                const res = await fetch(`/api/drill/${id}`, { credentials: "include" })
                return res.ok ? id : null
              } catch { return null }
            })
          )
          const existingIds = ids.filter((x): x is number => x != null)
          if (existingIds.length === 0) { if (!aborted) setDrillProgress(0); return }

          const results = await Promise.all(
            existingIds.map(async (id) => {
              try {
                const res = await fetch(`/api/drill/${id}/progress`, { headers: { Authorization: `Bearer ${token}` } })
                if (!res.ok) return false
                const j = await res.json()
                return !!j?.completed_at
              } catch { return false }
            })
          )
          const done = results.filter(Boolean).length
          const pct = Math.max(0, Math.min(100, Math.round((done / existingIds.length) * 100)))
          if (!aborted) {
            setDrillProgress(pct)
            setDrillCompletedCount(done)
          }
        } catch {
          if (!aborted) setDrillProgress(0)
        }
      } catch {
        if (!aborted) { setTextbookProgress(0); setDrillProgress(0) }
      }
    })()
    return () => { aborted = true }
  }, [user])

  const displayName = (() => {
    if (!user) return "ゲスト"
    if (profileName) return profileName
    if (user.displayName && user.displayName.trim()) return user.displayName
    const email = (user.email ?? "").trim()
    if (email.includes("@")) return email.split("@")[0]
    return "ユーザー"
  })()

    return (
    <div id="app-content" className="md:mt-1 min-h-[calc(100vh-3.5rem)] flex flex-col">
      {/* 2カラム: 左=挨拶/ユーザー名/吹き出し, 右=カード（画像のデザイン） */}
      <div className="md:px-2 flex flex-col lg:flex-row items-stretch flex-1 top-layout">
        {/* 左カラム */}
        <div className="lg:w-[52%] lg:flex-shrink-0 top-left-box flex flex-col min-h-[80vh] overflow-hidden whiteboard-surface minh-ipad6-landscape">
            {/* プロフィール要約バー */}
            <div className="flex items-center gap-6 px-2">
              <div className="flex flex-col items-center min-w-full">
                <div className="relative w-full h-[24vh] rounded-2xl border border-gray-200 overflow-hidden bg-gray-50">
                  {/* 背景 */}
                  {backgroundUrl ? (
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: `url(${backgroundUrl})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400">
                    </div>
                  )}

                  {/* アバター（中央） */}
                  <img
                    src={avatarUrl ?? `${import.meta.env.BASE_URL}default.png`}
                    alt={displayName}
                    className="
                      absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
                      w-15 h-15 sm:w-20 sm:h-20 rounded-full object-cover
                      border border-gray-200 ring-2 ring-white bg-white shadow-md
                    "
                    onError={(e) => {
                      const el = e.currentTarget as HTMLImageElement
                      el.src = `${import.meta.env.BASE_URL}default.png`
                    }}
                  />
                </div>

                {/* 名前 */}
                <div className="min-w-0">
                  <div className="top-header-text text-gray-800 text-center truncate">
                    {displayName}
                  </div>
                </div>
              </div>
            </div>


          {/* ランキング + 進捗横並び (高さ揃え) */}
          <div className="mt-2 flex flex-col gap-4 md:flex-row items-stretch">
            {/* ランキングカード */}
            <div className="flex-1 bg-white/80 border border-amber-300 rounded-2xl p-5 shadow-sm flex flex-col">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🏆</span>
                  <span className="font-bold text-base text-amber-700">期間限定問題ランキング</span>
                </div>
              </div>
              {loading ? (
                <div className="text-sm text-gray-500">読み込み中…</div>
              ) : errTop ? (
                <div className="text-sm text-rose-600 break-all">取得エラー: {errTop}</div>
              ) : top.length === 0 ? (
                <div className="text-sm text-gray-500">該当者なし</div>
              ) : (
                <ul className="divide-y divide-amber-100 text-sm md:text-base">
                  {top.slice(0,3).map(r => (
                    <li key={r.user_id} className="py-2 flex items-center gap-3">
                      <Medal rank={r.rank} className="text-xl" />
                      <img
                        src={`/${r.avatar_filename || 'default.png'}`}
                        alt={r.name}
                        className="w-10 h-10 rounded-full object-cover border border-gray-200"
                      />
                      <span className="font-semibold text-gray-800 truncate max-w-[9rem]">{r.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            <Link to="/ranking" className="text-xs md:text-sm text-amber-600 hover:underline text-end">もっと見る</Link>
            </div>
            <div className="flex-1 flex flex-col gap-2">
              <div className="bg-white/70 border border-gray-200 rounded-2xl p-4 shadow-sm flex-1 flex flex-col">
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span className="font-semibold text-gray-700">きょうかしょの進捗</span>
                  <span className="font-bold text-gray-800">{textbookProgress}%</span>
                </div>
                <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-violet-500 transition-all duration-500" style={{ width: `${textbookProgress}%` }} />
                </div>
              </div>
              <div className="bg-white/70 border border-gray-200 rounded-2xl p-4 shadow-sm flex-1 flex flex-col">
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span className="font-semibold text-gray-700">ドリルの進捗</span>
                  <span className="font-bold text-gray-800">{drillProgress}%</span>
                </div>
                <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${drillProgress}%` }} />
                </div>
              </div>
              <div className="bg-white/70 border border-gray-200 rounded-2xl p-4 shadow-sm flex-1 flex flex-col items-center justify-center">
                <div className="text-sm text-gray-600 font-semibold mb-1">せいかいもんだいすう</div>
                <div className="text-2xl font-bold text-violet-600 tabular-nums">{perfectCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 右カラム：ホワイトボード + 付箋メニュー */}
        <div className="menu-panel lg:w-[48%] top-right-box min-h-[80vh] overflow-hidden whiteboard-surface minh-ipad6-landscape">
          <div className="menu-grid h-full text-center">
            {/* ノート風デザイン*/}
            <div className="menu-bg-note minh-ipad6-landscape">
              <div className="menu-title">がくしゅうメニュー</div>
              <div className="menu-postit" data-note="1" style={{ ['--accent' as any]: '#ff8b9b' }} onClick={() => window.location.href='/textbook'}>
                <span>きょうかしょ</span>
              </div>
              <div className="menu-postit" data-note="2" style={{ ['--accent' as any]: '#ffe08a' }} onClick={() => window.location.href='/drill'}>
                <span>ドリル</span>
              </div>
              <div className="menu-postit" data-note="3" style={{ ['--accent' as any]: '#7dd3ff' }} onClick={() => window.location.href='/question'}>
                <span>もんだいしゅう</span>
              </div>
              <div className="menu-postit" data-note="1" style={{ ['--accent' as any]: '#8a9bff' }} onClick={() => window.location.href='/notepad'}>
                <span>じゆうちょう</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}