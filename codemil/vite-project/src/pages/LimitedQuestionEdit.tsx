import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

type ApiProfile = { authority: string };
type Difficulty = 'やさしい' | 'ふつう' | 'むずかしい';
type Category = 'アルゴリズム' | '数学' | 'その他';

const Md = ({ text }: { text: string }) => (
    <div className="prose max-w-none">
        <ReactMarkdown remarkPlugins={[remarkMath, remarkBreaks]} rehypePlugins={[rehypeKatex]}>
        {text}
        </ReactMarkdown>
    </div>
);

/* ===== キーパッド ===== */
type WrapSpec = { kind: 'sub' | 'sup'; value: string };
function FloatingMathKeypad({ insert }: { insert: (s: string, w?: WrapSpec) => void }) {
    const btn = 'px-2 py-1 border rounded text-sm bg-white shadow';
    const m = (s: string) => `$${s}$ `;
    const [open, setOpen] = useState(true);
    const items = [
        { label: 'X²', click: () => insert('', { kind: 'sup', value: '2' }) },
        { label: 'Xᵏ', click: () => insert('', { kind: 'sup', value: 'k' }) },
        { label: 'X₁', click: () => insert('', { kind: 'sub', value: '1' }) },
        { label: 'Xₙ', click: () => insert('', { kind: 'sub', value: 'n' }) },
        { label: 'Xᵢ', click: () => insert('', { kind: 'sub', value: 'i' }) },
        { label: '≦', click: () => insert('≦') },
        { label: '≠', click: () => insert('≠') },
        { label: '≒', click: () => insert('≒') },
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
                <button key={i} className={btn} onMouseDown={(e) => e.preventDefault()} onClick={it.click}>
                {it.label}
                </button>
            ))}
            </div>
        )}
        </div>
    );
}

