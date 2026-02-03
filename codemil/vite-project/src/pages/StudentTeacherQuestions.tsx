import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { useNavigate, Link } from "react-router-dom";
import { getAuth, onAuthStateChanged, type User } from "firebase/auth";
import { Search } from "lucide-react";

type Row = {
  question_id: number;
  title: string;
  category: string;
  difficulty?: string;
};

type ApiProfile = { authority: string };

type SortKey =
  | "newest"
  | "oldest"
  | "difficulty_asc"
  | "difficulty_desc"
  | "title_asc"
  | "title_desc";

const PAGE_SIZE = 12;

export default function StudentTeacherQuestions() {
  const nav = useNavigate();
  const auth = getAuth();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);

  const [profile, setProfile] = useState<ApiProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string>("");

  const [pubMap, setPubMap] = useState<Record<number, 0 | 1 | undefined>>({});
  const [scoreMap, setScoreMap] = useState<Record<number, number | null>>({});

  const fetchProfile = useCallback(async (user: User) => {
    const token = await user.getIdToken();
    const res = await fetch("/api/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setLoading(false);
      return;
    }
    setProfile(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) void fetchProfile(user);
      else setLoading(false);
    });
    return unsub;
  }, [auth, fetchProfile]);

  // 権限チェック
  useEffect(() => {
    if (!loading && profile && profile.authority !== "student") {
      nav("/", { replace: true });
    }
  }, [loading, profile, nav]);

  // 一覧取得 + 公開フラグ補完
  useEffect(() => {
    (async () => {
      try {
        const u = auth.currentUser;
        if (!u) return;
        const token = await u.getIdToken();
        const res = await fetch("/api/questions/by-my-teacher", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(await res.text());
        const data = (await res.json()) as Row[];
        setRows(data);

        const init: Record<number, 0 | 1 | undefined> = {};
        for (const r of data) init[r.question_id] = undefined;
        setPubMap(init);

        const CHUNK = 8;
        for (let i = 0; i < data.length; i += CHUNK) {
          const slice = data.slice(i, i + CHUNK);
          const results = await Promise.all(
            slice.map(async (r) => {
              try {
                const res1 = await fetch(`/api/questions/${r.question_id}`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                if (!res1.ok) {
                  return { id: r.question_id, v: 0 as 0 | 1 };
                }
                const b = await res1.json();
                const v = b?.public_flag;
                const norm: 0 | 1 =
                  v === 1 || v === "1" || v === true ? 1 : 0;
                return { id: r.question_id, v: norm };
              } catch {
                return { id: r.question_id, v: 0 as 0 | 1 };
              }
            })
          );
          setPubMap((prev) => {
            const copy = { ...prev };
            for (const { id, v } of results) copy[id] = v;
            return copy;
          });
        }
      } catch (e: any) {
        setError(e?.message ?? "読み込みエラー");
      }
    })();
  }, [auth]);

  // カテゴリ選択肢
  const categories = ["アルゴリズム", "数学", "その他"];

  // 公開のみ抽出
  const publicRows = useMemo(
    () => rows.filter((r) => pubMap[r.question_id] === 1),
    [rows, pubMap]
  );

  const isPubLoading = useMemo(
    () => Object.values(pubMap).some((v) => v === undefined),
    [pubMap]
  );

  // 難易度表示を正規化
  const normalizeDifficulty = (
    raw?: string
  ): "やさしい" | "ふつう" | "むずかしい" => {
    if (!raw) return "ふつう";
    const s = String(raw).toLowerCase();
    if (s.includes("やさ") || s.includes("easy") || s === "1" || s === "0")
      return "やさしい";
    if (
      s.includes("ふつ") ||
      s.includes("普") ||
      s.includes("normal") ||
      s.includes("medium") ||
      s === "2"
    )
      return "ふつう";
    if (s.includes("むず") || s.includes("難") || s.includes("hard") || s === "3")
      return "むずかしい";
    return "ふつう";
  };

  const diffStyle = (lv: "やさしい" | "ふつう" | "むずかしい") => {
    if (lv === "やさしい")
      return "bg-green-100 text-green-700 border-green-200";
    if (lv === "ふつう")
      return "bg-yellow-100 text-yellow-700 border-yellow-200";
    return "bg-red-100 text-red-700 border-red-200";
  };

  const difficultyRank = (raw?: string) => {
    const lv = normalizeDifficulty(raw);
    if (lv === "やさしい") return 1;
    if (lv === "ふつう") return 2;
    return 3;
  };

  // 各問題のスコア取得
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!publicRows || publicRows.length === 0) {
          if (alive) setScoreMap({});
          return;
        }
        const u = auth.currentUser;
        if (!u) {
          if (alive) setScoreMap({});
          return;
        }
        const ids = publicRows.map((q) => q.question_id);

        const allCovered = ids.every((id) => id in scoreMap);
        if (allCovered) return;

        const token = await u.getIdToken();
        const CHUNK = 10;
        const next: Record<number, number | null> = {};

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
                const hasLimited =
                  typeof body?.limited_question_score === "number";
                const s = hasMain
                  ? (body.score as number)
                  : hasLimited
                  ? (body.limited_question_score as number)
                  : null;
                next[id] = s;
              } catch {
                // ignore
              }
            })
          );
        }

        if (alive && Object.keys(next).length > 0) {
          setScoreMap((prev) => ({ ...prev, ...next }));
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      alive = false;
    };
  }, [publicRows, auth, scoreMap]);

  // フィルタ＆ソート
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    const filtered = publicRows.filter((r) => {
      if (q && !(r.title || "").toLowerCase().includes(q)) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "newest":
          return b.question_id - a.question_id;
        case "oldest":
          return a.question_id - b.question_id;
        case "difficulty_asc":
          return difficultyRank(a.difficulty) - difficultyRank(b.difficulty);
        case "difficulty_desc":
          return difficultyRank(b.difficulty) - difficultyRank(a.difficulty);
        case "title_asc": {
          const va = (a.title || "").toLowerCase();
          const vb = (b.title || "").toLowerCase();
          return va.localeCompare(vb);
        }
        case "title_desc": {
          const va = (a.title || "").toLowerCase();
          const vb = (b.title || "").toLowerCase();
          return vb.localeCompare(va);
        }
        default:
          return 0;
      }
    });

    return sorted;
  }, [publicRows, query, categoryFilter, sortKey]);

  // フィルタ条件が変わったら先頭ページへ
  useEffect(() => {
    setPage(1);
  }, [query, categoryFilter, sortKey, publicRows.length]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const clampedPage = Math.min(page, pageCount);
  const startIndex = (clampedPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, visible.length);
  const paged = visible.slice(startIndex, endIndex);

  if (loading) return <div className="p-4">読み込み中…</div>;
  if (profile && profile.authority !== "student") return null;

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="mx-auto max-w-6xl space-y-4">
        {/* ヘッダー */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => nav(-1)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 h-10 text-sm shadow-sm hover:bg-slate-50 transition"
              aria-label="戻る"
            >
              ← 戻る
            </button>
            <h1 className="text-2xl font-semibold text-slate-800">
              先生が作った問題一覧
            </h1>
          </div>
        </header>

        {error && (
          <div className="mb-1 rounded border border-rose-300 bg-rose-50 p-3 text-sm text-rose-700">
            エラー: {error}
          </div>
        )}

        {/* ツールバー */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* 検索 */}
          <label className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="タイトルで検索"
              className="w-full rounded-lg border border-gray-300 bg-white px-9 py-2 text-sm outline-none focus:border-gray-400"
            />
          </label>

          {/* カテゴリフィルタ */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none"
          >
            <option value="">カテゴリ: すべて</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* ソート */}
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none"
          >
            <option value="newest">新着順</option>
            <option value="oldest">古い順</option>
            <option value="title_asc">タイトル昇順</option>
            <option value="title_desc">タイトル降順</option>
            <option value="difficulty_asc">難易度が低い順</option>
            <option value="difficulty_desc">難易度が高い順</option>
          </select>
        </div>

        {/* 件数/ページ情報 */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            {loading
              ? "読み込み中..."
              : visible.length === 0
              ? isPubLoading
                ? "公開設定を確認しています…"
                : "0 件"
              : `${startIndex + 1}–${endIndex} / ${visible.length} 件`}
          </span>

          {!loading && visible.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={`rounded px-2 py-1 text-xs border ${
                  clampedPage === 1
                    ? "border-gray-200 text-gray-300"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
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
                className={`rounded px-2 py-1 text-xs border ${
                  clampedPage === pageCount
                    ? "border-gray-200 text-gray-300"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
                disabled={clampedPage === pageCount}
              >
                次へ
              </button>
            </div>
          )}
        </div>

        {/* テーブルのみ表示 */}
        <div className="mx-auto max-w-4xl overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full table-fixed text-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="w-auto border-b px-3 py-2 text-left text-xs font-semibold sm:px-4 sm:py-3 sm:text-sm">
                  タイトル
                </th>
                <th className="w-32 border-b px-3 py-2 text-left text-xs font-semibold whitespace-nowrap sm:px-4 sm:py-3 sm:text-sm">
                  カテゴリ
                </th>
                <th className="w-32 border-b px-3 py-2 text-left text-xs font-semibold whitespace-nowrap sm:px-4 sm:py-3 sm:text-sm">
                  難易度
                </th>
                <th className="w-32 border-b px-3 py-2 text-left text-xs font-semibold whitespace-nowrap sm:px-4 sm:py-3 sm:text-sm">
                  スコア
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.map((q) => {
                const lvl = normalizeDifficulty(q.difficulty);
                const score = scoreMap[q.question_id];
                return (
                  <tr
                    key={q.question_id}
                    className={`border-b last:border-b-0 ${
                      score === 100 ? "bg-emerald-50" : ""
                    }`}
                  >
                    <td className="w-auto px-3 py-2 sm:px-4 sm:py-3">
                      <Link
                        to={`/question/${q.question_id}`}
                        className="block max-w-[28rem] truncate font-medium text-gray-800 hover:underline 2xl:max-w-[36rem]"
                      >
                        {q.title}
                      </Link>
                    </td>
                    <td className="w-32 whitespace-nowrap px-3 py-2 text-xs text-gray-700 sm:px-4 sm:py-3">
                      {q.category || "カテゴリ未設定"}
                    </td>
                    <td className="w-32 whitespace-nowrap px-3 py-2 sm:px-4 sm:py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${diffStyle(
                          lvl
                        )}`}
                      >
                        <span>
                          {lvl === "やさしい"
                            ? "🌱"
                            : lvl === "ふつう"
                            ? "🌿"
                            : "🌸"}
                        </span>
                        <span>{lvl}</span>
                      </span>
                    </td>
                    <td className="w-32 whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-3">
                      {typeof score === "number" ? (
                        <span className="font-semibold text-gray-800">
                          {score}
                        </span>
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

        {!loading && visible.length === 0 && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            {isPubLoading
              ? "公開設定を確認しています…"
              : "条件に一致する問題がありません"}
          </div>
        )}
      </div>
    </div>
  );
}