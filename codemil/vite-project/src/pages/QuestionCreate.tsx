import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import remarkBreaks from 'remark-breaks'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth'

type Difficulty = 'やさしい' | 'ふつう' | 'むずかしい'
type Category   = 'アルゴリズム' | '数学' | 'その他'

function Md({ text }: { text: string }) {
    return (
        <div className="prose max-w-none">
        <ReactMarkdown remarkPlugins={[remarkMath, remarkBreaks]} rehypePlugins={[rehypeKatex]}>
            {text}
        </ReactMarkdown>
        </div>
    )
}

/* ============ 右下：数式キーパッド ============ */
type WrapSpec = { kind: 'sub' | 'sup'; value: string }
function FloatingMathKeypad({
    insert,
}: {
    insert: (snippet: string, wrap?: WrapSpec) => void
}) {
    const btn = 'px-2 py-1 border rounded text-sm bg-white shadow'
    const m   = (s: string) => `$${s}$ `
    const [open, setOpen] = useState(true)

    const items: Array<{ label: string; click: () => void; title?: string }> = [
        // —— X の段階累乗（先頭）——
        { label: 'X²', title: '選択→^{2}', click: () => insert('', { kind: 'sup', value: '2' }) },
        { label: 'Xᵏ', title: '選択→^{k}', click: () => insert('', { kind: 'sup', value: 'k' }) },
        { label: 'X₁', title: '選択→_{1}', click: () => insert('', { kind: 'sub', value: '1' }) },
        { label: 'Xₙ', title: '選択→_{n}', click: () => insert('', { kind: 'sub', value: 'n' }) },
        { label: 'Xᵢ', title: '選択→_{i}', click: () => insert('', { kind: 'sub', value: 'i' }) },

        // —— 記号類 ——
        { label: '≦', title: '≦', click: () => insert('≦') },
        { label: '≠', title: '≠', click: () => insert('≠') },
        { label: '≒', title: '≒', click: () => insert('≒') },

        // —— 便利スニペット ——
        { label: '…',   click: () => insert(m('\\dots ')) },
        { label: 'N M', click: () => insert('N M ') },
    ]

    return (
        <div className="fixed right-4 bottom-4 z-50">
        <button
            onClick={() => setOpen(o => !o)}
            className="px-3 py-2 rounded-full bg-amber-500 text-white shadow"
        >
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
                onMouseDown={e => e.preventDefault()}
                onClick={it.click}
                >
                {it.label}
                </button>
            ))}
            </div>
        )}
        </div>
    )
}

/* ============ 画面本体 ============ */
type FormState = {
    title: string
    category: Category
    difficulty: Difficulty

    question: string
    constraints: string
    input_format: string
    input_desc: string
    output_format: string
    output_desc: string
    hint: string

    sample_input1: string
    sample_answer1: string
    sample_input2: string
    sample_answer2: string
    sample_input3: string
    sample_answer3: string

    correct_input1: string
    correct_answer1: string
    correct_input2: string
    correct_answer2: string
    correct_input3: string
    correct_answer3: string
    correct_input4: string
    correct_answer4: string
    correct_input5: string
    correct_answer5: string
}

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
}

