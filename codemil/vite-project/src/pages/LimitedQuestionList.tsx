import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth';

type ApiProfile = { authority: string };
type QuestionRow = {
  question_id: number;
  title: string;
  category: string; // 取得はしても使わない
  difficulty: 'やさしい' | 'ふつう' | 'むずかしい'; // 取得はしても使わない
  creator_id: number | null;
  creatorName: string | null;
  limited_question?: 0 | 1;
  public_flag?: 0 | 1; // あれば使う。なければ後追いで補完
};

type Tab = 'all' | 'normal' | 'limited';
// 1ページあたりの件数
const PAGE_SIZE = 12;

export default function LimitedQuestionList() {
  const nav = useNavigate();

  // 認可
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ApiProfile | null>(null);
  const [user, setUser] = useState<User | null>(null);

  // データ
  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [err, setErr] = useState<string>('');

  // 検索用ステート（タイトル + 作成者）
  const [qKeyword, setQKeyword] = useState('');
  // ページング
  const [pageIndex, setPageIndex] = useState(0);

  // 公開フラグUI状態
  const [pubMap, setPubMap] = useState<Record<number, 0 | 1 | undefined>>({});
  const [savingMap, setSavingMap] = useState<Record<number, boolean>>({});
  const [errMap, setErrMap] = useState<Record<number, string | null>>({});

  // タブ
  const [tab, setTab] = useState<Tab>('all');

  // 権限
  const fetchProfile = useCallback(async (u: User) => {
    const token = await u.getIdToken();
    const res = await fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) { setLoading(false); return; }
    setProfile(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) void fetchProfile(u);
      else setLoading(false);
    });
    return unsub;
  }, [fetchProfile]);

  // 一覧取得
  const fetchQuestions = useCallback(async () => {
    try {
      const res = await fetch('/api/questions');
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      const list: QuestionRow[] = Array.isArray(data?.rows) ? data.rows : [];
      setRows(list);

      // public_flag 初期反映
      const base: Record<number, 0 | 1 | undefined> = {};
      for (const r of list) base[r.question_id] = r.public_flag as 0 | 1 | undefined;
      setPubMap(base);

      // 欠けてる分を補完
      const missing = list.filter(r => r.public_flag == null).map(r => r.question_id);
      if (missing.length && user) await hydratePublicFlags(user, missing);
    } catch (e: any) {
      setErr(e?.message ?? String(e));
    }
  }, [user]);

  useEffect(() => { void fetchQuestions(); }, [fetchQuestions]);

  // /api/questions/:id から public_flag を補完
  const hydratePublicFlags = useCallback(async (u: User, ids: number[]) => {
    try {
      const token = await u.getIdToken();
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
  }, []);

  // 保存（公開/非公開）
  const savePublic = useCallback(
    async (qid: number, nextVal: 0 | 1) => {
      if (!user) {
        setErrMap((m) => ({ ...m, [qid]: 'ログインが必要です' }));
        return;
      }
      setSavingMap((m) => ({ ...m, [qid]: true }));
      setErrMap((m) => ({ ...m, [qid]: null }));
      const prevVal = pubMap[qid];
      try {
        const token = await user.getIdToken();
        const res = await fetch(`/api/questions/${qid}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ public_flag: nextVal }),
        });
        if (!res.ok) {
          const t = await res.text().catch(() => '');
          throw new Error(`${res.status} ${t || ''}`.trim());
        }
        setRows((prev) => prev.map((r) => (r.question_id === qid ? { ...r, public_flag: nextVal } : r)));
      } catch (e: any) {
        setErrMap((m) => ({ ...m, [qid]: e?.message ?? '更新に失敗しました' }));
        setPubMap((m) => ({ ...m, [qid]: prevVal })); // ロールバック
      } finally {
        setSavingMap((m) => ({ ...m, [qid]: false }));
      }
    },
    [user, pubMap]
  );

  // 編集遷移（限定があれば最新の限定編集、無ければ通常編集）
  const goEdit = useCallback(async (q: QuestionRow) => {
    if (!q.limited_question) {
      nav(`/question/edit/${q.question_id}`);
      return;
    }
    try {
      const u = getAuth().currentUser;
      const token = u ? await u.getIdToken() : null;
      if (!token) {
        alert('ログイン情報が見つかりません。再ログインしてください。');
        return;
      }
      const resLatest = await fetch(`/api/limited-questions/latest-by-question/${q.question_id}`, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (resLatest.ok) {
        const data = await resLatest.json();
        const lid = Number(data?.limited_question_id);
        if (Number.isFinite(lid) && lid > 0) { nav(`/limited/edit/${lid}`); return; }
      }
      alert('限定イベントが見つかりませんでした。通常編集を開きます。');
      nav(`/question/edit/${q.question_id}`);
    } catch {
      alert('限定イベントの取得に失敗しました。通常編集を開きます。');
      nav(`/question/edit/${q.question_id}`);
    }
  }, [nav]);

  // タブ適用
  const filtered = useMemo(() => {
  let list = rows;
  if (tab === 'normal') list = list.filter((r) => (r.limited_question ?? 0) === 0);
  else if (tab === 'limited') list = list.filter((r) => (r.limited_question ?? 0) === 1);

  const k = qKeyword.trim().toLowerCase();
  if (k) {
    list = list.filter((r) =>
      (r.title ?? '').toLowerCase().includes(k) ||
      (r.creatorName ?? '').toLowerCase().includes(k)
    );
  }

  return list;
}, [rows, tab, qKeyword]);

// ページング計算（filtered に依存）
useEffect(() => {
  setPageIndex(0);
}, [filtered.length]);

const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
const start = pageIndex * PAGE_SIZE;
const paginated = filtered.slice(start, start + PAGE_SIZE);

// 権限チェック
  if (loading) return <p className="p-6">読み込み中…</p>;
  if (profile && profile.authority !== 'admin') {
    nav('/');
    return null;
  }

  // 小さめの公開/非公開トグル
  const StateBadge: React.FC<{ val: 0 | 1 | undefined }> = ({ val }) => {
    if (val === undefined) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] border-gray-200 text-gray-500">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-gray-300" />
          取得中…
        </span>
      );
    }
    if (val === 1) {
      return <span className="inline-flex rounded-full bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 text-[11px]">公開</span>;
    }
    return <span className="inline-flex rounded-full bg-gray-100 border border-gray-200 text-gray-700 px-2 py-0.5 text-[11px]">非公開</span>;
  };

  const ellipsize = (s: string, max = 30): string => {
    const chars = Array.from(s);
    return chars.length > max ? chars.slice(0, max).join('') + '...' : s;
  };

  const PublicToggle: React.FC<{ qid: number }> = ({ qid }) => {
    const val = pubMap[qid];
    const saving = !!savingMap[qid];
    const err = errMap[qid];
    const disabled = saving || val === undefined;

    
    return (
      <div className="flex flex-col items-center gap-1">
        <div className="inline-flex rounded-full border overflow-hidden">
          <button
            type="button"
            disabled={disabled || val === 1}
            onClick={() => {
              if (val !== 1) {
                setPubMap((m) => ({ ...m, [qid]: 1 }));
                void savePublic(qid, 1);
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
                setPubMap((m) => ({ ...m, [qid]: 0 }));
                void savePublic(qid, 0);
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
      </div>
    );
  };

  return (
    <div className="min-h-screen p-4">
      <div className="mx-auto max-w-6xl space-y-4">
        {/* ヘッダー行（タブ + 作成） */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* 左：検索（タイトル / 作成者） */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="タイトル・作成者で検索"
              value={qKeyword}
              onChange={(e) => setQKeyword(e.target.value)}
              className="px-3 py-2 border rounded text-sm w-72"
            />
          </div>


          {/* タブ */}
          <div className="inline-flex rounded-lg border border-gray-300 overflow-hidden">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`px-3 py-2 text-sm ${tab === 'all' ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >すべて</button>
            <button
              type="button"
              onClick={() => setTab('normal')}
              className={`px-3 py-2 text-sm border-l ${tab === 'normal' ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >通常</button>
            <button
              type="button"
              onClick={() => setTab('limited')}
              className={`px-3 py-2 text-sm border-l ${tab === 'limited' ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >限定</button>
          </div>

          {/* 右側：作成ボタン */}
          <div className="flex gap-2">
            <button
              onClick={() => nav('/question/create')}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 text-sm"
              title="通常問題の作成へ"
            >
              通常を作成
            </button>
            <button
              onClick={() => nav('/limited/create')}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 text-sm"
              title="期間限定問題の作成へ"
            >
              限定を作成
            </button>
          </div>
        </div>

        {err && (
          <div className="mb-1 p-3 rounded border border-rose-300 bg-rose-50 text-rose-700 text-sm">
            エラー: {err}
          </div>
        )}

        {/* テーブル */}
        {/* ページ切替（10件ごと） */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-sm text-slate-600">
            表示 {filtered.length === 0 ? 0 : start + 1} - {Math.min(start + PAGE_SIZE, filtered.length)} / {filtered.length}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              disabled={pageIndex <= 0}
              className="px-3 py-1 border rounded text-sm bg-white disabled:opacity-40"
            >
              ← 前へ
            </button>
            <div className="text-sm text-slate-600 px-2">{pageIndex + 1}/{totalPages}</div>
            <button
              type="button"
              onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              disabled={pageIndex >= totalPages - 1}
              className="px-3 py-1 border rounded text-sm bg-white disabled:opacity-40"
            >
              次へ →
            </button>
          </div>
        </div>
         <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
           <table className="min-w-full table-fixed text-sm border-separate">
             <thead className="bg-gray-100 text-gray-700">
               <tr className="divide-x divide-gray-200">
                 <th className="w-16 whitespace-nowrap text-center font-semibold px-3 py-2 border-b">ID</th>
                 <th className="w-[40%] text-left font-semibold px-3 py-2 border-b">タイトル</th>
                 <th className="w-32 whitespace-nowrap text-center font-semibold px-3 py-2 border-b">作成者</th>
                 <th className="w-48 whitespace-nowrap text-left font-semibold px-3 py-2 border-b">公開設定</th>
                 <th className="w-20 whitespace-nowrap text-left font-semibold px-3 py-2 border-b">種別</th>
                 <th className="w-24 whitespace-nowrap text-left font-semibold px-3 py-2 border-b">編集</th>
               </tr>
             </thead>

             <tbody>
               {filtered.length === 0 ? (
                 <tr className="divide-x divide-gray-100">
                   <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                     対象の問題がありません
                   </td>
                 </tr>
               ) : (
                 paginated.map((q) => {
                   const isLimited = (q.limited_question ?? 0) === 1;
                   return (
                     <tr
                       key={q.question_id}
                       className="border-b last:border-b-0 hover:bg-orange-50 divide-x divide-gray-100"
                     >
                       <td className="px-3 py-3 text-center">{q.question_id}</td>
                       <td className="px-3 py-3 min-w-[100px] leading-relaxed">
                       <span
                         className="block whitespace-nowrap overflow-hidden"
                         title={q.title}
                       >
                         {ellipsize(q.title, 30)}
                       </span>
                     </td>
                       <td className="px-3 py-3 min-w-[100px] leading-relaxed text-center">
                         <span className="inline-block max-w-[7.5rem] truncate" title={q.creatorName ?? '-'}>
                           {q.creatorName ?? '-'}
                         </span>
                       </td>
                       <td className="px-3 py-3 min-w-[150px] leading-relaxed text-center">
                         <PublicToggle qid={q.question_id} />
                       </td>
                       <td className="px-3 py-3 leading-relaxed text-center">
                         <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] border ${isLimited ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>
                           {isLimited ? '限定' : '通常'}
                         </span>
                       </td>
                       <td className="px-3 py-3">
                         <button
                           onClick={() => void goEdit(q)}
                           className={`inline-flex items-center justify-center px-4 py-2 h-9 rounded-lg text-white text-sm shadow-sm hover:opacity-90 ${isLimited ? 'bg-purple-600' : 'bg-blue-600'}`}
                           title={isLimited ? '期間限定の編集へ' : '通常の編集へ'}
                         >
                           編集
                         </button>
                       </td>
                     </tr>
                   );
                 })
               )}
             </tbody>
           </table>
         </div>

      </div>
    </div>
  );
}
