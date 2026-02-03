import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Star, Search, User } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

type Question = {
  id: number;
  title: string;
  score?: number | null;    // 学習者のスコア（なければnull/undefined）
  createdAt?: string;       // ISO文字列。なければソート時は最小扱い
  tags?: string[];
  difficulty?: string;      // DBのdifficulty（やさしい/ふつう/むずかしい or 同等）
};

type SortKey = "newest" | "oldest" | "score_desc" | "score_asc" | "difficulty_asc" | "difficulty_desc";

const PAGE_SIZE = 12;

export default function QuestionList() {
  const nav = useNavigate();
  const { user } = useAuth();

  // 一覧データ
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  // UI状態
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [onlyFav, setOnlyFav] = useState(false);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  // お気に入り（サーバー状態を反映：question_id の配列）
  const [favorites, setFavorites] = useState<number[]>([]);

  // ユーザーのスコア取得用マップ（question_id -> score）
  const [scoreMap, setScoreMap] = useState<Record<number, number | null>>({});

  // フィルタ条件やデータが変わったら先頭ページに戻す
  useEffect(() => {
    setPage(1);
  }, [query, sortKey, onlyFav, favorites, questions]);

  // 初期ロード（APIから取得。{rows} 返却 or 配列直返しの両対応）
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/questions", { credentials: "include" });
        if (!res.ok) throw new Error("failed to fetch questions");
        const body = await res.json();
        const rows: any[] = Array.isArray(body) ? body : Array.isArray(body?.rows) ? body.rows : [];

        const baseRows = rows.filter((d) => d == null || d.teacher_id == null);
        const publicRows = baseRows.filter((d) => Number(d?.public_flag ?? 1) === 1);

        const mapped: Question[] = publicRows.map((d) => ({
          id: Number(d.question_id ?? d.id),
          title: String(d.title ?? d.question ?? "無題の問題"),
          score: null,
          createdAt: d.created_at ?? d.createdAt ?? undefined,
          tags: Array.isArray(d.tags) ? d.tags : [],
          difficulty: d.difficulty ?? undefined,
        }));

        if (alive) setQuestions(mapped);
      } catch (e) {
        console.error(e);
        if (alive) setQuestions([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 質問一覧取得後、各問題の進捗（スコア & お気に入り）をまとめて取得して反映
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!questions || questions.length === 0) {
          if (alive) {
            setScoreMap({});
            setFavorites([]);
          }
          return;
        }
        if (!user) {
          // 未ログイン時はスコア/お気に入り取得を行わない
          if (alive) {
            setScoreMap({});
            setFavorites([]);
          }
          return;
        }

        const ids = questions.map((q) => q.id);

        // 既に全IDのスコアがある場合はスキップ（お気に入りも初回で取得する想定）
        const allCovered = ids.every((id) => id in scoreMap);
        if (allCovered && favorites.length > 0) return;

        const token = await user.getIdToken();
        const CHUNK = 10;
        const nextScoreMap: Record<number, number | null> = {};
        const favIdsSet = new Set<number>();

        for (let i = 0; i < ids.length; i += CHUNK) {
          const slice = ids.slice(i, i + CHUNK);
          await Promise.all(
            slice.map(async (id) => {
              try {
                const res = await fetch(`/api/questions/${id}/progress`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) return;
                const body = await res.json();
                const hasMain = typeof body?.score === "number";
                const hasLimited = typeof body?.limited_question_score === "number";
                const s = hasMain
                  ? (body.score as number)
                  : hasLimited
                  ? (body.limited_question_score as number)
                  : null;
                nextScoreMap[id] = s;

                if (body && body.favorite) {
                  favIdsSet.add(id);
                }
              } catch {
                // ignore
              }
            })
          );
        }

        if (!alive) return;

        if (Object.keys(nextScoreMap).length > 0) {
          setScoreMap((prev) => ({ ...prev, ...nextScoreMap }));
        }

        // お気に入りは「サーバー側の状態」で上書き
        setFavorites(Array.from(favIdsSet));
      } catch {
        // ignore
      }
    })();
    return () => {
      alive = false;
    };
    // scoreMap や favorites まで依存に入れると無限ループになりうるので questions, user のみ
  }, [questions, user]);

  // 難易度をUI用に正規化（DBが文字/数値どちらでもOKに）
  const normalizeDifficulty = (raw?: string): "やさしい" | "ふつう" | "むずかしい" => {
    if (!raw) return "ふつう";
    const s = String(raw).toLowerCase();
    if (s.includes("やさ") || s.includes("easy") || s === "1" || s === "0") return "やさしい";
    if (s.includes("ふつ") || s.includes("普") || s.includes("normal") || s.includes("medium") || s === "2") return "ふつう";
    if (s.includes("むず") || s.includes("難") || s.includes("hard") || s === "3") return "むずかしい";
    return "ふつう";
  };

  const diffStyle = (lv: "やさしい" | "ふつう" | "むずかしい") => {
    if (lv === "やさしい") return "bg-green-100 text-green-700 border-green-200";
    if (lv === "ふつう") return "bg-yellow-100 text-yellow-700 border-yellow-200";
    return "bg-red-100 text-red-700 border-red-200";
  };

  // 難易度の並び替え用ランク（やさしい=1, ふつう=2, むずかしい=3）
  const difficultyRank = (raw?: string) => {
    const lv = normalizeDifficulty(raw);
    if (lv === "やさしい") return 1;
    if (lv === "ふつう") return 2;
    return 3; // むずかしい
  };

  // 一覧画面からもサーバーにお気に入りを反映
  const toggleFavorite = async (id: number) => {
    if (!user) {
      alert("お気に入り機能を使うにはログインが必要です。");
      return;
    }

    const prevFav = favorites.includes(id);
    const next = !prevFav;

    // 楽観的更新
    setFavorites((prev) =>
      prevFav ? prev.filter((x) => x !== id) : [...prev, id]
    );

    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/questions/${id}/favorite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: JSON.stringify({ favorite: next }),
      });

      if (!res.ok) {
        console.warn("favorite toggle failed:", res.status);
        // 失敗したので元に戻す
        setFavorites((prev) =>
          next ? prev.filter((x) => x !== id) : [...prev, id]
        );
      }
    } catch (e) {
      console.warn("favorite toggle error:", e);
      // 失敗したので元に戻す
      setFavorites((prev) =>
        next ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  };

  // フィルタ＆ソート済みの配列
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    const filtered = questions.filter((item) => {
      if (onlyFav && !favorites.includes(item.id)) return false;
      if (!q) return true;
      const hay = [item.title, ...(item.tags ?? [])].join(" ").toLowerCase();
      return hay.includes(q);
    });

    const toScore = (id: number, s?: number | null) => {
      const m = scoreMap[id];
      const v = typeof m === "number" ? m : s;
      return typeof v === "number" ? v : 0;
    };

    const sorted = [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "newest":
          return b.id - a.id;
        case "oldest":
          return a.id - b.id;
        case "score_desc":
          return toScore(b.id, b.score) - toScore(a.id, a.score);
        case "score_asc":
          return toScore(a.id, a.score) - toScore(b.id, b.score);
        case "difficulty_asc":
          return difficultyRank(a.difficulty) - difficultyRank(b.difficulty);
        case "difficulty_desc":
          return difficultyRank(b.difficulty) - difficultyRank(a.difficulty);
        default:
          return 0;
      }
    });

    return sorted;
  }, [questions, query, sortKey, onlyFav, favorites, scoreMap]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const clampedPage = Math.min(page, pageCount);
  const startIndex = (clampedPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, visible.length);
  const paged = visible.slice(startIndex, endIndex);

  return (
    <div className="min-h-screen p-4">
      <div className="mx-auto max-w-6xl space-y-3">
        {/* ツールバー */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:flex-nowrap">
          {/* 検索 */}
          <label className="relative flex-1 align-middle">
            <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="問題を検索"
              className="w-full h-9 rounded-lg border border-gray-300 bg-white pl-7 pr-2 text-[16px] leading-none outline-none focus:border-gray-400"
            />
          </label>

          {/* ソート */}
          <label className="flex items-center gap-2 flex-none shrink-0">
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-[16px] outline-none"
            >
              <option value="newest">新着順</option>
              <option value="oldest">古い順</option>
              <option value="score_desc">スコアが高い順</option>
              <option value="score_asc">スコアが低い順</option>
              <option value="difficulty_asc">難易度が低い順</option>
              <option value="difficulty_desc">難易度が高い順</option>
            </select>
          </label>

          {/* お気に入りフィルタ */}
          <button
            type="button"
            onClick={() => setOnlyFav((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border h-9 px-2 text-sm transition shrink-0
              ${onlyFav ? "border-amber-400 bg-amber-50 text-amber-800" : "border-gray-300 bg-white text-gray-700"}
            `}
            title="お気に入りのみ"
          >
            <Star size={18} className={onlyFav ? "fill-amber-400 text-amber-500" : "text-gray-400"} />
          </button>

          {/* 表示切替 */}
          <div className="inline-flex rounded-lg border border-gray-300 overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`h-9 px-3 py-0 text-sm flex items-center ${viewMode === "card" ? "bg-gray-800 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
              aria-pressed={viewMode === "card"}
            >カード</button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`h-9 px-3 py-0 text-sm border-l flex items-center ${viewMode === "table" ? "bg-gray-800 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
              aria-pressed={viewMode === "table"}
            >テーブル</button>
          </div>
        </div>

        {/* 件数/状態 */}
        <div className="text-xs text-gray-500 flex items-center justify-between">
          <span>
            {loading
              ? "読み込み中..."
              : visible.length === 0
              ? "0 件"
              : `${startIndex + 1}–${endIndex} / ${visible.length} 件`}
          </span>

          {/* ページ */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={`px-2 py-1 text-xs rounded border ${clampedPage === 1 ? "text-gray-300 border-gray-200" : "text-gray-700 border-gray-300 hover:bg-gray-50"}`}
                disabled={clampedPage === 1}
              >
                前へ
              </button>
              <span className="text-[11px] text-gray-600">
                {clampedPage} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                className={`px-2 py-1 text-xs rounded border ${clampedPage === pageCount ? "text-gray-300 border-gray-200" : "text-gray-700 border-gray-300 hover:bg-gray-50"}`}
                disabled={clampedPage === pageCount}
              >
                次へ
              </button>
            </div>
        </div>

        {/* 一覧 */}
        {viewMode === "card" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((q) => {
              const fav = favorites.includes(q.id);
              const lvl = normalizeDifficulty(q.difficulty);
              return (
                <div
                  key={q.id}
                  className="group rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(q.id)}
                      className="shrink-0 rounded-md p-1 hover:bg-gray-100"
                      aria-label={fav ? "お気に入り解除" : "お気に入りに追加"}
                      title={fav ? "お気に入り解除" : "お気に入りに追加"}
                    >
                      <Star
                        size={18}
                        className={fav ? "text-amber-500 fill-amber-400" : "text-gray-400"}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/question/${q.id}`}
                        className="block truncate font-semibold text-gray-900 hover:underline"
                        title={q.title}
                      >
                        {q.title}
                      </Link>
                      {/* 難易度 + スコア（横並び） */}
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <div className="w-auto text-left">
                          <span className={`inline-flex items-center gap-2 py-2 px-1 rounded-full border ${diffStyle(lvl)}`}>
                            <span>{lvl === "やさしい" ? "🌱" : lvl === "ふつう" ? "🌿" : "🌸"}</span>
                            <span>{lvl}</span>
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-gray-500">
                            点数:{" "}
                            {typeof scoreMap[q.id] === "number" ? (
                              <span className="font-semibold text-gray-800">{scoreMap[q.id]}</span>
                            ) : (
                              "なし"
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white max-w-4xl mx-auto">
            <table className="min-w-full table-fixed">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="w-24 whitespace-nowrap text-center text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-3 border-b">お気に入り</th>
                  <th className="w-auto text-left text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-3 border-b">タイトル</th>
                  <th className="w-28 whitespace-nowrap text-left text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-3 border-b">難易度</th>
                  <th className="w-24 text-center text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-3 border-b">スコア</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((q) => {
                  const fav = favorites.includes(q.id);
                  const lvl = normalizeDifficulty(q.difficulty);
                  return (
                    <tr key={q.id} className="border-b last:border-b-0">
                      <td className="w-24 px-3 sm:px-4 py-2 sm:py-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(q.id)}
                          className="rounded-md p-1 hover:bg-gray-100"
                          aria-label={fav ? "お気に入り解除" : "お気に入りに追加"}
                          title={fav ? "お気に入り解除" : "お気に入りに追加"}
                        >
                          <Star size={18} className={fav ? "text-amber-500 fill-amber-400" : "text-gray-400"} />
                        </button>
                      </td>
                      <td className="w-auto px-3 sm:px-4 py-2 sm:py-3">
                        <Link to={`/question/${q.id}`} className="block truncate max-w-[28rem] 2xl:max-w-[36rem] font-medium text-gray-800 hover:underline">
                          {q.title}
                        </Link>
                      </td>
                      <td className="w-28 whitespace-nowrap px-3 sm:px-4 py-2 sm:py-3">
                        <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${diffStyle(lvl)}`}>
                        <span>{lvl === "やさしい" ? "🌱" : lvl === "ふつう" ? "🌿" : "🌸"}</span>                          <span>{lvl}</span>
                        </span>
                      </td>
                      <td className="w-28 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-center">
                        {typeof scoreMap[q.id] === "number" ? (
                          <span className="font-semibold text-gray-800">{scoreMap[q.id]}</span>
                        ) : (
                          <span className="text-gray-500">未採点</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && visible.length === 0 && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            条件に一致する問題がありません
          </div>
        )}
      </div>
    </div>
  );
}