export default function QuestionCreate() {
    const nav = useNavigate()
    // 完全制御
    const [form, setForm] = useState<FormState>(initialForm)
    // ログインユーザー（POSTのトークン用）
    const [user, setUser] = useState<User | null>(null)

    // 必須項目のエラーフラグ
    const [errors, setErrors] = useState<{ title?: boolean; question?: boolean; ca1?: boolean }>({})

    // 公開フラグ
    const [publicFlag, setPublicFlag] = useState<boolean>(true);

    // アクティブなテキストエリア（キーパッドの挿入先）
    type TAKey =
        | 'question' | 'constraints' | 'input_format' | 'input_desc'
        | 'output_format' | 'output_desc' | 'hint'
    const [activeField, setActiveField] = useState<TAKey | null>(null)
    const activeElRef = useRef<HTMLTextAreaElement | null>(null)

    const bind = (key: keyof FormState, opts?: { required?: boolean }) => ({
        value: form[key] as any,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setForm(prev => ({ ...prev, [key]: e.target.value }))
        if (opts?.required) {
            setErrors(prev => ({
            ...prev,
            title:   key === 'title'            ? !e.target.value.trim() : prev.title,
            question:key === 'question'         ? !e.target.value.trim() : prev.question,
            ca1:     key === 'correct_answer1'  ? !e.target.value.trim() : prev.ca1,
            }))
        }
        },
    })

    // 手動プレビュー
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
    })
    const updatePreview = () => {
        setPreview({
        question: form.question,
        constraints: form.constraints,
        input_format: form.input_format,
        input_desc: form.input_desc,
        output_format: form.output_format,
        output_desc: form.output_desc,
        hint: form.hint,
        })
    }

    // キーパッド：選択を包む or 追記
    const insertSmart = (snippet: string, wrap?: WrapSpec) => {
        if (!activeField || !activeElRef.current) return
        const el     = activeElRef.current
        const start  = el.selectionStart ?? 0
        const end    = el.selectionEnd ?? 0
        const before = form[activeField].slice(0, start)
        const after  = form[activeField].slice(end)
        const sel    = form[activeField].slice(start, end)

        let toInsert = snippet
        if (wrap) {
        const base = sel || 'X'
        toInsert = wrap.kind === 'sub'
            ? `$${base}_{${wrap.value}}$ `
            : `$${base}^{${wrap.value}}$ `
        }

        const next = before + toInsert + after
        const pos  = before.length + toInsert.length

        setForm(prev => ({ ...prev, [activeField]: next }))
        requestAnimationFrame(() => {
        if (activeElRef.current) {
            activeElRef.current.focus({ preventScroll: true } as any)
            try { activeElRef.current.setSelectionRange(pos, pos) } catch {}
        }
        })
    }

    // Auth 監視（POST時にトークン付けるだけ。作成者入力は廃止）
    useEffect(() => {
        const auth = getAuth()
        return onAuthStateChanged(auth, setUser)
    }, [])

    // 送信（必須チェック） — creator_id はサーバが uid→user_id で自動付与
    const [saving, setSaving] = useState(false)
    const createQuestion = async () => {
        const nextErr = {
        title:    !form.title.trim(),
        question: !form.question.trim(),
        ca1:      !form.correct_answer1.trim(),
        }
        setErrors(nextErr)
        if (nextErr.title || nextErr.question || nextErr.ca1) {
        alert('必須項目を入力してください：タイトル／問題文／correct_answer1')
        return
        }
        if (!user) {
        alert('ログインが必要です')
        return
        }

        // 空文字は null に揃える（DBを綺麗に）
        const clean = (v: string) => (v.trim() === '' ? null : v)
        const payload = {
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

        // correct_input1 は任意運用
        correct_input1: clean(form.correct_input1),
        correct_input2: clean(form.correct_input2),
        correct_input3: clean(form.correct_input3),
        correct_input4: clean(form.correct_input4),
        correct_input5: clean(form.correct_input5),
        correct_answer1: form.correct_answer1, // 必須
        correct_answer2: clean(form.correct_answer2),
        correct_answer3: clean(form.correct_answer3),
        correct_answer4: clean(form.correct_answer4),
        correct_answer5: clean(form.correct_answer5),

        // 公開フラグ
        public_flag: publicFlag ? 1 : 0,
        }

        setSaving(true)
        try {
        const token = await user.getIdToken()
        const res = await fetch('/api/questions', {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error(await res.text())
            const data = await res.json()
            const newId = Number(data?.question_id ?? data?.id)
            if (Number.isFinite(newId)) {
            window.location.assign(`/question/mine`)
            } else {
            alert('作成しました（ID取得不可）')
            }
        } catch (e: any) {
        alert(`作成エラー: ${e.message ?? e}`)
        } finally {
        setSaving(false)
        }
    }

    const resetAll = () => {
        setForm(initialForm)
        setErrors({})
    }

    // ラベル（必須マーク）
    const Label = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
        <span className="font-semibold">
        {children}{required && <span className="text-red-600"> *</span>}
        </span>
    )

    return (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex items-center justify-between lg:col-span-1">
                <h2 className="text-2xl font-bold">問題作成</h2>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-600">公開設定</span>
                    <div className="inline-flex rounded-full border overflow-hidden">
                        <button
                            type="button"
                            onClick={() => setPublicFlag(true)}
                            className={
                            "px-4 py-1.5 text-sm font-semibold " +
                            (publicFlag ? "bg-blue-600 text-white" : "bg-white text-gray-700")
                            }
                        >
                            公開
                        </button>
                        <button
                            type="button"
                            onClick={() => setPublicFlag(false)}
                            className={
                            "px-4 py-1.5 text-sm font-semibold " +
                            (!publicFlag ? "bg-blue-600 text-white" : "bg-white text-gray-700")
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

        {/* 左：フォーム */}
        <div className="space-y-4">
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

            {/* キーパッド */}
            <FloatingMathKeypad insert={insertSmart} />

            {([
            ['question',      '問題文',                   true, 8, '長さ N の数列 A が与えられる… 等'],
            ['constraints',   '制約',                    false, 5, '1 ≦ N ≦ 100\n1 ≦ M ≦ 100\n入力は全て整数'],
            ['input_format',  '入力の形式',              false, 4, 'N\nM'],
            ['input_desc',    '入力の説明',              false, 3, '標準入力で与えられる'],
            ['output_format', '出力の形式',              false, 3, 'X'],
            ['output_desc',   '出力の説明',              false, 3, 'NとMを加算した合計を出力せよ。'],
            ['hint',          'ヒント',                  false, 3, '方針の導入、計算量の見積もりなど'],
            ] as [TAKey, string, boolean, number, string][]).map(([key, label, required, rows, ph]) => {
            const err = key === 'question' ? errors.question : false
            return (
                <label key={key} className="block">
                <Label required={required}>{label}</Label>
                <textarea
                    className={`mt-1 w-full border rounded p-2 font-mono ${err ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder={ph}
                    rows={rows}
                    value={form[key]}
                    onChange={(e) => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                    onFocus={(e) => { setActiveField(key); activeElRef.current = e.currentTarget }}
                />
                </label>
            )
            })}

            <div className="grid grid-cols-2 gap-4">
            <div>
                <h4 className="font-semibold mb-1">サンプルケース（公開）</h4>
                <label className="block"><Label>サンプル入力1</Label>
                <textarea
                    className="mt-1 w-full border rounded p-2 font-mono"
                    {...bind('sample_input1')}
                />
                </label>
                <label className="block"><Label>サンプル回答1</Label>
                <textarea
                    className="mt-1 w-full border rounded p-2 font-mono"
                    {...bind('sample_answer1')}
                />
                </label>
                <label className="block"><Label>サンプル入力2</Label>
                <textarea
                    className="mt-1 w-full border rounded p-2 font-mono"
                    {...bind('sample_input2')}
                />
                </label>
                <label className="block"><Label>サンプル回答2</Label>
                <textarea
                    className="mt-1 w-full border rounded p-2 font-mono"
                    {...bind('sample_answer2')}
                />
                </label>
                <label className="block"><Label>サンプル入力3</Label>
                <textarea
                    className="mt-1 w-full border rounded p-2 font-mono"
                    {...bind('sample_input3')}
                />
                </label>
                <label className="block"><Label>サンプル回答3</Label>
                <textarea
                    className="mt-1 w-full border rounded p-2 font-mono"
                    {...bind('sample_answer3')}
                />
                </label>
                <p className="text-xs text-gray-500 mt-1">※受験者に表示されます</p>
            </div>

            <div>
                <h4 className="font-semibold mb-1">採点用テスト（非公開）</h4>
                <label className="block"><Label>入力値1</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_input1')} />
                </label>
                <label className="block">
                <Label required>解答値1</Label>
                <textarea
                    className={`mt-1 w-full border rounded p-2 font-mono ${errors.ca1 ? 'border-red-500' : 'border-gray-300'}`}
                    {...bind('correct_answer1', { required: true })}
                />
                </label>
                <label className="block"><Label>入力値2</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_input2')} />
                </label>
                <label className="block"><Label>解答値2</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_answer2')} />
                </label>
                <label className="block"><Label>入力値3</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_input3')} />
                </label>
                <label className="block"><Label>解答値3</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_answer3')} />
                </label>
                <label className="block"><Label>入力値4</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_input4')} />
                </label>
                <label className="block"><Label>解答値4</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_answer4')} />
                </label>
                <label className="block"><Label>入力値5</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_input5')} />
                </label>
                <label className="block"><Label>解答値5</Label>
                <textarea className="mt-1 w-full border rounded p-2 font-mono" {...bind('correct_answer5')} />
                </label>
                <p className="text-xs text-gray-500 mt-1">※採点エンジンが内部で使用します</p>
            </div>
            </div>

            {/* 下：作成／リセット（左寄せ） */}
            <div className="flex justify-start gap-3 pt-2">
            <button
                onClick={createQuestion}
                disabled={saving}
                className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60 shadow"
            >
                {saving ? '作成中...' : '作成'}
            </button>
            <button
                onClick={resetAll}
                className="px-4 py-2 rounded border shadow-sm"
                title="入力をすべてクリアします"
            >
                リセット
            </button>
            <button onClick={() => nav(-1)} className="px-4 py-2 rounded border shadow-sm">戻る</button>
            </div>
        </div>

        {/* 右：プレビュー（問題画面風） */}
        <div className="space-y-6">
            <section>
            <h4 className="text-lg font-semibold">問題文</h4>
            {preview.question ? <Md text={preview.question} /> : <p className="text-gray-400">ここに問題文のプレビューが表示されます</p>}
            </section>

            {/* 制約：枠で囲む */}
            <section>
            <h4 className="text-lg font-semibold">制約</h4>
            <div className="border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {preview.constraints ? <Md text={preview.constraints} /> : <span className="text-gray-400">（未入力）</span>}
            </div>
            </section>

            {/* 入力：説明→枠 */}
            <section>
            <h4 className="text-lg font-semibold">入力</h4>
            {preview.input_desc ? <Md text={preview.input_desc} /> : <p className="text-gray-400">（入力の説明 未入力）</p>}
            <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                {preview.input_format ? <Md text={preview.input_format} /> : <span className="text-gray-400">（入力の形式 未入力）</span>}
            </div>
            </section>

            {/* 出力：説明→枠 */}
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

        {/* 右下キーパッド */}
        <FloatingMathKeypad insert={insertSmart} />
        </div>
    )
}