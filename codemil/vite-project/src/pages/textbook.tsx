// src/pages/textbook/index.tsx など（あなたの一覧ページ）
"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { getAuth } from "firebase/auth"
import { Star, Clock, ChevronRight, CheckCircle, Play, CircleCheckBig } from "lucide-react"

type Chapter = {
  id: number
  title: string
  subtitle: string
  description: string
  contents: string[]
  icon: string
  color: string
  paperColor: string
  borderColor: string
  accentColor: string
  estimatedTime: string
  difficulty: string
}

type ChapterProgress = {
  chapterId: number
  completed: boolean
  currentLesson: number
  totalLessons: number
  firstLessonIndex: number
  nextResumeIndex: number
}

export default function Textbook() {
  const [activeChapter, setActiveChapter] = useState(0)
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const contentWrapperRef = useRef<HTMLDivElement | null>(null) // 新しいref
  const [scale, setScale] = useState(1);
  const paperRefs = useRef<Array<HTMLDivElement | null>>([])
  const [maxPaperHeight, setMaxPaperHeight] = useState<number>(0)


  useEffect(() => {
    const calculateScale = () => {
      if (contentWrapperRef.current && containerRef.current) {
        const containerHeight = containerRef.current.clientHeight;
        
        // 固定の高さを基準にする (例: 800px)
        const baseHeight = 800;

        if (containerHeight < baseHeight) {
            const newScale = containerHeight / baseHeight;
            setScale(newScale);
        } else {
            setScale(1);
        }
      }
    };

    // 初期表示時とウィンドウリサイズ時に計算
    calculateScale();
    window.addEventListener('resize', calculateScale);

    return () => {
      window.removeEventListener('resize', calculateScale);
    };
  }, []); // このeffectはマウント時に一度だけ実行


  // カリキュラム：0章(0,1) / 1章(2,3) / 2章(4,5) / 3章(6,7) / 4章(8,9,10) / 5章(11,12) / 6章(13,14)
  const chapters: Chapter[] = [
  {
    id: 0,
    title: "プログラミングの入口",
    subtitle: "はじめの一歩",
    description: "アルゴリズムって何？このサイト（ビジュアルエディタ）の歩き方を確認します。",
    contents: [
      "0. アルゴリズムとは何か",
      "1. サイトの使い方（ビジュアルエディタ）",
    ],
    icon: "🌟",
    color: "blue",
    paperColor: "bg-blue-50",
    borderColor: "border-blue-200",
    accentColor: "bg-blue-400",
    estimatedTime: "5分",
    difficulty: "かんたん",
  },
  {
    id: 1,
    title: "入出力と型のきほん",
    subtitle: "入口と出口、データの種類",
    description: "入力→計算→出力の流れと、文字列/数値/真偽の違いを学びます。",
    contents: [
      "2. 入出力（はじめての受け取り・見せ方）",
      "3. 型（文字列・数値・真偽）",
    ],
    icon: "🗂️",
    color: "green",
    paperColor: "bg-green-50",
    borderColor: "border-green-200",
    accentColor: "bg-green-400",
    estimatedTime: "10分",
    difficulty: "かんたん",
  },
  {
    id: 2,
    title: "変数と計算の基礎",
    subtitle: "覚える箱と四則演算",
    description: "変数（いれもの）で値を覚え、+ − × ÷ と計算の優先順位を理解します。",
    contents: [
      "4. 変数（いれもの）",
      "5. 四則演算と優先順位",
    ],
    icon: "📦",
    color: "purple",
    paperColor: "bg-purple-50",
    borderColor: "border-purple-200",
    accentColor: "bg-purple-400",
    estimatedTime: "10分",
    difficulty: "ふつう",
  },
  {
    id: 3,
    title: "比較・論理と if",
    subtitle: "くらべる・組み合わせる・えらぶ",
    description: "= ≠ ＜ ＞ と かつ/または/ではない を使って条件式を作り、if で分岐します。",
    contents: [
      "6. 演算子（比較・論理）と真偽",
      "7. if（もし〜なら）",
    ],
    icon: "🤔",
    color: "orange",
    paperColor: "bg-orange-50",
    borderColor: "border-orange-200",
    accentColor: "bg-orange-400",
    estimatedTime: "20分",
    difficulty: "ふつう",
  },
  {
    id: 4,
    title: "くり返しを使いこなす",
    subtitle: "while / for と途中でやめる",
    description: "条件つきの while、回数の for、そして break で途中終了する方法を学びます。",
    contents: [
      "8. while（条件つきのくり返し）",
      "9. for（回数が決まったくり返し）",
      "10. break（くり返しを途中でやめる）",
    ],
    icon: "🔁",
    color: "red",
    paperColor: "bg-red-50",
    borderColor: "border-red-200",
    accentColor: "bg-red-400",
    estimatedTime: "20分",
    difficulty: "ふつう",
  },
  {
    id: 5,
    title: "配列（ならべて覚える）",
    subtitle: "1列と表のデータを扱う",
    description: "順番つきの配列と、配列の中に配列を入れた多次元配列（表）を扱います。",
    contents: [
      "11. 配列（順番つきの箱）",
      "12. 多次元配列（表・マス目）",
    ],
    icon: "🧮",
    color: "teal",
    paperColor: "bg-teal-50",
    borderColor: "border-teal-200",
    accentColor: "bg-teal-400",
    estimatedTime: "30分",
    difficulty: "ちょっと難しい",
  },
  {
    id: 6,
    title: "関数",
    subtitle: "処理に名前をつける",
    description: "関数で処理をまとめ、必要なら値を返します。",
    contents: [
      "13. 関数（処理をひとまとめに）",
    ],
    icon: "🧩",
    color: "indigo",
    paperColor: "bg-indigo-50",
    borderColor: "border-indigo-200",
    accentColor: "bg-indigo-400",
    estimatedTime: "30分",
    difficulty: "チャレンジ"
  },
]

  // 全プリントの高さを計測し、最大値で固定
  useEffect(() => {
    const measureMaxHeight = () => {
      const heights = paperRefs.current.map((el) => (el ? el.scrollHeight : 0))
      const max = heights.length ? Math.max(...heights) : 0
      if (max && max !== maxPaperHeight) setMaxPaperHeight(max)
    }
    // 初期計測 + リサイズ対応
    measureMaxHeight()
    window.addEventListener("resize", measureMaxHeight)
    return () => window.removeEventListener("resize", measureMaxHeight)
  }, [chapters, completedIds, loading, maxPaperHeight])

  // 通し番号の基準（章ごとの先頭インデックス）
  const baseIndexOf = (chapterIndex: number) =>
    chapters.slice(0, chapterIndex).reduce((sum, c) => sum + c.contents.length, 0)

  const chapterProgressList: ChapterProgress[] = useMemo(() => {
    const list: ChapterProgress[] = []
    chapters.forEach((chapter, index) => {
      const total = chapter.contents.length
      const first = baseIndexOf(index)
      const indices = Array.from({ length: total }, (_, i) => first + i)
      const doneCount = indices.reduce((acc, id) => acc + (completedIds.has(id) ? 1 : 0), 0)
      const completed = doneCount === total
      const nextResume = indices.find((id) => !completedIds.has(id)) ?? first
      list.push({
        chapterId: chapter.id,
        completed,
        currentLesson: doneCount,
        totalLessons: total,
        firstLessonIndex: first,
        nextResumeIndex: nextResume,
      })
    })
    return list
  }, [chapters, completedIds])

  const getProgressInfo = (chapterId: number) => {
    const p = chapterProgressList.find((x) => x.chapterId === chapterId)
    return (
      p ?? {
        chapterId,
        completed: false,
        currentLesson: 0,
        totalLessons: 0,
        firstLessonIndex: 0,
        nextResumeIndex: 0,
      }
    )
  }

  const getDifficultyColor = (difficulty: string) => {
    const m: Record<string, string> = {
      "かんたん": "bg-green-100 text-green-800 border-green-300",
      "ふつう": "bg-yellow-100 text-yellow-800 border-yellow-300",
      "ちょっと難しい": "bg-orange-100 text-orange-800 border-orange-300",
      "チャレンジ": "bg-red-100 text-red-800 border-red-300",
    }
    return m[difficulty] || m["ふつう"]
  }

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      try {
        const auth = getAuth()
        const u = auth.currentUser
        if (!u) {
          setCompletedIds(new Set())
          setLoading(false)
          return
        }
        const token = await u.getIdToken()
        const r = await fetch("/api/textbooks/progress/me", {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        })
        if (!r.ok) throw new Error(await r.text())
        const j = await r.json()
        const ids: number[] = Array.isArray(j.completedIds) ? j.completedIds : []
        setCompletedIds(new Set(ids))
      } catch {
        setCompletedIds(new Set())
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <div ref={containerRef} className="h-[100vh] mt-3 md:mt-6 flex justify-center items-start">
      <div 
        ref={contentWrapperRef}
        className="relative max-w-4xl w-full"
        style={{ 
            transform: `scale(${scale})`,
            transformOrigin: 'top center',
            willChange: 'transform'
        }}
      >
        <div className="mx-auto">
          {/* 章タブ */}
          <div className="relative">
            <div className="flex gap-1 pb-2">
              {chapters.map((chapter, index) => {
                const progressInfo = getProgressInfo(chapter.id)
                return (
                  <button
                    key={chapter.id}
                    onClick={() => setActiveChapter(index)}
                    className={`
                      relative px-3 py-4 font-bold text-white transition-all duration-300 transform
                      ${chapter.accentColor}
                      ${activeChapter === index ? "translate-y-0 z-30 scale-110" : "translate-y-2 z-20 hover:translate-y-1"}
                             rounded-t-2xl flex-1 min-w-0 text-center
                    `}
                  >
                    <div className="flex items-center text-center">
                      <span className="text-xs">{chapter.icon}</span>
                      <span className="text-xs">{chapter.id}章</span>
                      {progressInfo.completed && <CheckCircle className="text-xs" />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* プリント */}
          <div className="relative">
            {chapters.map((chapter, index) => {
              const progressInfo = getProgressInfo(chapter.id)
              const baseIdx = chapterProgressList[index]?.firstLessonIndex ?? 0

              return (
                <div
                  key={chapter.id}
                  className={`${
                    activeChapter === index ? "relative" : "absolute inset-0"
                  } transition-all duration-400 transform ${
                    activeChapter === index ? "z-20 opacity-100" : `z-${10 - index} opacity-70`
                  }`}
                  style={{
                    transform:
                      activeChapter === index
                        ? "translate(0, 0) rotate(0deg)"
                        : `translate(${(index - activeChapter) * 8}px, ${(index - activeChapter) * 8}px) rotate(${(index - activeChapter) * 1}deg)`,
                  }}
                >
                  <div
                    ref={(el) => (paperRefs.current[index] = el)}
                    className={`${chapter.paperColor} ${chapter.borderColor} border-2 rounded-lg shadow-2xl p-6 bg-gradient-to-br from-white via-gray-50 to-gray-100 relative overflow-hidden`}
                    style={{ minHeight: maxPaperHeight ? `${maxPaperHeight}px` : undefined }}
                  >
                    {/* 完了/学習中バッジなどは元のまま */}

                    <div className="ml-8">
                      <div className="text-center mb-6 pb-4 border-b-2 border-gray-300">
                        <h2 className="text-2xl font-black text-gray-800 mb-2">
                          第{chapter.id}章: {chapter.title}
                        </h2>
                        <p className="text-lg text-gray-600 font-semibold">{chapter.subtitle}</p>
                        <p className="text-sm text-gray-500 mt-2">{chapter.description}</p>
                      </div>

                      {/* 学習内容（通し番号へリンク） */}
                      <div className="mb-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                          <div className="w-6 h-6 bg-gray-800 rounded-full text-white text-sm flex items-center justify-center">📝</div>
                          学習内容（教科書）
                        </h3>
                        <div className="space-y-2 pl-8">
                          {chapter.contents.map((content, contentIndex) => {
                            const globalLessonIndex = baseIdx + contentIndex
                            const isDone = completedIds.has(globalLessonIndex)
                            return (
                              <div key={contentIndex} className="flex items-start gap-5 p-2 bg-white rounded-lg shadow-sm">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${
                                    "bg-gray-200 text-gray-600"
                                  }`}
                                  title={isDone ? "学習済み" : "未学習"}
                                >
                                  {contentIndex + 1}
                                </div>
                                <Link
                                  to={`/textbook/chapter/${globalLessonIndex}`}
                                  className={`font-normal text-base transition-all duration-200 hover:scale-110 hover:font-bold ${
                                    isDone ? "text-gray-600" : "text-gray-800"
                                  }`}
                                >
                                  {content}
                                </Link>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* メタ情報/進捗・開始/続きボタンは元のまま */}
                      <div className="mb-6">
                        <div className="flex items-center gap-4 text-sm mb-3">
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span className="text-gray-600">{chapter.estimatedTime}</span>
                          </div>
                          <div className={`px-3 py-1 rounded-full border ${getDifficultyColor(chapter.difficulty)}`}>
                            {chapter.difficulty}
                          </div>
                        </div>

                        {progressInfo.totalLessons > 0 && (
                          <div className="mb-4">
                            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                              <span>進捗</span>
                              {loading && <div className="mb-2 text-sm text-slate-500">進捗を読み込み中…</div>}
                              <span>
                                {progressInfo.currentLesson}/{progressInfo.totalLessons}
                              </span>
                            </div>
                            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${chapter.accentColor} transition-all duration-300`}
                                style={{ width: `${(progressInfo.currentLesson / progressInfo.totalLessons) * 100}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="text-center">
                        <Link to={`/textbook/chapter/${progressInfo.completed ? baseIdx : progressInfo.nextResumeIndex}`}>
                          <button
                            className={`${chapter.accentColor} hover:opacity-90 text-white font-black text-xl px-8 py-4 rounded-2xl 
                              shadow-lg transition-all hover:scale-105 hover:shadow-xl flex items-center gap-3 mx-auto`}
                          >
                            {progressInfo.completed ? (
                              <>
                                <CircleCheckBig className="w-5 h-5" />
                                <span>復習する</span>
                              </>
                            ) : progressInfo.currentLesson > 0 ? (
                              <>
                                <Play className="w-5 h-5" />
                                <span>続きから</span>
                              </>
                            ) : (
                              <>
                                <span>始める</span>
                                <ChevronRight className="w-5 h-5" />
                              </>
                            )}
                          </button>
                        </Link>
                      </div>
                    </div>

                    <div className="absolute inset-0 shadow-inner rounded-lg pointer-events-none" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}