type QuestionForm = {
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

const emptyQ: QuestionForm = {
    title: '',
    category: 'その他',
    difficulty: 'ふつう',
    question: '',
    constraints: '',
    input_format: '',
    input_desc: '',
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

export default function LimitedQuestionEdit() {
    const { id } = useParams<{ id: string }>(); // limited_question_id
    const nav = useNavigate();

    // Auth & profile
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<ApiProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const auth = getAuth();
        return onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (u) {
            u.getIdToken().then(async (token) => {
            try {
                const res = await fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } });
                if (res.ok) setProfile(await res.json());
            } finally {
                setLoading(false);
            }
            });
        } else {
            setLoading(false);
        }
        });
    }, []);

    // limited + question
    const [limitedTitle, setLimitedTitle] = useState('');
    const [eventStartLocal, setEventStartLocal] = useState('');
    const [eventEndLocal, setEventEndLocal] = useState('');
    const [questionId, setQuestionId] = useState<number | null>(null);
    const [qForm, setQForm] = useState<QuestionForm>(emptyQ);

    // UI
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState('');
    const [errs, setErrs] = useState<{ title?: boolean; question?: boolean; ca1?: boolean }>({});

    // 公開フラグ（トグル表示用）
    const [publicFlag, setPublicFlag] = useState<boolean>(false);

    // キーパッド用
    type TAKey =
        | 'question'
        | 'constraints'
        | 'input_format'
        | 'input_desc'
        | 'output_format'
        | 'output_desc'
        | 'hint';
    const [active, setActive] = useState<TAKey | null>(null);
    const taRef = useRef<HTMLTextAreaElement | null>(null);

    // util
    const toIsoOrNull = (local: string): string | null => {
        if (!local || !local.trim()) return null;
        const d = new Date(local);
        if (isNaN(+d)) return null;
        return d.toISOString();
    };
    function toLocal(iso: string): string {
        const d = new Date(iso);
        if (isNaN(+d)) return '';
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    const clean = (v?: string) => (v && v.trim() !== '' ? v : null);

    // 読み込み
    const loadAll = useCallback(async () => {
        setMsg('');
        try {
        if (!user) {
            setMsg('ログインが必要です');
            return;
        }
        const token = await user.getIdToken();

        // 限定イベント
        const resL = await fetch(`/api/limited-questions/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!resL.ok) throw new Error(`限定情報の取得に失敗: ${resL.status} ${await resL.text().catch(() => '')}`);
        const l = await resL.json();

        const qid = Number(l?.question_id);
        setLimitedTitle(String(l?.title ?? ''));
        setEventStartLocal(l?.event_start_at ? toLocal(l.event_start_at) : '');
        setEventEndLocal(l?.event_end_at ? toLocal(l.event_end_at) : '');
        setQuestionId(Number.isFinite(qid) ? qid : null);

        if (typeof l?.public_flag !== 'undefined') {
            setPublicFlag(!!l.public_flag);
        }

        // 紐づく通常問題
        if (qid) {
            const resQ = await fetch(`/api/questions/${qid}`, {
            headers: { Authorization: `Bearer ${token}` },
            });
            if (!resQ.ok) throw new Error(`問題データの取得に失敗: ${resQ.status} ${await resQ.text().catch(() => '')}`);
            const q = await resQ.json();

            const next: QuestionForm = {
            title: q.title ?? '',
            category: q.category ?? 'その他',
            difficulty: q.difficulty ?? 'ふつう',
            question: q.question ?? '',
            constraints: q.constraints ?? '',
            input_format: q.input_format ?? '',
            input_desc: q.input_desc ?? '',
            output_format: q.output_format ?? '',
            output_desc: q.output_desc ?? '',
            hint: q.hint ?? '',
            sample_input1: q.sample_input1 ?? '',
            sample_answer1: q.sample_answer1 ?? '',
            sample_input2: q.sample_input2 ?? '',
            sample_answer2: q.sample_answer2 ?? '',
            sample_input3: q.sample_input3 ?? '',
            sample_answer3: q.sample_answer3 ?? '',
            correct_input1: q.correct_input1 ?? '',
            correct_answer1: q.correct_answer1 ?? '',
            correct_input2: q.correct_input2 ?? '',
            correct_answer2: q.correct_answer2 ?? '',
            correct_input3: q.correct_input3 ?? '',
            correct_answer3: q.correct_answer3 ?? '',
            correct_input4: q.correct_input4 ?? '',
            correct_answer4: q.correct_answer4 ?? '',
            correct_input5: q.correct_input5 ?? '',
            correct_answer5: q.correct_answer5 ?? '',
            public_flag: q.public_flag ?? 0,
            };
            setQForm(next);

            // 取得した question の public_flag 同期
            if (typeof q?.public_flag !== 'undefined') {
            setPublicFlag(!!q.public_flag);
            }
        }
        } catch (e: any) {
        setMsg(`❌ 読み込みエラー: ${e?.message ?? e}`);
        }
    }, [id, user]);

    useEffect(() => {
        void loadAll();
    }, [loadAll]);

    // 保存
    const handleSave = async () => {
        setMsg('');
        const e = {
        title: !qForm.title.trim(),
        question: !qForm.question.trim(),
        ca1: !qForm.correct_answer1.trim(),
        };
        setErrs(e);
        if (e.title || e.question || e.ca1) {
        setMsg('必須：タイトル／問題文／correct_answer1');
        return;
        }
        if (!user) {
        setMsg('ログインが必要です');
        return;
        }
        if (!questionId) {
        setMsg('question_id を取得できませんでした');
        return;
        }

        setSaving(true);
        try {
        const token = await user.getIdToken();

        // 問題の更新（public_flag 反映）
        const payloadQ = {
            title: qForm.title,
            category: qForm.category,
            difficulty: qForm.difficulty,
            question: qForm.question,
            constraints: clean(qForm.constraints),
            input_format: clean(qForm.input_format),
            input_desc: clean(qForm.input_desc),
            output_format: clean(qForm.output_format),
            output_desc: clean(qForm.output_desc),
            hint: clean(qForm.hint),
            sample_input1: clean(qForm.sample_input1),
            sample_answer1: clean(qForm.sample_answer1),
            sample_input2: clean(qForm.sample_input2),
            sample_answer2: clean(qForm.sample_answer2),
            sample_input3: clean(qForm.sample_input3),
            sample_answer3: clean(qForm.sample_answer3),
            correct_input1: clean(qForm.correct_input1),
            correct_answer1: qForm.correct_answer1,
            correct_input2: clean(qForm.correct_input2),
            correct_answer2: clean(qForm.correct_answer2),
            correct_input3: clean(qForm.correct_input3),
            correct_answer3: clean(qForm.correct_answer3),
            correct_input4: clean(qForm.correct_input4),
            correct_answer4: clean(qForm.correct_answer4),
            correct_input5: clean(qForm.correct_input5),
            correct_answer5: clean(qForm.correct_answer5),
            limited_question: 1 as const,
            public_flag: publicFlag ? 1 : 0,
        };
        const resQ = await fetch(`/api/questions/${questionId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payloadQ),
        });
        if (!resQ.ok) throw new Error(`問題更新に失敗: ${await resQ.text()}`);

        // 限定情報の更新
        const payloadL: Record<string, any> = { title: limitedTitle.trim() };
        if (eventStartLocal !== '') payloadL.event_start_at = toIsoOrNull(eventStartLocal);
        if (eventEndLocal !== '') payloadL.event_end_at = toIsoOrNull(eventEndLocal);

        const resL = await fetch(`/api/limited-questions/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payloadL),
        });
        if (!resL.ok) throw new Error(`限定情報の更新に失敗: ${await resL.text()}`);

        setMsg('✅ 更新しました');
        } catch (err: any) {
        setMsg(`❌ ${err.message ?? err}`);
        } finally {
        setSaving(false);
        }
    };

    // --- 権限チェック ---
    if (loading) return <p className="p-6">読み込み中…</p>;
    if (profile && profile.authority !== 'admin') {
        nav('/');
        return null;
    }

    // 表示
    const label = 'block text-sm font-semibold';
    const input = 'mt-1 w-full border rounded p-2';
    const group = 'grid sm:grid-cols-2 gap-4';

    return (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ヘッダー（公開タブ付き） */}
        <div className="flex items-center justify-between lg:col-span-1">
            <h2 className="text-2xl font-bold">期間限定問題の編集 (limited_id: {id})</h2>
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
        </div>

        {/* 左：フォーム */}
        <div className="space-y-4">
            {/* 限定情報 */}
            <div className="rounded-xl border bg-white p-4 space-y-4">
            <h3 className="text-lg font-bold">限定イベント情報</h3>
            <div className={group}>
                <label className={label}>
                限定タイトル
                <input className={input} value={limitedTitle} onChange={(e) => setLimitedTitle(e.target.value)} />
                </label>
                <div />
                <label className={label}>
                開始日時
                <input type="datetime-local" className={input} value={eventStartLocal} onChange={(e) => setEventStartLocal(e.target.value)} />
                </label>
                <label className={label}>
                終了日時
                <input type="datetime-local" className={input} value={eventEndLocal} onChange={(e) => setEventEndLocal(e.target.value)} />
                </label>
            </div>
            </div>

            {/* キーパッド */}
            <FloatingMathKeypad
            insert={(snippet, wrap) => {
                if (!taRef.current || !active) return;
                const el = taRef.current;
                const s = el.selectionStart ?? 0;
                const e = el.selectionEnd ?? 0;
                const before = (qForm as any)[active].slice(0, s);
                const after = (qForm as any)[active].slice(e);
                const sel = (qForm as any)[active].slice(s, e);
                let ins = snippet;
                if (wrap) {
                const base = sel || 'X';
                ins = wrap.kind === 'sub' ? `$${base}_{${wrap.value}}$ ` : `$${base}^{${wrap.value}}$ `;
                }
                const next = before + ins + after;
                const pos = before.length + ins.length;
                setQForm((prev) => ({ ...prev, [active]: next }));
                requestAnimationFrame(() => {
                if (taRef.current) {
                    taRef.current.focus({ preventScroll: true } as any);
                    try {
                    taRef.current.setSelectionRange(pos, pos);
                    } catch {}
                }
                });
            }}
            />

            {/* 問題本体 */}
            <div className="rounded-xl border bg-white p-4 space-y-4">
            <h3 className="text-lg font-bold">問題の内容（question_id: {questionId ?? '—'}）</h3>

            <div className={group}>
                <label className={label}>
                タイトル <span className="text-red-600">*</span>
                <input
                    className={`${input} ${errs.title ? 'border-red-500' : ''}`}
                    value={qForm.title}
                    onChange={(e) => setQForm((p) => ({ ...p, title: e.target.value }))}
                />
                </label>
                <div />
                <label className={label}>
                カテゴリ
                <select className={input} value={qForm.category} onChange={(e) => setQForm((p) => ({ ...p, category: e.target.value as Category }))}>
                    <option value="アルゴリズム">アルゴリズム</option>
                    <option value="数学">数学</option>
                    <option value="その他">その他</option>
                </select>
                </label>
                <label className={label}>
                難易度
                <select className={input} value={qForm.difficulty} onChange={(e) => setQForm((p) => ({ ...p, difficulty: e.target.value as Difficulty }))}>
                    <option value="やさしい">やさしい</option>
                    <option value="ふつう">ふつう</option>
                    <option value="むずかしい">むずかしい</option>
                </select>
                </label>
            </div>

            {(
                [
                ['question', '問題文', true, 8],
                ['constraints', '制約', false, 4],
                ['input_format', '入力の形式', false, 3],
                ['input_desc', '入力の説明', false, 3],
                ['output_format', '出力の形式', false, 3],
                ['output_desc', '出力の説明', false, 3],
                ['hint', 'ヒント', false, 3],
                ] as [TAKey, string, boolean, number][]
            ).map(([k, lbl, req, rows]) => {
                const err = k === 'question' ? errs.question : false;
                return (
                <label key={k} className={label}>
                    {lbl}
                    {req && <span className="text-red-600"> *</span>}
                    <textarea
                    className={`${input} font-mono ${err ? 'border-red-500' : 'border-gray-300'}`}
                    rows={rows}
                    value={(qForm as any)[k]}
                    onChange={(e) => setQForm((prev) => ({ ...prev, [k]: e.target.value }))}
                    onFocus={(e) => {
                        setActive(k);
                        taRef.current = e.currentTarget;
                    }}
                    />
                </label>
                );
            })}

            {/* サンプル・採点 */}
            <div className="grid sm:grid-cols-2 gap-4">
                <div>
                <h4 className="font-semibold mb-1">サンプルケース</h4>
                {(
                    [
                    { key: 'sample_input1', label: 'サンプル入力1' },
                    { key: 'sample_answer1', label: 'サンプル解答1' },
                    { key: 'sample_input2', label: 'サンプル入力2' },
                    { key: 'sample_answer2', label: 'サンプル解答2' },
                    { key: 'sample_input3', label: 'サンプル入力3' },
                    { key: 'sample_answer3', label: 'サンプル解答3' },
                    ] as const
                ).map(({ key, label: lbl }) => (
                    <label key={key} className="block">
                    <span className="font-semibold">{lbl}</span>
                    <textarea
                        className={`${input} font-mono`}
                        rows={3}
                        value={(qForm as any)[key]}
                        onChange={(e) => setQForm((prev) => ({ ...prev, [key]: e.target.value }))}
                    />
                    </label>
                ))}
                </div>

                <div>
                <h4 className="font-semibold mb-1">採点用テスト</h4>
                {(
                    [
                    { key: 'correct_input1', label: '入力値1', required: false },
                    { key: 'correct_answer1', label: '解答値1', required: true },
                    { key: 'correct_input2', label: '入力値2', required: false },
                    { key: 'correct_answer2', label: '解答値2', required: false },
                    { key: 'correct_input3', label: '入力値3', required: false },
                    { key: 'correct_answer3', label: '解答値3', required: false },
                    { key: 'correct_input4', label: '入力値4', required: false },
                    { key: 'correct_answer4', label: '解答値4', required: false },
                    { key: 'correct_input5', label: '入力値5', required: false },
                    { key: 'correct_answer5', label: '解答値5', required: false },
                    ] as const
                ).map(({ key, label: lbl, required }) => (
                    <label key={key} className="block">
                    <span className="font-semibold">
                        {lbl}
                        {required && <span className="text-red-600"> *</span>}
                    </span>
                    <textarea
                        className={`${input} font-mono ${required && errs.ca1 ? 'border-red-500' : 'border-gray-300'}`}
                        rows={3}
                        value={(qForm as any)[key]}
                        onChange={(e) => {
                        const v = e.target.value;
                        setQForm((prev) => ({ ...prev, [key]: v }));
                        if (key === 'correct_answer1') {
                            setErrs((p) => ({ ...p, ca1: !v.trim() }));
                        }
                        }}
                    />
                    </label>
                ))}
                </div>
            </div>
            </div>

            {/* 操作 */}
            <div className="flex gap-3">
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 rounded bg-purple-600 text-white disabled:opacity-60 shadow">
                {saving ? '保存中…' : '保存する'}
            </button>
            <button onClick={() => nav(-1)} className="px-4 py-2 rounded border shadow-sm">
                戻る
            </button>
            </div>
            {msg && <p className="text-sm mt-2">{msg}</p>}
        </div>

        {/* 右プレビュー */}
        <div className="space-y-6">
            <section>
            <h4 className="text-lg font-semibold">問題文</h4>
            {qForm.question ? <Md text={qForm.question} /> : <p className="text-gray-400">ここに問題文のプレビューが表示されます</p>}
            </section>
            <section>
            <h4 className="text-lg font-semibold">制約</h4>
            <div className="border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {qForm.constraints ? <Md text={qForm.constraints} /> : <span className="text-gray-400">（未入力）</span>}
            </div>
            </section>
            <section>
            <h4 className="text-lg font-semibold">入力</h4>
            {qForm.input_desc ? <Md text={qForm.input_desc} /> : <p className="text-gray-400">（入力の説明 未入力）</p>}
            <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {qForm.input_format ? <Md text={qForm.input_format} /> : <span className="text-gray-400">（入力の形式 未入力）</span>}
            </div>
            </section>
            <section>
            <h4 className="text-lg font-semibold">出力</h4>
            {qForm.output_desc ? <Md text={qForm.output_desc} /> : <p className="text-gray-400">（出力の説明 未入力）</p>}
            <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {qForm.output_format ? <Md text={qForm.output_format} /> : <span className="text-gray-400">（出力の形式 未入力）</span>}
            </div>
            </section>
            {qForm.hint && (
            <section>
                <h4 className="text-lg font-semibold">ヒント</h4>
                <Md text={qForm.hint} />
            </section>
            )}
        </div>
        </div>
    );
}