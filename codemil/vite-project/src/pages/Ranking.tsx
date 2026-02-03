import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getAuth } from 'firebase/auth';

type RankRow = {
  user_id: number;
  name: string;
  total_score: number;
  total_time: number; // 秒
  rank: number;
  avatar_filename?: string | null;
};

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '-';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// 日本語などを考慮した文字列切り詰め
const ellipsize = (s: string, max = 20): string => {
  const chars = Array.from(s);
  return chars.length > max ? chars.slice(0, max).join('') + '...' : s;
};

function Medal({ rank }: { rank: number }) {
  if (rank === 1) return <span title="Gold">🥇</span>;
  if (rank === 2) return <span title="Silver">🥈</span>;
  if (rank === 3) return <span title="Bronze">🥉</span>;
  return <span className="text-slate-400">#{rank}</span>;
}

const PAGE_SIZE = 4;

const Ranking: React.FC = () => {
  const [top, setTop] = useState<RankRow[]>([]);
  const [me, setMe] = useState<RankRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errTop, setErrTop] = useState<string | null>(null);
  const [errMe, setErrMe] = useState<string | null>(null);

  const [problems, setProblems] = useState<{ id: number; title: string }[]>([]);
  const [selectedProblemId, setSelectedProblemId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageIndex, setPageIndex] = useState(0);

  const totalPages = Math.max(1, Math.ceil(problems.length / PAGE_SIZE));

  useEffect(() => {
    setPageIndex(0);
    if (problems.length && selectedProblemId == null) {
      setSelectedProblemId(null);
    }
  }, [problems.length]);

  // 限定問題一覧取得
  useEffect(() => {
    (async () => {
      const candidates = [
        '/api/limited-questions',
        '/api/limited-questions/list',
        '/api/limited_questions',
        '/api/limited_questions/list',
        '/api/questions/limited',
        '/api/questions',
        '/api/problems',
      ];

      let rawList: any[] = [];
      let found = false;

      for (const url of candidates) {
        try {
          const res = await fetch(url, { credentials: 'include' });
          if (!res.ok) continue;
          const data = await res.json();

          if (Array.isArray(data)) {
            rawList = data;
            found = true;
            break;
          }
          if (Array.isArray(data.items)) {
            rawList = data.items;
            found = true;
            break;
          }
          if (Array.isArray(data.problems)) {
            rawList = data.problems;
            found = true;
            break;
          }
          if (Array.isArray(data.questions)) {
            rawList = data.questions;
            found = true;
            break;
          }
        } catch {
          /* ignore */
        }
      }

      // fallback
      if (!found) {
        try {
          const r = await fetch('/api/ranking/top', { credentials: 'include' });
          if (r.ok) {
            const j = await r.json();
            const arr = Array.isArray(j.top) ? j.top : Array.isArray(j) ? j : [];
            rawList = arr
              .map((item: any) => {
                const id =
                  item.limited_question_id ?? item.problem_id ?? item.question_id ?? null;
                const title =
                  item.title ??
                  item.problem_title ??
                  item.question_title ??
                  (id ? `限定問題 ${id}` : null);
                return id ? { id, title } : null;
              })
              .filter(Boolean);
            found = rawList.length > 0;
          }
        } catch {
          /* ignore */
        }
      }

      const list = (rawList || [])
        .map((p: any) => {
          const id =
            p.id ?? p.limited_question_id ?? p.problem_id ?? p.question_id ?? p.pk ?? p.uuid;
          const title =
            p.title ??
            p.question_title ??
            p.problem_title ??
            p.name ??
            (id ? `限定問題 ${id}` : '');
          return { id: Number(id), title: String(title) };
        })
        .filter((x: any) => Number.isFinite(x.id));

      const uniq = Array.from(new Map(list.map((x) => [x.id, x])).values());

      setProblems(uniq);
      if (uniq.length) {
        setPageIndex(0);
        setSelectedProblemId(null);
      }
    })();
  }, []);

  const visibleProblems = useMemo(() => {
    if (!problems.length) return [];
    const filtered = problems.filter((p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const start = pageIndex * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [problems, pageIndex, searchTerm]);

  // ランキング取得
  useEffect(() => {
    (async () => {
      setLoading(true);
      setErrTop(null);
      setErrMe(null);

      try {
        const url = selectedProblemId
          ? `/api/ranking/question/${selectedProblemId}/top`
          : '/api/ranking/top';
        const r1 = await fetch(url, { credentials: 'include' });
        if (!r1.ok) throw new Error(await r1.text());
        const j1 = await r1.json();

        const normalizedTop: RankRow[] = (j1.top || []).map((r: any, i: number) => {
          const score = r.total_score ?? r.score ?? r.points ?? 0;
          const durationSeconds =
            r.total_time != null
              ? Number(r.total_time)
              : r.duration_us != null
              ? Math.floor(Number(r.duration_us) / 1_000_000)
              : 0;
          return {
            user_id: Number(r.user_id),
            name: String(r.name ?? `User#${r.user_id}`),
            total_score: Number(score) || 0,
            total_time: Number(Number.isFinite(durationSeconds) ? durationSeconds : 0),
            rank: Number(r.rank ?? i + 1),
            avatar_filename: r.avatar_filename ?? r.avatar ?? 'default.png',
          };
        });

        setTop(normalizedTop);
      } catch (e: any) {
        setErrTop(String(e?.message ?? e));
        setTop([]);
      } finally {
        setLoading(false);
      }

      // 自分の順位
      try {
        const auth = getAuth();
        const u = auth.currentUser;
        if (!u) {
          setMe(null);
          return;
        }
        const token = await u.getIdToken();
        const url2 = selectedProblemId
          ? `/api/ranking/question/${selectedProblemId}/me`
          : '/api/ranking/me';
        const r2 = await fetch(url2, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
        if (!r2.ok) throw new Error(await r2.text());
        const j2 = await r2.json();
        const rawMe = j2.me ?? j2;

        if (!rawMe) {
          setMe(null);
        } else {
          const score = rawMe.total_score ?? rawMe.score ?? 0;
          const durationSeconds =
            rawMe.total_time != null
              ? Number(rawMe.total_time)
              : rawMe.duration_us != null
              ? Math.floor(Number(rawMe.duration_us) / 1_000_000)
              : 0;
          setMe({
            user_id: Number(rawMe.user_id),
            name: String(rawMe.name ?? `あなたはこのランキングに参加していません。`),
            total_score: Number(score) || 0,
            total_time: Number(Number.isFinite(durationSeconds) ? durationSeconds : 0),
            rank: Number(rawMe.rank ?? 0),
            avatar_filename: rawMe.avatar_filename ?? rawMe.avatar ?? 'default.png',
          });
        }
      } catch (e: any) {
        setErrMe(String(e?.message ?? e));
        setMe(null);
      }
    })();
  }, [selectedProblemId]);

  const noTop = useMemo(() => top.length === 0, [top]);

  // カスタムドロップダウン制御
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const currentTitle = (() => {
    if (selectedProblemId == null) return '全ての問題';
    const p = problems.find((x) => x.id === selectedProblemId);
    return p ? p.title : `問題 ${selectedProblemId}`;
  })();

  return (
    <div className="p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <h2 className="text-2xl font-bold">期間限定問題ランキング</h2>

        {/* 上位10名 */}
        <section className="rounded-2xl border bg-white shadow-sm">
          <div className="px-4 py-3 border-b flex items-center justify-between gap-4">
            <h3 className="font-semibold">上位者</h3>

            <div className="flex items-center gap-3">
                <label className="text-sm font-semibold text-slate-700">
                    問題を選択 <span className="text-slate-500 text-xs">(クリックで選択)</span>
                </label>
                
              {problems.length ? (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    className="px-3 py-2 border-2 border-slate-200 rounded-md bg-white hover:bg-slate-50 shadow-sm focus:ring-2 focus:ring-blue-500 text-base flex items-center gap-3 min-w-[16rem] min-h-[3.25rem]"
                    onClick={() => setMenuOpen((s) => !s)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    >
                    <span className="block truncate max-w-full text-lg font-medium" title={currentTitle}>
                        {ellipsize(currentTitle, 30)}
                    </span>
                    <svg
                        className={`w-4 h-4 text-slate-400 transform transition-transform duration-200 ${menuOpen ? 'rotate-180' : 'rotate-0'}`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden
                    >
                        <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
                        clipRule="evenodd"
                        />
                    </svg>
                    </button>


                  {menuOpen && (
                    <div className="absolute right-0 mt-2 w-[30rem] max-w-[90vw] bg-white border rounded-md shadow-lg z-50 max-h-[28rem] overflow-hidden transition-all duration-300">
                      <div className="p-4">
                        <input
                          type="text"
                          placeholder="検索..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full mb-3 px-3 py-2 border rounded text-sm"
                        />

                        <div className="flex items-center justify-between mb-3">
                          <div className="text-sm text-slate-600">
                            表示 {pageIndex * PAGE_SIZE + 1} -{' '}
                            {Math.min((pageIndex + 1) * PAGE_SIZE, problems.length)} /{' '}
                            {problems.length}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="px-2 py-1 border rounded text-sm bg-white disabled:opacity-40"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPageIndex((s) => Math.max(0, s - 1));
                              }}
                              disabled={pageIndex <= 0}
                            >
                              ← 前
                            </button>
                            <button
                              type="button"
                              className="px-2 py-1 border rounded text-sm bg-white disabled:opacity-40"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPageIndex((s) => Math.min(totalPages - 1, s + 1));
                              }}
                              disabled={pageIndex >= totalPages - 1}
                            >
                              次 →
                            </button>
                          </div>
                        </div>

                        <ul className="max-h-[60vh] overflow-auto divide-y">
                          <li key="all" className="py-1">
                            <button
                              type="button"
                              className={`w-full text-left px-3 py-1 rounded ${
                                selectedProblemId == null
                                  ? 'bg-slate-100'
                                  : 'hover:bg-slate-50'
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProblemId(null);
                                setMenuOpen(false);
                              }}
                            >
                              <span className="block truncate" title="全ての問題">
                                全ての問題
                              </span>
                            </button>
                          </li>
                          {visibleProblems.map((p) => (
                            <li key={p.id} className="py-1">
                              <button
                                type="button"
                                className={`w-full text-left px-3 py-1 rounded ${
                                  selectedProblemId === p.id
                                    ? 'bg-slate-100'
                                    : 'hover:bg-slate-50'
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedProblemId(p.id);
                                  setMenuOpen(false);
                                }}
                              >
                                <span
                                  className="block truncate max-w-full text-sm"
                                  title={p.title}
                                >
                                  {ellipsize(p.title, 30)}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-slate-500">限定問題データがありません</div>
              )}
            </div>
          </div>

          <div className="p-4">
            {loading && top.length === 0 ? (
              <p>読み込み中…</p>
            ) : errTop ? (
              <p className="text-rose-600 break-all">エラー: {errTop}</p>
            ) : noTop ? (
              <div className="text-center py-8 text-slate-500">該当者なし</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left w-20">順位</th>
                      <th className="px-3 py-2 text-left">ユーザー</th>
                      <th className="px-3 py-2 text-right w-32">合計スコア</th>
                      <th className="px-3 py-2 text-right w-32">合計時間</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top.map((r) => (
                      <tr key={`${r.user_id}-${r.rank}`} className="border-t">
                        <td className="px-3 py-2">
                          <Medal rank={r.rank} />
                        </td>
                        <td className="px-3 py-2 font-medium">
                          <div className="flex items-center gap-2">
                            <img
                              src={`/${r.avatar_filename || 'default.png'}`}
                              alt={r.name}
                              className="w-10 h-10 rounded-full object-cover border border-gray-200"
                            />
                            <span>{r.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {r.total_score}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatDuration(r.total_time)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {top.length < 10 && (
                  <div className="text-center text-xs text-slate-500 mt-2">
                    ※ 現在 {top.length} 名のみ
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 自分の順位 */}
        <section className="rounded-2xl border bg-white shadow-sm">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <h3 className="font-semibold">自分の順位</h3>
          </div>
          <div className="p-4">
            {loading && me === null && !errMe ? (
              <p>読み込み中…</p>
            ) : me ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold">#{me.rank}</span>
                  <img
                    src={`/${me.avatar_filename || 'default.png'}`}
                    alt={me.name}
                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                  />
                  <span className="font-medium">{me.name}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500">合計スコア</div>
                  <div className="text-lg font-semibold">{me.total_score}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500">合計時間</div>
                  <div className="text-lg font-semibold tabular-nums">
                    {formatDuration(me.total_time)}
                  </div>
                </div>
              </div>
            ) : errMe ? (
              <p className="text-rose-600 break-all">エラー: {errMe}</p>
            ) : (
              <div className="text-slate-500">
                まだランキングに参加していません（未ログイン または 未回答）。
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Ranking;
