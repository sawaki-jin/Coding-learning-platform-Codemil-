import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

type ApiProfile = { authority: string };

type Difficulty = 'やさしい' | 'ふつう' | 'むずかしい';
type Category = 'アルゴリズム' | '数学' | 'その他';

function Md({ text }: { text: string }) {
    return (
        <div className="prose max-w-none">
        <ReactMarkdown remarkPlugins={[remarkMath, remarkBreaks]} rehypePlugins={[rehypeKatex]}>
            {text}
        </ReactMarkdown>
        </div>
    );
}

/* ============ 右下：数式キーパッド ============ */
type WrapSpec = { kind: 'sub' | 'sup'; value: string };
function FloatingMathKeypad({ insert }: { insert: (snippet: string, wrap?: WrapSpec) => void }) {
    const btn = 'px-2 py-1 border rounded text-sm bg-white shadow';
    const m = (s: string) => `$${s}$ `;
    const [open, setOpen] = useState(true);

    const items: Array<{ label: string; click: () => void; title?: string }> = [
        { label: 'X²', title: '選択→^{2}', click: () => insert('', { kind: 'sup', value: '2' }) },
        { label: 'Xᵏ', title: '選択→^{k}', click: () => insert('', { kind: 'sup', value: 'k' }) },
        { label: 'X₁', title: '選択→_{1}', click: () => insert('', { kind: 'sub', value: '1' }) },
        { label: 'Xₙ', title: '選択→_{n}', click: () => insert('', { kind: 'sub', value: 'n' }) },
        { label: 'Xᵢ', title: '選択→_{i}', click: () => insert('', { kind: 'sub', value: 'i' }) },
        { label: '≦', title: '≦', click: () => insert('≦') },
        { label: '≠', title: '≠', click: () => insert('≠') },
        { label: '≒', title: '≒', click: () => insert('≒') },
        { label: '…', click: () => insert(m('\\dots ')) },
        { label: 'N M', click: () => insert('N M ') },
    ];

    return (
        <div className="fixed right-4 bottom-4 z-50">
        <button onClick={() => setOpen((o) => !o)} className="px-3 py-2 rounded-full bg-amber-500 text-white shadow">
            {open ? '⌨ キーパッドを畳む' : '⌨ キーパッド'}
        </button>
        {open && (
            <div className="mt-2 w-[380px] max-w-[92vw] p-3 bg-white border rounded-xl shadow-xl grid grid-cols-5 gap-2">
            {items.map((it, i) => (
                <button
                key={i}
                type="button"
                title={it.title}
                className={btn}
                onMouseDown={(e) => e.preventDefault()}
                onClick={it.click}
                >
                {it.label}
                </button>
            ))}
            </div>
        )}
        </div>
    );
}

/* ============ 型と初期値 ============ */
type FormState = {
    title: string;
    category: Category;
    difficulty: Difficulty;

    question: string;
    constraints: string;
    input_format: string;
    input_desc: string;
    output_format: string;
    output_desc: string;
    hint: string;

    sample_input1: string;
    sample_answer1: string;
    sample_input2: string;
    sample_answer2: string;
    sample_input3: string;
    sample_answer3: string;

    correct_input1: string;
    correct_answer1: string;
    correct_input2: string;
    correct_answer2: string;
    correct_input3: string;
    correct_answer3: string;
    correct_input4: string;
    correct_answer4: string;
    correct_input5: string;
    correct_answer5: string;

    public_flag: 0 | 1;
};

const initialForm: FormState = {
    title: '',
    category: 'その他',
    difficulty: 'ふつう',
    question: '',
    constraints: '',
    input_format: '',
    input_desc: '標準入力から与えられる',
    output_format: '',
    output_desc: '',
    hint: '',
    sample_input1: '',
    sample_answer1: '',
    sample_input2: '',
    sample_answer2: '',
    sample_input3: '',
    sample_answer3: '',
    correct_input1: '',
    correct_answer1: '',
    correct_input2: '',
    correct_answer2: '',
    correct_input3: '',
    correct_answer3: '',
    correct_input4: '',
    correct_answer4: '',
    correct_input5: '',
    correct_answer5: '',
    public_flag: 0,
};

