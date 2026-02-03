import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { getAuth } from 'firebase/auth';

/* ===== 表示 ===== */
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

/* ===== 権限なしモーダル ===== */
function NoPermissionModal({
    open,
    title,
    body,
    onBack,
    onGoList,
}: {
    open: boolean;
    title: string;
    body: string;
    onBack: () => void;
    onGoList: () => void;
}) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
        <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
        <div role="dialog" aria-modal="true" className="relative w-[min(92vw,520px)] rounded-2xl bg-white shadow-2xl border p-6">
            <h3 className="text-xl font-bold mb-2">{title}</h3>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{body}</p>
            <div className="mt-6 flex justify-end gap-3">
            <button onClick={onBack} className="px-4 py-2 rounded border shadow-sm">
                戻る
            </button>
            <button onClick={onGoList} className="px-4 py-2 rounded bg-blue-600 text-white shadow">
                問題一覧へ
            </button>
            </div>
        </div>
        </div>
    );
}

type Difficulty = 'やさしい' | 'ふつう' | 'むずかしい';
type Category = 'アルゴリズム' | '数学' | 'その他';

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

const empty: FormState = {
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

export default function QuestionEdit() {
    const { id } = useParams<{ id: string }>();
    const nav = useNavigate();

    const [form, setForm] = useState<FormState>(empty);
    const [loaded, setLoaded] = useState(false);
    const [errors, setErrors] = useState<{ title?: boolean; question?: boolean; ca1?: boolean }>({});
    const originalRef = useRef<FormState>(empty);

    type TAKey = 'question' | 'constraints' | 'input_format' | 'input_desc' | 'output_format' | 'output_desc' | 'hint';
    const [active, setActive] = useState<TAKey | null>(null);
    const taRef = useRef<HTMLTextAreaElement | null>(null);

    /* 権限なしモーダルの状態 */
    const [noPermModal, setNoPermModal] = useState({
        open: false,
        title: '編集権限がありません',
        body: 'この問題の編集は作成者のみが実行できます。\nログインアカウントをご確認ください。',
    });
    const goBack = () => nav(-1);
    const goList = () => nav('/questions');

    /* 読み込み(先に所有者チェック→OKなら本文取得) */
    useEffect(() => {
        (async () => {
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            const token = user ? await user.getIdToken() : null;

            // ① 所有者チェック
            const chk = await fetch(`/api/questions/${id}/owner-check`, {
            headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            });

            if (!chk.ok) {
            const msg =
                chk.status === 403
                ? 'この問題の編集権限がありません。'
                : chk.status === 404
                ? '指定された問題が見つかりません。'
                : '所有者チェックに失敗しました。';
            setNoPermModal({
                open: true,
                title: '編集権限がありません',
                body: msg + '\n問題一覧に戻るか、前の画面に戻ってください。',
            });
            setLoaded(true); // モーダルのみ表示
            return;
            }

            // ② 本文取得（所有者のみ）
            const res = await fetch(`/api/questions/${id}`);
            if (!res.ok) throw new Error(await res.text());
            const q = await res.json();
            const next: FormState = {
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
            public_flag: (q.public_flag ?? 0) ? 1 : 0,
            };
            setForm(next);
            originalRef.current = next; // リセット用
            setLoaded(true);
        } catch (e: any) {
            setNoPermModal({
            open: true,
            title: '読み込みに失敗しました',
            body: `問題の取得時にエラーが発生しました。\n${e?.message ?? e}\n問題一覧に戻るか、前の画面に戻ってください。`,
            });
            setLoaded(true);
        }
        })();
    }, [id, nav]);

    const bind = (key: keyof FormState, req?: boolean) => ({
        value: form[key] as any,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const v = e.target.value;
        setForm((prev) => ({ ...prev, [key]: v }));
        if (req) {
            setErrors((prev) => ({
            ...prev,
            title: key === 'title' ? !v.trim() : prev.title,
            question: key === 'question' ? !v.trim() : prev.question,
            ca1: key === 'correct_answer1' ? !v.trim() : prev.ca1,
            }));
        }
        },
    });

    /* プレビュー手動 */
    const [preview, setPreview] = useState({
        question: '',
        constraints: '',
        input_format: '',
        input_desc: '',
        output_format: '',
        output_desc: '',
        hint: '',
    });
    const updatePreview = () =>
        setPreview({
        question: form.question,
        constraints: form.constraints,
        input_format: form.input_format,
        input_desc: form.input_desc,
        output_format: form.output_format,
        output_desc: form.output_desc,
        hint: form.hint,
        });

    /* キーパッド挿入 */
    const insertSmart = (snippet: string, wrap?: WrapSpec) => {
        if (!active || !taRef.current) return;
        const el = taRef.current;
        const s = el.selectionStart ?? 0;
        const e = el.selectionEnd ?? 0;
        const before = (form as any)[active].slice(0, s);
        const after = (form as any)[active].slice(e);
        const sel = (form as any)[active].slice(s, e);
        let ins = snippet;
        if (wrap) {
        const base = sel || 'X';
        ins = wrap.kind === 'sub' ? `$${base}_{${wrap.value}}$ ` : `$${base}^{${wrap.value}}$ `;
        }
        const next = before + ins + after;
        const pos = before.length + ins.length;
        setForm((prev) => ({ ...prev, [active]: next }));
        requestAnimationFrame(() => {
        if (taRef.current) {
            taRef.current.focus({ preventScroll: true } as any);
            try {
            taRef.current.setSelectionRange(pos, pos);
            } catch {}
        }
        });
    };

    /* 更新送信（認証トークン付与） */
    const [saving, setSaving] = useState(false);
    const update = async () => {
        if (noPermModal.open) return; // 権限なし時は何もしない
        const err = {
        title: !form.title.trim(),
        question: !form.question.trim(),
        ca1: !form.correct_answer1.trim(),
        };
        setErrors(err);
        if (err.title || err.question || err.ca1) {
        alert('必須：タイトル／問題文／correct_answer1');
        return;
        }
        setSaving(true);
        try {
        const auth = getAuth();
        const user = auth.currentUser;
        const token = user ? await user.getIdToken() : null;

        const res = await fetch(`/api/questions/${id}`, {
            method: 'PATCH',
            headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(form),
        });
        if (!res.ok) throw new Error(await res.text());
        alert('更新しました');
        } catch (e: any) {
        alert(`更新エラー: ${e.message ?? e}`);
        } finally {
        setSaving(false);
        }
    };

    const resetLocal = () => setForm(originalRef.current);

    if (!loaded) return <div className="p-4">Loading...</div>;

    return (
        <>
        {/* 非所有者はモーダルのみ表示（フォームは出さない） */}
        {!noPermModal.open && (
            <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ヘッダー */}
            <div className="flex items-center justify-between lg:col-span-1">
                <h2 className="text-2xl font-bold">問題編集 (ID: {id})</h2>
                <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-600">公開設定</span>
                <div className="inline-flex rounded-full border overflow-hidden">
                    <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, public_flag: 1 }))}
                    className={
                        'px-4 py-1.5 text-sm font-semibold ' +
                        (form.public_flag === 1 ? 'bg-blue-600 text-white' : 'bg-white text-gray-700')
                    }
                    >
                    公開
                    </button>
                    <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, public_flag: 0 }))}
                    className={
                        'px-4 py-1.5 text-sm font-semibold ' +
                        (form.public_flag === 0 ? 'bg-blue-600 text-white' : 'bg-white text-gray-700')
                    }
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

            {/* 左フォーム */}
            <div className="space-y-4">
                <label className="block">
                <span className="font-semibold">
                    タイトル<span className="text-red-600"> *</span>
                </span>
                <input
                    className={`mt-1 w-full border rounded p-2 ${errors.title ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="例) A - Sum of Pairs"
                    {...bind('title', true)}
                />
                </label>

                <div className="grid grid-cols-2 gap-3">
                <label className="block">
                    <span className="font-semibold">カテゴリ</span>
                    <select className="mt-1 w-full border rounded p-2" {...bind('category')}>
                    <option value="アルゴリズム">アルゴリズム</option>
                    <option value="数学">数学</option>
                    <option value="その他">その他</option>
                    </select>
                </label>

                <label className="block">
                    <span className="font-semibold">難易度</span>
                    <select className="mt-1 w-full border rounded p-2" {...bind('difficulty')}>
                    <option value="やさしい">やさしい</option>
                    <option value="ふつう">ふつう</option>
                    <option value="むずかしい">むずかしい</option>
                    </select>
                </label>
                </div>

                <FloatingMathKeypad insert={insertSmart} />

                {(
                [
                    ['question', '問題文', true, 8, ''],
                    ['constraints', '制約', false, 5, ''],
                    ['input_format', '入力の形式', false, 4, ''],
                    ['input_desc', '入力の説明', false, 3, ''],
                    ['output_format', '出力の形式', false, 3, ''],
                    ['output_desc', '出力の説明', false, 3, ''],
                    ['hint', 'ヒント', false, 3, ''],
                ] as [TAKey, string, boolean, number, string][]
                ).map(([k, label, req, rows, ph]) => {
                const err = k === 'question' ? errors.question : false;
                return (
                    <label key={k} className="block">
                    <span className="font-semibold">
                        {label}
                        {req && <span className="text-red-600"> *</span>}
                    </span>
                    <textarea
                        className={`mt-1 w-full border rounded p-2 font-mono ${err ? 'border-red-500' : 'border-gray-300'}`}
                        rows={rows}
                        placeholder={ph}
                        value={(form as any)[k]}
                        onChange={(e) => setForm((prev) => ({ ...prev, [k]: e.target.value }))}
                        onFocus={(e) => {
                        setActive(k);
                        taRef.current = e.currentTarget;
                        }}
                    />
                    </label>
                );
                })}

                {/* サンプル・採点 */}
                <div className="grid grid-cols-2 gap-4">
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
                    ).map(({ key, label }) => (
                    <label key={key} className="block mb-2">
                        <span className="font-semibold">{label}</span>
                        <textarea className="mt-1 w-full border border-gray-300 rounded p-2 font-mono" rows={3} {...bind(key)} />
                    </label>
                    ))}
                </div>

                <div>
                    <h4 className="font-semibold mb-1">採点用テスト</h4>
                    {(
                    [
                        ['correct_input1', '入力値1', false],
                        ['correct_answer1', '解答値1', true],
                        ['correct_input2', '入力値2', false],
                        ['correct_answer2', '解答値2', false],
                        ['correct_input3', '入力値3', false],
                        ['correct_answer3', '解答値3', false],
                        ['correct_input4', '入力値4', false],
                        ['correct_answer4', '解答値4', false],
                        ['correct_input5', '入力値5', false],
                        ['correct_answer5', '解答値5', false],
                    ] as const
                    ).map(([key, label, req]) => (
                    <label key={key} className="block mb-2">
                        <span className="font-semibold">
                        {label}
                        {req && <span className="text-red-600"> *</span>}
                        </span>
                        <textarea
                        className={`mt-1 w-full border rounded p-2 font-mono ${
                            key === 'correct_answer1' && errors.ca1 ? 'border-red-500' : 'border-gray-300'
                        }`}
                        rows={3}
                        {...bind(key as any, req)}
                        />
                    </label>
                    ))}
                </div>
                </div>

                <div className="flex justify-start gap-3 pt-2">
                <button
                    onClick={update}
                    disabled={saving}
                    className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60 shadow"
                >
                    {saving ? '更新中...' : '更新する'}
                </button>
                <button onClick={resetLocal} className="px-4 py-2 rounded border shadow-sm">
                    リセット
                </button>
                <button onClick={() => nav(-1)} className="px-4 py-2 rounded border shadow-sm">
                    戻る
                </button>
                </div>
            </div>

            {/* 右プレビュー */}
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

            <FloatingMathKeypad insert={insertSmart} />
            </div>
        )}

        {/* 権限なしモーダル */}
        <NoPermissionModal open={noPermModal.open} title={noPermModal.title} body={noPermModal.body} onBack={goBack} onGoList={goList} />
        </>
    );
}