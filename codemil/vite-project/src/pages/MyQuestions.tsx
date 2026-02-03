import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth';

type MyRow = {
    question_id: number;
    title: string;
    category: string;
    difficulty: 'やさしい' | 'ふつう' | 'むずかしい';
    access_count?: number;
    favorite_count?: number;
    correct_count?: number;
    created_at?: string | null;
    updated_at?: string | null;
    public_flag?: 0 | 1;
};

const MyQuestions: React.FC = () => {
    const nav = useNavigate();
    const [rows, setRows] = useState<MyRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [authUser, setAuthUser] = useState<User | null>(null);
    const [error, setError] = useState<string | null>(null);
    // タイトル検索
    const [qTitle, setQTitle] = useState('');
    // ページング (1ページあたり件数)
    const PAGE_SIZE = 12;
    const [pageIndex, setPageIndex] = useState(0);

    // 難易度フィルター（空文字 = 全て）
    const [qDifficulty, setQDifficulty] = useState<'' | 'やさしい' | 'ふつう' | 'むずかしい'>('');
    const [pubMap, setPubMap] = useState<Record<number, 0 | 1 | undefined>>({});
    const [savingMap, setSavingMap] = useState<Record<number, boolean>>({});
    const [errMap, setErrMap] = useState<Record<number, string | null>>({});

    const fetchMine = useCallback(async (user: User) => {
        setLoading(true);
        setError(null);
        try {
        const token = await user.getIdToken();
        const res = await fetch('/api/questions/mine', {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
            const txt = await res.text();
            throw new Error(txt || `HTTP ${res.status}`);
        }
        const data = (await res.json()) as MyRow[];
        data.sort((a, b) => a.question_id - b.question_id);
        setRows(data);

        const next: Record<number, 0 | 1 | undefined> = {};
        for (const r of data) next[r.question_id] = r.public_flag as 0 | 1 | undefined;
        setPubMap(next);
        setErrMap({});

        const missingIds = data.filter(d => d.public_flag == null).map(d => d.question_id);
        if (missingIds.length > 0) {
            await hydratePublicFlags(user, missingIds);
        }
        } catch (e: any) {
        console.error('fetch /mine error:', e);
        setError('自分の問題一覧の取得に失敗しました');
        } finally {
        setLoading(false);
        }
    }, []);

    const hydratePublicFlags = useCallback(async (user: User, ids: number[]) => {
        try {
        const token = await user.getIdToken();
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
        }
    }, []);

    useEffect(() => {
        const auth = getAuth();
        return onAuthStateChanged(auth, (u) => {
        setAuthUser(u);
        if (u) void fetchMine(u);
        else {
            setRows([]);
            setLoading(false);
        }
        });
    }, [fetchMine]);

    const savePublic = useCallback(
        async (qid: number, nextVal: 0 | 1) => {
        if (!authUser) {
            setErrMap((m) => ({ ...m, [qid]: 'ログインが必要です' }));
            return;
        }
        setSavingMap((m) => ({ ...m, [qid]: true }));
        setErrMap((m) => ({ ...m, [qid]: null }));
        const prevVal = pubMap[qid];
        try {
            const token = await authUser.getIdToken();
            const res = await fetch(`/api/questions/${qid}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ public_flag: nextVal }),
            });
            if (!res.ok) {
            const t = await res.text().catch(() => '');
            throw new Error(`${res.status} ${t || ''}`.trim());
            }
            // rows 側も同期
            setRows((prev) => prev.map((r) => (r.question_id === qid ? { ...r, public_flag: nextVal } : r)));
            setErrMap((m) => ({ ...m, [qid]: null }));
        } catch (e: any) {
            setErrMap((m) => ({ ...m, [qid]: e?.message ?? '更新に失敗しました' }));
            // ロールバック
            setPubMap((m) => ({ ...m, [qid]: prevVal }));
        } finally {
            setSavingMap((m) => ({ ...m, [qid]: false }));
        }
        },
        [authUser, pubMap]
    );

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
 
    // フィルタ済み行（タイトル検索を反映）
    const filteredRows = useMemo(() => {
         const q = qTitle.trim().toLowerCase();
         const diff = qDifficulty;
         if (!q && !diff) return rows;
         return rows.filter((r) => {
             const matchesTitle = (r.title ?? '').toLowerCase().includes(q);
             const matchesDifficulty = diff === '' || r.difficulty === diff;
             return matchesTitle && matchesDifficulty;
         });
     }, [rows, qTitle, qDifficulty]);
 
    // filteredRows の変更でページをリセット
    useEffect(() => {
        setPageIndex(0);
    }, [filteredRows.length]);
 
    const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
    const start = pageIndex * PAGE_SIZE;
    const paginatedRows = filteredRows.slice(start, start + PAGE_SIZE);
 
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
                className={`px-3 py-1.5 text-xs font-semibold ${
                val === 1 ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
                } ${disabled ? 'opacity-60' : ''}`}
                title="公開にする"
            >
                公開
            </button>
            <button
                type="button"
                disabled={disabled || val === 0}
                onClick={() => {
                if (val !== 0) {
                    setPubMap((m) => ({ ...m, [qid]: 0 })); // 楽観更新
                    void savePublic(qid, 0);
                }
                }}
                className={`px-3 py-1.5 text-xs font-semibold ${
                val === 0 ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
                } ${disabled ? 'opacity-60' : ''}`}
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

    if (loading) return <div className="p-4">Loading...</div>;
    if (!authUser) {
        return (
        <div className="p-4 space-y-3">
            <p>ログインが必要です。</p>
            <button className="px-3 py-2 rounded border hover:bg-gray-50" onClick={() => nav('/login')}>
            ログインへ
            </button>
        </div>
        );
    }

    return (
        <div className="p-4">
        <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold">自分の問題一覧</h2>
                <input
                    type="text"
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    placeholder="タイトルで検索"
                    className="px-3 py-2 border rounded text-sm w-64"
                />
                <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value as any)}
                    className="px-3 py-2 border rounded text-sm"
                >
                    <option value="">全ての難易度</option>
                    <option value="やさしい">やさしい</option>
                    <option value="ふつう">ふつう</option>
                    <option value="むずかしい">むずかしい</option>
                </select>
            </div>
            <div className="flex gap-2">
            <button
                className="px-3 py-2 rounded border hover:bg-gray-50"
                onClick={() => fetchMine(authUser)}
                title="再読み込み"
            >
                更新
            </button>
            <button className="px-3 py-2 rounded border hover:bg-gray-50" onClick={() => nav('/question/create')}>
                新しく作る
            </button>
            </div>
        </div>

        {error && (
             <div className="mb-3 p-3 rounded border border-rose-300 bg-rose-50 text-rose-700 text-sm">
             {error}
             </div>
         )}

        {/* ページ切替（12件ごと） */}
        <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-sm text-slate-600">
                表示 {filteredRows.length === 0 ? 0 : start + 1} - {Math.min(start + PAGE_SIZE, filteredRows.length)} / {filteredRows.length}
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

        <div className="rounded-2xl border bg-white overflow-hidden">
             <table className="table-auto w-full text-sm">
             <thead className="bg-slate-50">
                 <tr>
                 <th className="border px-3 py-2 w-[45%]">タイトル</th>
                 <th className="border px-3 py-2 w-28">カテゴリ</th>
                 <th className="border px-3 py-2 w-28">難易度</th>
                 <th className="border px-3 py-2 w-40">公開設定</th>
                 <th className="border px-3 py-2 w-24">編集</th>
                 </tr>
             </thead>
             <tbody>
                {filteredRows.length === 0 && (
                <tr>
                    <td colSpan={5} className="border px-3 py-6 text-center text-slate-500">
                    まだ問題がありません
                    </td>
                </tr>
                )}
                {paginatedRows.map((r) => (
                <tr key={r.question_id} className="hover:bg-orange-50">
                    <td className="border px-3 py-3">
                    <span className="block truncate max-w-full" title={r.title}>
                        {ellipsize(r.title, 30)}
                    </span>
                    </td>
                    <td className="border px-3 py-3 text-center">{r.category}</td>
                    <td className="border px-3 py-3 text-center">{r.difficulty}</td>
                    <td className="border px-3 py-3 text-center">
                    <PublicToggle qid={r.question_id} />
                    </td>
                    <td className="border px-3 py-3 text-center">
                    <button
                        onClick={() => nav(`/question/edit/${r.question_id}`)}
                        className="inline-flex items-center justify-center px-4 py-2 h-10 min-w-[72px] whitespace-nowrap rounded-lg bg-blue-600 text-white text-sm shadow-sm hover:opacity-90"
                    >
                        編集
                    </button>
                    </td>
                </tr>
                ))}
             </tbody>
             </table>
         </div>
        </div>
    );
};

export default MyQuestions;