type TAKey =
    | 'question'
    | 'constraints'
    | 'input_format'
    | 'input_desc'
    | 'output_format'
    | 'output_desc'
    | 'hint';

type SimpleQuestionRow = {
    question_id: number;
    title: string;
    limited_question?: number;
    public_flag?: 0 | 1;
};

export default function LimitedQuestionCreate() {
    const nav = useNavigate();

    // ---- 認証・権限 ----
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<ApiProfile | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchProfile = useCallback(async (u: User) => {
        const token = await u.getIdToken();
        const res = await fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) {
        setLoading(false);
        return;
        }
        setProfile(await res.json());
        setLoading(false);
    }, []);

    useEffect(() => {
        const auth = getAuth();
        return onAuthStateChanged(auth, async (u) => {
        setUser(u);
        if (u) await fetchProfile(u);
        else setLoading(false);
        });
    }, [fetchProfile]);

    // ---- 画面ステート ----
    const [mode, setMode] = useState<'new' | 'existing'>('new');
    const [form, setForm] = useState<FormState>(initialForm);
    const [errors, setErrors] = useState<{ title?: boolean; question?: boolean; ca1?: boolean }>({});
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState('');

    // キーパッド用
    const [activeField, setActiveField] = useState<TAKey | null>(null);
    const activeElRef = useRef<HTMLTextAreaElement | null>(null);

    // プレビュー
    const [preview, setPreview] = useState<
        Pick<FormState, 'question' | 'constraints' | 'input_format' | 'input_desc' | 'output_format' | 'output_desc' | 'hint'>
    >({
        question: '',
        constraints: '',
        input_format: '',
        input_desc: '',
        output_format: '',
        output_desc: '',
        hint: '',
    });
    const updatePreview = () => {
        setPreview({
        question: form.question,
        constraints: form.constraints,
        input_format: form.input_format,
        input_desc: form.input_desc,
        output_format: form.output_format,
        output_desc: form.output_desc,
        hint: form.hint,
        });
    };

    const insertSmart = (snippet: string, wrap?: WrapSpec) => {
        if (!activeField || !activeElRef.current) return;
        const el = activeElRef.current;
        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;
        const before = form[activeField].slice(0, start);
        const after = form[activeField].slice(end);
        const sel = form[activeField].slice(start, end);
        let toInsert = snippet;
        if (wrap) {
        const base = sel || 'X';
        toInsert = wrap.kind === 'sub' ? `$${base}_{${wrap.value}}$ ` : `$${base}^{${wrap.value}}$ `;
        }
        const next = before + toInsert + after;
        const pos = before.length + toInsert.length;
        setForm((prev) => ({ ...prev, [activeField]: next }));
        requestAnimationFrame(() => {
        if (activeElRef.current) {
            activeElRef.current.focus({ preventScroll: true } as any);
            try {
            activeElRef.current.setSelectionRange(pos, pos);
            } catch {}
        }
        });
    };

    // 限定イベント情報
    const [limitedTitle, setLimitedTitle] = useState('');
    const [eventStartLocal, setEventStartLocal] = useState('');
    const [eventEndLocal, setEventEndLocal] = useState('');

    // 既存問題指定用
    const [allQuestions, setAllQuestions] = useState<SimpleQuestionRow[]>([]);
    const [selectedQid, setSelectedQid] = useState<number | null>(null);

    // 公開フラグ
    const [publicFlag, setPublicFlag] = useState<boolean>(true);

    useEffect(() => {
        // 既存問題一覧（限定でないものを優先的に表示）
        (async () => {
        try {
            const res = await fetch('/api/questions');
            if (!res.ok) return;
            const data = await res.json();
            const rows: SimpleQuestionRow[] = (data?.rows ?? []).map((r: any) => ({
            question_id: r.question_id,
            title: r.title,
            limited_question: r.limited_question ?? 0,
            public_flag: r.public_flag ?? 0,
            }));
            setAllQuestions(rows);
        } catch {}
        })();
    }, []);

    // 共通ユーティリティ
    const clean = (v?: string) => (v && v.trim() !== '' ? v : null);
    const toIsoOrNull = (local: string): string | null => {
        if (!local || !local.trim()) return null;
        const d = new Date(local);
        if (isNaN(+d)) return null;
        return d.toISOString();
    };

    // バインド
    const bind = (key: keyof FormState, opts?: { required?: boolean }) => ({
        value: form[key] as any,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setForm((prev) => ({ ...prev, [key]: (e.target as any).value }));
        if (opts?.required) {
            setErrors((prev) => ({
            ...prev,
            title: key === 'title' ? !e.target.value.trim() : prev.title,
            question: key === 'question' ? !e.target.value.trim() : prev.question,
            ca1: key === 'correct_answer1' ? !e.target.value.trim() : prev.ca1,
            }));
        }
        },
    });

    // 保存
    const handleSave = async () => {
        setMsg('');
        if (!user) {
        setMsg('ログインが必要です');
        return;
        }

        // === 期間バリデーション（フロントで早めに弾く） ===
        if (!eventStartLocal || !eventEndLocal) {
        setMsg('❌ 開始・終了の両方を入力してください');
        return;
        }
        const s = new Date(eventStartLocal);
        const e = new Date(eventEndLocal);
        if (!Number.isFinite(+s) || !Number.isFinite(+e)) {
        setMsg('❌ 開始/終了日時の形式が不正です（再入力してください）');
        return;
        }
        if (+s >= +e) {
        setMsg('❌ 期間が不正です（開始 < 終了 になるようにしてください）');
        return;
        }

        setSaving(true);
        try {
        const token = await user.getIdToken();

        let createdQuestionId: number | null = null;

        if (mode === 'new') {
            // 必須チェック
            const nextErr = {
            title: !form.title.trim(),
            question: !form.question.trim(),
            ca1: !form.correct_answer1.trim(),
            };
            setErrors(nextErr);
            if (nextErr.title || nextErr.question || nextErr.ca1) {
            setSaving(false);
            setMsg('必須：タイトル／問題文／correct_answer1 を入力してください');
            return;
            }

            // 1) 問題作成（limited_question=1でPOST）
            const payloadQ = {
            title: form.title,
            category: form.category,
            difficulty: form.difficulty,
            question: form.question,
            constraints: clean(form.constraints),
            input_format: clean(form.input_format),
            input_desc: clean(form.input_desc),
            output_format: clean(form.output_format),
            output_desc: clean(form.output_desc),
            hint: clean(form.hint),
            sample_input1: clean(form.sample_input1),
            sample_answer1: clean(form.sample_answer1),
            sample_input2: clean(form.sample_input2),
            sample_answer2: clean(form.sample_answer2),
            sample_input3: clean(form.sample_input3),
            sample_answer3: clean(form.sample_answer3),
            correct_input1: clean(form.correct_input1),
            correct_input2: clean(form.correct_input2),
            correct_input3: clean(form.correct_input3),
            correct_input4: clean(form.correct_input4),
            correct_input5: clean(form.correct_input5),
            correct_answer1: form.correct_answer1,
            correct_answer2: clean(form.correct_answer2),
            correct_answer3: clean(form.correct_answer3),
            correct_answer4: clean(form.correct_answer4),
            correct_answer5: clean(form.correct_answer5),
            limited_question: 1 as const,
            public_flag: publicFlag ? 1 : 0,
            };
            const resQ = await fetch('/api/questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payloadQ),
            });
            if (!resQ.ok) throw new Error(await resQ.text());
            const qdata = await resQ.json();
            createdQuestionId = Number(qdata?.question_id ?? qdata?.id);
            if (!Number.isFinite(createdQuestionId)) throw new Error('question_id を取得できませんでした');
        } else {
            // 既存指定
            if (!selectedQid) throw new Error('既存問題を選択してください');
            createdQuestionId = selectedQid;

            // 既存問題を限定化（limited_question=1）
            {
            const resp = await fetch(`/api/questions/${createdQuestionId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ limited_question: 1, public_flag: publicFlag ? 1 : 0 }),
            });
            if (!resp.ok && resp.status !== 204) {
                throw new Error('既存問題の限定化に失敗しました');
            }
            }
        }

        // 2) 限定イベントの作成
        const payloadL = {
            question_id: createdQuestionId,
            title: limitedTitle.trim() || form.title || '期間限定問題',
            event_start_at: toIsoOrNull(eventStartLocal),
            event_end_at: toIsoOrNull(eventEndLocal),
        };
        const resL = await fetch('/api/limited-questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payloadL),
        });
        if (!resL.ok) {
            const text = await resL.text();
            try {
            const j = JSON.parse(text);
            throw new Error(j?.error || text || '作成に失敗しました');
            } catch {
            throw new Error(text || '作成に失敗しました');
            }
        }
        const data = await resL.json();
        const newId = Number(data?.question_id ?? data?.id);
        if (Number.isFinite(newId)) {
            window.location.assign(`/limited-questions`);
        } else {
            alert('作成しました（ID取得不可）');
        }
        } catch (e: any) {
        setMsg('❌ ' + (e?.message ?? String(e)));
        } finally {
        setSaving(false);
        }
    };

    const resetAll = () => {
        setForm(initialForm);
        setErrors({});
        setMsg('');
    };

    // --- 権限チェック ---
    if (loading) return <p className="p-6">読み込み中…</p>;
    if (profile && profile.authority !== 'admin') {
        nav('/');
        return null;
    }

    const Label = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
        <span className="font-semibold">
        {children}
        {required && <span className="text-red-600"> *</span>}
        </span>
    );

    const input = 'mt-1 w-full border rounded p-2';
    const group = 'grid grid-cols-1 lg:grid-cols-2 gap-6';

    return (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between lg:col-span-1">
            <h2 className="text-2xl font-bold">期間限定問題の作成</h2>
            <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-600">公開設定</span>
            <div className="inline-flex rounded-full border overflow-hidden">
                <button
                type="button"
                onClick={() => setPublicFlag(true)}
                className={'px-4 py-1.5 text-sm font-semibold ' + (publicFlag ? 'bg-blue-600 text-white' : 'bg-white text-gray-700')}
                >
                公開
                </button>
                <button
                type="button"
                onClick={() => setPublicFlag(false)}
                className={'px-4 py-1.5 text-sm font-semibold ' + (!publicFlag ? 'bg-blue-600 text-white' : 'bg-white text-gray-700')}
                >
                非公開
                </button>
            </div>
            </div>
        </div>

        <div className="flex items-center justify-between lg:col-span-1">
            <h3 className="text-2xl font-bold">プレビュー</h3>
            <button onClick={updatePreview} className="px-4 py-2 rounded bg-emerald-600 text-white shadow">
            プレビュー更新
            </button>
        </div>

        {/* 左：タブ（新規 ←初期）/ 既存指定 */}
        <div className="space-y-4">
            <div className="flex gap-2">
            <button
                type="button"
                className={`px-4 py-2 rounded-xl border ${mode === 'new' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white'}`}
                onClick={() => setMode('new')}
            >
                新規問題を作成
            </button>
            <button
                type="button"
                className={`px-4 py-2 rounded-xl border ${mode === 'existing' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white'}`}
                onClick={() => setMode('existing')}
            >
                既存問題を指定
            </button>
            </div>

            {/* 限定イベント情報 */}
            <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">限定イベント情報</h4>
            <label className="block">
                <Label>限定タイトル</Label>
                <input className={input} value={limitedTitle} onChange={(e) => setLimitedTitle(e.target.value)} />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                <Label>開始日時</Label>
                <input type="datetime-local" className={input} value={eventStartLocal} onChange={(e) => setEventStartLocal(e.target.value)} />
                </label>
                <label className="block">
                <Label>終了日時</Label>
                <input type="datetime-local" className={input} value={eventEndLocal} onChange={(e) => setEventEndLocal(e.target.value)} />
                </label>
            </div>
            </div>

            {/* キーパッド */}
            <FloatingMathKeypad insert={(s, w) => insertSmart(s, w)} />

            {mode === 'new' ? (
            <>
                {/* 新規作成フォーム */}
                <label className="block">
                <Label required>タイトル</Label>
                <input
                    className={`mt-1 w-full border rounded p-2 ${errors.title ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="例) A - Sum of Pairs"
                    {...bind('title', { required: true })}
                />
                <p className="text-xs text-gray-500 mt-1">見出し。短く要点を。</p>
                </label>

                <div className="grid grid-cols-2 gap-3">
                <label className="block">
                    <Label>カテゴリ</Label>
                    <select className="mt-1 w-full border rounded p-2" {...bind('category')}>
                    <option value="アルゴリズム">アルゴリズム</option>
                    <option value="数学">数学</option>
                    <option value="その他">その他</option>
                    </select>
                </label>
                <label className="block">
                    <Label>難易度</Label>
                    <select className="mt-1 w-full border rounded p-2" {...bind('difficulty')}>
                    <option value="やさしい">やさしい</option>
                    <option value="ふつう">ふつう</option>
                    <option value="むずかしい">むずかしい</option>
                    </select>
                </label>
                </div>

                {(
                [
                    ['question', '問題文', true, 8, '長さ N の数列 A が与えられる… 等'],
                    ['constraints', '制約', false, 5, '1 ≦ N ≦ 100\n1 ≦ M ≦ 100\n入力は全て整数'],
                    ['input_format', '入力の形式', false, 4, 'N\nM'],
                    ['input_desc', '入力の説明', false, 3, '標準入力で与えられる'],
                    ['output_format', '出力の形式', false, 3, 'X'],
                    ['output_desc', '出力の説明', false, 3, 'NとMを加算した合計を出力せよ。'],
                    ['hint', 'ヒント', false, 3, '方針の導入、計算量の見積もりなど'],
                ] as [TAKey, string, boolean, number, string][]
                ).map(([key, label, required, rows, ph]) => {
                const err = key === 'question' ? errors.question : false;
                return (
                    <label key={key} className="block">
                    <span className="font-semibold">
                        {label}
                        {required && <span className="text-red-600"> *</span>}
                    </span>
                    <textarea
                        className={`mt-1 w-full border rounded p-2 font-mono ${err ? 'border-red-500' : 'border-gray-300'}`}
                        placeholder={ph}
                        rows={rows}
                        value={form[key]}
                        onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                        onFocus={(e) => {
                        setActiveField(key);
                        activeElRef.current = e.currentTarget;
                        }}
                    />
                    </label>
                );
                })}

                {/* サンプル・採点 */}
                <div className={group}>
                <div>
                    <h4 className="font-semibold mb-1">サンプルケース（公開）</h4>
                    {(
                    [
                        { key: 'sample_input1', label: 'サンプル入力1' },
                        { key: 'sample_answer1', label: 'サンプル回答1' },
                        { key: 'sample_input2', label: 'サンプル入力2' },
                        { key: 'sample_answer2', label: 'サンプル回答2' },
                        { key: 'sample_input3', label: 'サンプル入力3' },
                        { key: 'sample_answer3', label: 'サンプル回答3' },
                    ] as const
                    ).map(({ key, label }) => (
                    <label key={key} className="block">
                        <span className="font-semibold">{label}</span>
                        <textarea className={`${input} font-mono`} rows={3} {...bind(key)} />
                    </label>
                    ))}
                    <p className="text-xs text-gray-500 mt-1">※受験者に表示されます</p>
                </div>

                <div>
                    <h4 className="font-semibold mb-1">採点用テスト（非公開）</h4>
                    {(
                    [
                        { key: 'correct_input1', label: '入力値1', required: false },
                        { key: 'correct_answer1', label: '回答値1', required: true },
                        { key: 'correct_input2', label: '入力値2', required: false },
                        { key: 'correct_answer2', label: '回答値2', required: false },
                        { key: 'correct_input3', label: '入力値3', required: false },
                        { key: 'correct_answer3', label: '回答値3', required: false },
                        { key: 'correct_input4', label: '入力値4', required: false },
                        { key: 'correct_answer4', label: '解答値4', required: false },
                        { key: 'correct_input5', label: '入力値5', required: false },
                        { key: 'correct_answer5', label: '解答値5', required: false },
                    ] as const
                    ).map(({ key, label, required }) => (
                    <label key={key} className="block">
                        <span className="font-semibold">
                        {label}
                        {required && <span className="text-red-600"> *</span>}
                        </span>
                        <textarea
                        className={`${input} font-mono ${
                            key === 'correct_answer1' && errors.ca1 ? 'border-red-500' : 'border-gray-300'
                        }`}
                        rows={3}
                        {...bind(key as any, required ? { required: true } : undefined)}
                        />
                    </label>
                    ))}
                    <p className="text-xs text-gray-500 mt-1">※採点エンジンが内部で使用します</p>
                </div>
                </div>
            </>
            ) : (
            // 既存問題を指定
            <div className="space-y-3">
                <label className="block">
                <span className="font-semibold">既存問題</span>
                <select
                    className={input}
                    value={selectedQid ?? ''}
                    onChange={(e) => setSelectedQid(e.target.value ? Number(e.target.value) : null)}
                >
                    <option value="">-- 選択してください --</option>
                    {allQuestions.map((q) => (
                    <option key={q.question_id} value={q.question_id}>
                        {q.title} {q.limited_question ? '(限定)' : ''}
                    </option>
                    ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">選択すると、その問題を限定イベントに紐づけます（限定化フラグもON）。</p>
                </label>
            </div>
            )}

            {/* 下：作成／リセット */}
            <div className="flex justify-start gap-3 pt-2">
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60 shadow">
                {saving ? '作成中…' : '作成'}
            </button>
            {mode === 'new' && (
                <button onClick={resetAll} className="px-4 py-2 rounded border shadow-sm" title="入力をすべてクリアします">
                リセット
                </button>
            )}
            <button onClick={() => nav(-1)} className="px-4 py-2 rounded border shadow-sm">
                戻る
            </button>
            </div>

            {msg && <p className="text-sm">{msg}</p>}
        </div>

        {/* 右：プレビュー */}
        <div className="space-y-6">
            <section>
            <h4 className="text-lg font-semibold">問題文</h4>
            {preview.question ? <Md text={preview.question} /> : <p className="text-gray-400">ここに問題文のプレビューが表示されます</p>}
            </section>

            <section>
            <h4 className="text-lg font-semibold">制約</h4>
            <div className="border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {preview.constraints ? <Md text={preview.constraints} /> : <span className="text-gray-400">（未入力）</span>}
            </div>
            </section>

            <section>
            <h4 className="text-lg font-semibold">入力</h4>
            {preview.input_desc ? <Md text={preview.input_desc} /> : <p className="text-gray-400">（入力の説明 未入力）</p>}
            <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {preview.input_format ? <Md text={preview.input_format} /> : <span className="text-gray-400">（入力の形式 未入力）</span>}
            </div>
            </section>

            <section>
            <h4 className="text-lg font-semibold">出力</h4>
            {preview.output_desc ? <Md text={preview.output_desc} /> : <p className="text-gray-400">（出力の説明 未入力）</p>}
            <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {preview.output_format ? <Md text={preview.output_format} /> : <span className="text-gray-400">（出力の形式 未入力）</span>}
            </div>
            </section>

            {preview.hint && (
            <section>
                <h4 className="text-lg font-semibold">ヒント</h4>
                <Md text={preview.hint} />
            </section>
            )}
        </div>
        </div>
    );
}