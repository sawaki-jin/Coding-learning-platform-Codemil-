import React, { useEffect, useState, useMemo, useRef } from 'react';
import { getAuth } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

type Q = { question_id: number; title: string; category?: string; difficulty?: string };
type Row = { user_id:number; name:string; username:string|null; phone:string|null; score:number|null; completed_at:string|null };

const PAGE_SIZE = 4;

export default function StudentQuestionProgress() {
  const auth = getAuth();
  const nav = useNavigate();
  const [questions, setQuestions] = useState<Q[]>([]);
  const [qid, setQid] = useState<number|null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const [sortKey, setSortKey] = useState<'score' | 'name' | 'date'>('score');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // ドロップダウン用
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageIndex, setPageIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const visibleQuestions = useMemo(() => {
    const filtered = questions.filter(q =>
      q.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const start = pageIndex * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [questions, pageIndex, searchTerm]);

  const visibleRows = useMemo(() => {
    const arr = [...rows];
    arr.sort((a, b) => {
      if (sortKey === 'score') {
        const va = (a.score ?? Number.NEGATIVE_INFINITY);
        const vb = (b.score ?? Number.NEGATIVE_INFINITY);
        return sortOrder === 'asc' ? va - vb : vb - va;
      }
      if (sortKey === 'name') {
        const va = (a.name || '').toLowerCase();
        const vb = (b.name || '').toLowerCase();
        return sortOrder === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      const ta = a.completed_at ? new Date(a.completed_at).getTime() : 0;
      const tb = b.completed_at ? new Date(b.completed_at).getTime() : 0;
      return sortOrder === 'asc' ? ta - tb : tb - ta;
    });
    return arr;
  }, [rows, sortKey, sortOrder]);

  const getToken = async ()=> {
    const u = auth.currentUser; if (!u) throw new Error('not-auth');
    return u.getIdToken();
  };

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        const me = await fetch('/api/teachers/me', { headers: { Authorization: `Bearer ${token}` } });
        if (!me.ok) throw new Error('not-teacher');

        const res = await fetch('/api/teachers/questions', { headers:{ Authorization:`Bearer ${token}` }});
        if (!res.ok) throw new Error(await res.text());
        const list: Q[] = await res.json();
        setQuestions(list);
        if (list[0]) setQid(list[0].question_id);
      } catch (e) {
        console.error(e);
        nav('/', { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadProgress = async (questionId:number) => {
    try {
      const token = await getToken();
      const res = await fetch(`/api/teachers/progress?question_id=${questionId}`, { headers:{ Authorization:`Bearer ${token}` }});
      if (!res.ok) throw new Error(await res.text());
      const data: Row[] = await res.json();
      setRows(data);
    } catch (e) {
      console.error(e);
      setToast('進捗の取得に失敗しました');
    }
  };

  useEffect(() => {
    if (qid != null) void loadProgress(qid);
  }, [qid]);
  if (loading) return <div className="p-4">読み込み中…</div>;

    return (
      <div className="min-h-screen bg-slate-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => nav(-1)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-white border border-slate-200 text-sm shadow-sm hover:bg-slate-50 transition h-10">
                ← 戻る
              </button>
              <h1 className="text-2xl font-semibold text-slate-800">問題別 進捗一覧</h1>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              {/* 🔽 カスタムドロップダウン */}
            <div className="flex items-center gap-3 w-full md:w-auto relative" ref={menuRef}>
              <label className="text-sm text-slate-600 hidden md:block">問題を選択</label>
                <button
                  type="button"
                  className="text-sm px-3 py-2 border-2 border-slate-200 rounded-md bg-white shadow-sm min-w-[16rem] text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={() => setMenuOpen(s => !s)}
                >
                  <span className="font-medium">
                    {qid
                      ? questions.find(q => q.question_id === qid)?.title ?? `問題 ${qid}`
                      : '問題を選択'}
                  </span>
                  {/* ▼アイコンを右側に追加 */}
                  <svg
                    className={`w-4 h-4 text-slate-400 transform transition-transform duration-200 ${menuOpen ? 'rotate-180' : 'rotate-0'}`}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
                      clipRule="evenodd" />
                  </svg>
                </button>
              {menuOpen && (
                <div className="absolute top-full mt-2 w-[28rem] bg-white border-2 rounded-md shadow-lg z-50">
                  <div className="p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        type="text"
                        placeholder="検索..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="flex-1 h-10 px-3 border rounded text-sm"
                      />
                      <button
                        disabled={pageIndex <= 0}
                        onClick={() => setPageIndex(p => Math.max(0, p - 1))}
                        className="h-16 px-3 border rounded text-sm bg-white disabled:opacity-40"
                      >
                        ← 前
                      </button>
                      <button
                        disabled={pageIndex >= totalPages - 1}
                        onClick={() => setPageIndex(p => Math.min(totalPages - 1, p + 1))}
                        className="h-16 px-3 border rounded text-sm bg-white disabled:opacity-40"
                      >
                        次 →
                      </button>
                    </div>

                      <ul className="max-h-[20rem] overflow-auto space-y-1 divide-y divide-slate-200">
                        {visibleQuestions.map(q => (
                          <li key={q.question_id}>
                            <button
                              type="button"
                              className={`w-full text-left px-3 py-2 rounded ${
                                qid === q.question_id ? 'bg-slate-100' : 'hover:bg-slate-50'
                              }`}
                              onClick={() => {
                                setQid(q.question_id);
                                setMenuOpen(false);
                              }}
                            >
                              {q.title} {q.difficulty ? `(${q.difficulty})` : ''}
                            </button>
                          </li>
                        ))}
                      </ul>
                  </div>
                </div>
              )}
            </div>

              {/* ソート操作（見た目を統一） */}
              <div className="flex items-center gap-2 ml-3">
                <select
                  value={sortKey}
                  onChange={e => setSortKey(e.target.value as any)}
                 className="h-10 text-sm px-3 border-2 border-slate-200 rounded bg-white 
                            focus:outline-none focus:ring-2 focus:ring-blue-500 
                            active:border-blue-500"
                  aria-label="並び替えキー"
                >
                  <option value="score">スコア</option>
                  <option value="name">氏名</option>
                  <option value="date">回答日</option>
                </select>
                <button
                  onClick={() => setSortOrder(o => (o === 'desc' ? 'asc' : 'desc'))}
                  className="h-10 text-sm px-3 py-2 border-2 border-slate-200 rounded bg-white 
                    flex items-center gap-2 
                    focus:outline-none focus:ring-2 focus:ring-blue-500 
                    active:border-blue-500"

                  aria-pressed={sortOrder === 'desc'}
                >
                  {sortOrder === 'desc' ? '降順 ↓' : '昇順 ↑'}
                </button>
              </div>
            </div>
          </header>

          <section className="rounded-lg bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b bg-slate-50">
              <h2 className="text-lg font-medium text-slate-800">進捗</h2>
            </div>

            <div className="p-4 overflow-x-auto">
              <table className="min-w-full text-sm table-auto">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-2 px-3">氏名</th>
                    <th className="py-2 px-3">ユーザーネーム</th>
                    <th className="py-2 px-3 text-right">スコア</th>
                    <th className="py-2 px-3">回答日</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(r => (
                    <tr key={r.user_id} className="border-t hover:bg-slate-50">
                      <td className="py-3 px-3 align-top">
                        <div className="font-medium text-slate-800">{r.name}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">@{r.username ?? '-'}</td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700">{r.score ?? '-'}</td>
                      <td className="py-3 px-3 text-slate-500">
                        {r.completed_at ? new Date(r.completed_at).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}

                  {!rows.length && (
                    <tr>
                      <td className="py-12 text-center text-slate-500" colSpan={5}>
                        該当データはありません
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {toast && (
            <div className="fixed bottom-4 right-4 bg-black/80 text-white px-4 py-2 rounded-md">
              {toast}
            </div>
          )}
        </div>
      </div>
    );
}