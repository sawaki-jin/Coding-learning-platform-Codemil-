import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import BlocklyComponent, { BlocklyComponentHandle } from "@/components/BlocklyComponent";
import { getAuth } from "firebase/auth";

export type LessonSection = { h: string; body: React.ReactNode };
export type Lesson = {
  id: number;                // 0..15
  title: string;             // ページタイトル
  intro: React.ReactNode;    // 学習目標（このページで覚えること）
  sections: LessonSection[]; // 本文セクション
  note?: React.ReactNode;    // 補足（任意）
};

type NextMode = "next" | "list";

export default function TextbookLayout({
    lesson,
    showPrev,
    nextMode,
}: {
    lesson: Lesson;
    showPrev: boolean;       // 0以外はtrue
    nextMode: NextMode;      // "next" | "list"
}) {
    const nav = useNavigate();
    const chapterIndex = lesson.id; // 0..15
    const blocklyRef = useRef<BlocklyComponentHandle>(null);

    // 実行結果
    const [resultModal, setResultModal] = useState(false);
    const [resultMsg, setResultMsg] = useState("");

    // 進捗
    const [completed, setCompleted] = useState(false);
    const [saving, setSaving] = useState(false);

    // 進捗取得
    useEffect(() => {
        let alive = true;
        (async () => {
        try {
            const token = await getAuth().currentUser?.getIdToken();
            const res = await fetch(`/api/textbooks/${chapterIndex}/progress`, {
            headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            credentials: "include",
            });
            if (!alive) return;
            if (res.ok) {
            const data = await res.json();
            setCompleted(!!data?.completed);
            } else setCompleted(false);
        } catch { setCompleted(false); }
        })();
        return () => { alive = false; };
    }, [chapterIndex]);

    const handleReset = () => {
        blocklyRef.current?.reset();
    };

    // 実行（console.logをキャプチャ）
    const runCode = () => {
    const code = blocklyRef.current?.getCode("javascript") ?? "";
    if (!code.trim()) {
        window.alert("⚠️ まず右のビジュアルエディタでブロックを組み立ててください");
        return;
    }
    let printed = "";
    const origLog = console.log;
    const origAlert = window.alert;
    console.log = (...a) => { printed += a.join(" ") + "\n"; };
    window.alert = () => {};
    try {
        // eslint-disable-next-line no-eval
        eval(code);
        const out = (printed || "").trim() || "(出力なし)";
        setResultMsg(out);
        setResultModal(true);
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setResultMsg(`❌ 実行エラー\n\n${msg}`);
        setResultModal(true);
    } finally {
        console.log = origLog;
        (window.alert as any) = origAlert;
        // ← ログの高さ変化に追従させる
        setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
        // もし BlocklyComponentHandle に resize() を追加済みなら併用
        (blocklyRef.current as any)?.resize?.();
        }, 0);
    }
    };

    // 次へ or 一覧へ
    const handleProceed = async () => {
        try {
        setSaving(true);
        const token = await getAuth().currentUser?.getIdToken();
        await fetch(`/api/textbooks/${chapterIndex}/progress`, {
            method: "POST",
            headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            credentials: "include",
        }).catch(() => {});
        setCompleted(true);
        } finally {
        setSaving(false);
        if (nextMode === "list") {
            nav(`/textbook`); // 一覧へ
        } else {
            nav(`/textbook/chapter/${chapterIndex + 1}`); // 次のページへ
        }
        }
    };

    const goPrev = () => {
        nav(`/textbook/chapter/${Math.max(0, chapterIndex - 1)}`);
    };

    return (
        <div className="flex flex-col h-[calc(100vh-3.5rem)]">
        {/* ヘッダー */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 bg-white/70 backdrop-blur border-b">
            <button onClick={() => nav(-1)} className="px-3 py-2 rounded-xl border hover:bg-gray-50">← 戻る</button>
            <h1 className="text-lg font-bold">{lesson.title}</h1>
            <div className="ml-auto flex items-center gap-3">
            {completed && (
                <span className="px-2 py-0.5 text-[11px] rounded-full bg-emerald-100 text-emerald-700">
                この教科書は完了済み
                </span>
            )}
            {showPrev && (
                <button onClick={goPrev} className="px-3 py-2 rounded-xl border hover:bg-gray-50">← 前へ</button>
            )}
            <button onClick={runCode} className="px-4 py-2 rounded-xl shadow-sm bg-white border hover:bg-gray-50">▶ 実行</button>
            <button onClick={handleReset} className="px-3 py-2 rounded-xl border hover:bg-gray-50">初期化</button>
            <button
                onClick={handleProceed}
                disabled={saving}
                className={"px-4 py-2 rounded-xl shadow-sm text-white " + (saving ? "bg-emerald-400" : "bg-emerald-600 hover:opacity-90")}
            >
                {saving ? "保存中…" : nextMode === "list" ? "完了（一覧へ）" : "次へ →"}
            </button>
            </div>
        </div>

        {/* 本体 */}
        <div className="flex flex-1 min-h-0 bg-slate-50/60">
            {/* 左：教材本文（覚えるページ） */}
            <aside className="shrink-0 border-r px-5 py-4 overflow-y-auto" style={{ flex: "0 0 clamp(360px,55%,760px)" }}>
            <div className="rounded-2xl border bg-white p-5 shadow-sm space-y-6">
                <section className="space-y-2">
                <h2 className="text-xl font-semibold">このページで覚えること</h2>
                {lesson.intro}
                </section>
                {lesson.sections.map((s, i) => (
                <section key={i}>
                    <h2 className="text-xl font-semibold mb-2">{s.h}</h2>
                    <div className="space-y-2">{s.body}</div>
                </section>
                ))}
                {lesson.note && (
                <section className="rounded-xl border p-3 bg-slate-50 text-sm">{lesson.note}</section>
                )}
            </div>
            </aside>

            {/* 右：ビジュアルエディタ＋出力ログ */}
            <section className="flex-1 min-h-0 grid grid-rows-[1fr_auto]">
            {/* 上：Blockly（親は relative で中身を絶対配置） */}
            <div className="relative min-h-0">
                <div className="absolute inset-0">
                <BlocklyComponent
                    ref={blocklyRef}
                    textInput={null}
                    answer1={null}
                    language="javascript"
                />
                </div>
            </div>
            </section>
        </div>

        {/* 実行結果モーダル（スクロール対応版） */}
        <ScrollModal
        title="実行結果"
        open={resultModal}
        onClose={() => {
            setResultModal(false);
            setTimeout(() => {
            try {
                window.dispatchEvent(new Event('resize'));
                blocklyRef.current?.resize();
            } catch {}
            }, 0);
        }}
        >
        <pre>{resultMsg}</pre>
        </ScrollModal>
        </div>
    );
}

