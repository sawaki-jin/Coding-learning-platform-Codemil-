import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getAuth } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

type Q = {
  question_id: number;
  title: string;
  category?: string;
  difficulty?: string;
  limited_question?: 0 | 1;
  public_flag?: 0 | 1;
};

export default function TeacherQuestionManager() {
  const nav = useNavigate();
  const auth = getAuth();

  const [items, setItems] = useState<Q[]>([]);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortKey, setSortKey] = useState<'title' | 'category' | 'difficulty'>('title');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  // 公開フラグUI状態
  const [pubMap, setPubMap] = useState<Record<number, 0 | 1 | undefined>>({});
  const [savingMap, setSavingMap] = useState<Record<number, boolean>>({});
  const [errMap, setErrMap] = useState<Record<number, string | null>>({});

  const getToken = async () => {
    const u = auth.currentUser;
    if (!u) throw new Error('not-auth');
    return u.getIdToken();
  };

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        // 教員チェック
        const me = await fetch('/api/teachers/me', { headers: { Authorization: `Bearer ${token}` } });
        if (!me.ok) throw new Error('not-teacher');

        // 教員が管理する問題一覧
        const res = await fetch('/api/teachers/questions', { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error(await res.text());
        const rows: Q[] = await res.json();
        setItems(rows);

        // public_flag 初期反映
        const base: Record<number, 0 | 1 | undefined> = {};
        for (const r of rows) base[r.question_id] = r.public_flag as 0 | 1 | undefined;
        setPubMap(base);

        // 欠けている public_flag を補完
        const missing = rows.filter(r => r.public_flag == null).map(r => r.question_id);
        if (missing.length) await hydratePublicFlags(missing);
      } catch (e) {
        console.error(e);
        nav('/', { replace: true });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // /api/questions/:id から public_flag を補完
  const hydratePublicFlags = useCallback(async (ids: number[]) => {
    try {
      const token = await getToken();
      const CHUNK = 8;
      for (let i = 0; i < ids.length; i += CHUNK) {
        const slice = ids.slice(i, i + CHUNK);
        const results = await Promise.all(
          slice.map(async (qid) => {
            try {
              const res = await fetch(`/api/questions/${qid}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              if (!res.ok) return { qid, val: 0 as 0 | 1 };
              const body = await res.json();
              const v = body?.public_flag;
              const norm: 0 | 1 = v === 1 || v === '1' || v === true ? 1 : 0;
              return { qid, val: norm };
            } catch {
              return { qid, val: 0 as 0 | 1 };
            }
          })
        );
        setPubMap((prev) => {
          const copy = { ...prev };
          for (const { qid, val } of results) copy[qid] = val;
          return copy;
        });
      }
    } catch {
      // ignore
    }
  }, [getToken]);

  // 公開/非公開 保存（楽観更新・失敗時ロールバック）
  const savePublic = useCallback(
    async (qid: number, nextVal: 0 | 1) => {
      setSavingMap((m) => ({ ...m, [qid]: true }));
      setErrMap((m) => ({ ...m, [qid]: null }));
      const prevVal = pubMap[qid];
      try {
        const token = await getToken();
        const res = await fetch(`/api/questions/${qid}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ public_flag: nextVal }),
        });
        if (!res.ok) {
          const t = await res.text().catch(() => '');
          throw new Error(`${res.status} ${t || ''}`.trim());
        }
        setItems((prev) => prev.map((r) => (r.question_id === qid ? { ...r, public_flag: nextVal } : r)));
      } catch (e: any) {
        setErrMap((m) => ({ ...m, [qid]: e?.message ?? '更新に失敗しました' }));
        setPubMap((m) => ({ ...m, [qid]: prevVal }));
      } finally {
        setSavingMap((m) => ({ ...m, [qid]: false }));
      }
    },
    [getToken, pubMap]
  );

  // カテゴリ一覧
  const categories = useMemo(() => {
    const s = new Set<string>();
    items.forEach(it => { if (it.category) s.add(it.category); });
    return Array.from(s).sort();
  }, [items]);

  // 表示用配列（フィルタ＆ソート）
  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    let arr = items.filter(it => {
      if (q && !(it.title || '').toLowerCase().includes(q)) return false;
      if (categoryFilter && (it.category || '') !== categoryFilter) return false;
      return true;
    });

    const diffRank = (d?: string) => {
      if (!d) return 2;
      if (d.includes('やさ')) return 0;
      if (d.includes('ふつ')) return 1;
      return 2;
    };

    arr.sort((a, b) => {
      let va: string | number = '';
      let vb: string | number = '';
      if (sortKey === 'title') {
        va = (a.title || '').toLowerCase();
        vb = (b.title || '').toLowerCase();
      } else if (sortKey === 'category') {
        va = (a.category || '').toLowerCase();
        vb = (b.category || '').toLowerCase();
      } else {
        va = diffRank(a.difficulty);
        vb = diffRank(b.difficulty);
      }
      if (va < vb) return sortOrder === 'asc' ? -1 : 1;
      if (va > vb) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [items, query, categoryFilter, sortKey, sortOrder]);

  if (loading) return <div className="p-4">読み込み中…</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* ヘッダー */}
        <header className="mb-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => nav(-1)}
                  className="inline-flex items-center gap-2 px-3 h-10 rounded-md bg-white border border-slate-200 text-sm shadow-sm hover:bg-slate-50 transition"
                  aria-label="戻る"
                >
                  ← 戻る
                </button>
                <h1 className="text-2xl font-semibold text-slate-800">教員用 問題管理</h1>
              </div>

              <div className="ml-auto">
                <button
                  className="inline-flex items-center gap-2 px-3 h-10 rounded-md bg-white border border-slate-200 text-sm shadow-sm hover:bg-slate-50 transition"
                  onClick={() => nav('/question/create')}
                >
                  ＋ 作成
                </button>
              </div>
            </div>

            {/* 検索・フィルタ群 */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center w-full sm:w-1/2 max-w-2xl bg-white border border-slate-200 rounded-full shadow-sm px-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="タイトルで検索"
                  className="h-10 flex-1 px-4 text-sm text-slate-700 placeholder:text-slate-400 bg-transparent focus:outline-none"
                  aria-label="タイトル検索"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="h-8 w-8 flex items-center justify-center text-slate-400 hover:text-slate-600 transition"
                    aria-label="検索クリア"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:ml-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-10 px-3 text-sm border rounded-md bg-white"
                >
                  <option value="">すべて</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as any)}
                  className="h-10 px-3 text-sm border-2 border-blue-200rounded-md bg-white"
                >
                  <option value="title">タイトル</option>
                  <option value="category">カテゴリ</option>
                  <option value="difficulty">難易度</option>
                </select>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as any)}
                  className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-md shadow-sm"
                  aria-label="並び替え順"
                >
                  <option value="desc">降順↓</option>
                  <option value="asc">昇順↑</option>
                </select>
              </div>
            </div>
          </div>
        </header>

        {/* テーブル */}
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full table-fixed text-sm border-separate">
            <colgroup>
              <col style={{ width: '60%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '20%' }} />
            </colgroup>
            <thead className="bg-gray-100 text-gray-700">
              <tr className="divide-x divide-gray-200">
                <th className="text-left font-semibold px-3 py-2 border-b">タイトル</th>
                <th className="whitespace-nowrap text-left font-semibold px-3 py-2 border-b">公開設定</th>
                <th className="whitespace-nowrap text-left font-semibold px-3 py-2 border-b">操作</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.length === 0 ? (
                <tr className="divide-x divide-gray-100">
                  <td colSpan={3} className="px-3 py-6 text-center text-slate-500">
                    条件に一致する問題はありません
                  </td>
                </tr>
              ) : (
                visibleItems.map((q) => {
                  const val = pubMap[q.question_id];
                  const saving = !!savingMap[q.question_id];
                  const err = errMap[q.question_id];
                  const disabled = saving || val === undefined;

                  return (
                    <tr key={q.question_id} className="border-b last:border-b-0 hover:bg-orange-50 divide-x divide-gray-100">
                      <td className="px-3 py-3">
                        <div className="font-medium text-gray-900 truncate" title={q.title}>{q.title}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {(q.category ?? '')}{q.difficulty ? ` / ${q.difficulty}` : ''}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <div className="inline-flex rounded-full border overflow-hidden">
                            <button
                              type="button"
                              disabled={disabled || val === 1}
                              onClick={() => {
                                if (val !== 1) {
                                  setPubMap((m) => ({ ...m, [q.question_id]: 1 }));
                                  void savePublic(q.question_id, 1);
                                }
                              }}
                              className={`px-3 py-1.5 text-xs font-semibold ${val === 1 ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'} ${disabled ? 'opacity-60' : ''}`}
                              title="公開にする"
                            >
                              公開
                            </button>
                            <button
                              type="button"
                              disabled={disabled || val === 0}
                              onClick={() => {
                                if (val !== 0) {
                                  setPubMap((m) => ({ ...m, [q.question_id]: 0 }));
                                  void savePublic(q.question_id, 0);
                                }
                              }}
                              className={`px-3 py-1.5 text-xs font-semibold ${val === 0 ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'} ${disabled ? 'opacity-60' : ''}`}
                              title="非公開にする"
                            >
                              非公開
                            </button>
                          </div>
                          {saving && <span className="text-[11px] text-gray-500">保存中…</span>}
                          {err && <span className="text-[11px] text-rose-600">{err}</span>}
                          {val === undefined && !saving && (
                            <span className="text-[11px] text-gray-400">取得中…</span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            className="px-3 py-2 rounded border bg-white hover:bg-slate-50"
                            onClick={() => nav(`/question/${q.question_id}`)}
                            title="回答画面を開く"
                          >
                            回答
                          </button>
                          <button
                            className="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
                            onClick={() => nav(`/question/edit/${q.question_id}`)}
                            title="編集画面を開く"
                          >
                            編集
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {toast && (
          <div className="fixed bottom-4 right-4 bg-black/80 text-white px-4 py-2 rounded-md">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}