/* ────────────────────────────────────────
    スクロール対応モーダル（本文のみスクロール）
    ヘッダー/フッター固定 + ESCで閉じる + 背景スクロール抑止
──────────────────────────────────────── */
function ScrollModal({
    title,
    open,
    onClose,
    okLabel = "OK",
    onOk,
    children,
}: {
    title: string;
    open: boolean;
    onClose: () => void;
    okLabel?: string;
    onOk?: () => void;
    children: React.ReactNode;
}) {
    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => {
        document.body.style.overflow = prev;
        window.removeEventListener("keydown", onKey);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center p-4">
        <div className="max-h-[90vh] w-full max-w-2xl bg-white rounded-xl shadow-xl border flex flex-col overflow-hidden">
            {/* ヘッダー固定 */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b px-4 py-3 flex items-center justify-between">
            <h2 className="font-bold truncate pr-3">{title}</h2>
            <button
                className="px-2 py-1 rounded-lg border hover:bg-gray-50"
                onClick={onClose}
                aria-label="閉じる"
            >
                ×
            </button>
            </div>

            {/* 本文のみスクロール */}
            <div className="min-h-0 overflow-auto px-4 py-4">
            <div className="[&>pre]:whitespace-pre-wrap [&>pre]:break-words [&>pre]:text-sm">
                {children}
            </div>
            </div>

            {/* フッター固定 */}
            <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur border-t px-4 py-3 text-right">
            <button
                className="px-3 py-2 rounded-xl border hover:bg-gray-50"
                onClick={onOk ?? onClose}
            >
                {okLabel}
            </button>
            </div>
        </div>
        </div>
    );
}