import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import BlocklyComponent, { BlocklyComponentHandle } from "@/components/BlocklyComponent";
import { getAuth } from "firebase/auth";
import type { BlocklyLang } from "@/components/BlocklyComponent";

type Tab = "problem" | "hint";

export type DrillLayoutProps = {
    drillId: number;
    titleFallback?: string;
    titlePrefer?: "prop" | "api";
    problem: React.ReactNode;
    hint: React.ReactNode;
    hint2?: React.ReactNode;
    hint3?: React.ReactNode;
    hintMinutes?: number;
    apiBase?: string;
    expectedOverride?: string | string[];
    inputOverride?: string | string[];
    showHeaderSuffix?: React.ReactNode;

    explanationImage?: React.ReactNode;
    explanationText?: React.ReactNode;

    rewardCoin?: number;
};

type ApiDrill = {
    title?: string;
    expected?: string | string[];
    text_input?: string;
    text_inputs?: string[];
    hint_minutes?: number;
    reward_coin?: number;
};

function normalizeInputs(input: unknown): { tokens: string[]; preview: string } {
    if (Array.isArray(input)) {
        const tokens = input.map(String);
        return { tokens, preview: tokens.join(" ") };
    }
    if (typeof input === "string") {
        return { tokens: [input], preview: input };
    }
    return { tokens: [], preview: "" };
}

export default function DrillLayout({
    drillId,
    titleFallback = `Drill ${drillId}`,
    titlePrefer = "api",
    problem,
    hint,
    hint2,
    hint3,
    hintMinutes,
    apiBase = "/api/drill",
    expectedOverride,
    inputOverride,
    showHeaderSuffix,
    explanationImage,
    explanationText,
    rewardCoin,
}: DrillLayoutProps) {
    const nav = useNavigate();
    const blocklyRef = useRef<BlocklyComponentHandle>(null);

    const [language, setLanguage] = useState<BlocklyLang>("javascript");
    const [tab, setTab] = useState<Tab>("problem");

    const [title, setTitle] = useState<string>(titleFallback);
    const [expected, setExpected] = useState<string>("");
    const [inputTokens, setInputTokens] = useState<string[]>([]);
    const [inputPreview, setInputPreview] = useState<string>("");

    const [completed, setCompleted] = useState(false);

    const [resultModal, setResultModal] = useState(false);
    const [resultTitle, setResultTitle] = useState("実行結果");
    const [resultMsg, setResultMsg] = useState("");
    const [lastRun, setLastRun] = useState("(まだ実行していません)");

    const [lastScoreCorrect, setLastScoreCorrect] = useState(false);
    const [explanationOpen, setExplanationOpen] = useState(false);

    const [scoring, setScoring] = useState(false);

    const [reward, setReward] = useState(0);

    // ヒント関連
    const [hintDelay, setHintDelay] = useState<number>(() =>
        typeof hintMinutes === "number" ? hintMinutes : 5
    );
    const hintImmediate = hintDelay === 0;
    const [canOpenHint, setCanOpenHint] = useState(hintImmediate);
    const [hintTimer, setHintTimer] = useState<number>(hintDelay);

    const [openHint2, setOpenHint2] = useState(false);
    const [openHint3, setOpenHint3] = useState(false);

    useEffect(() => {
        if (!hint2) setOpenHint2(false);
    }, [hint2]);

    useEffect(() => {
        if (!hint2 || !hint3 || !openHint2) setOpenHint3(false);
    }, [hint2, hint3, openHint2]);

    /* 初期ロード: ドリル定義と進捗 */
    useEffect(() => {
        let alive = true;
        (async () => {
        try {
            const res = await fetch(`${apiBase}/${drillId}`, { credentials: "include" });
            if (res.ok) {
            const data: ApiDrill = await res.json();
            if (!alive) return;

            if (titlePrefer === "api" && (data?.title ?? "") !== "") setTitle(data!.title!);
            else setTitle(titleFallback);

            // expected
            if (Array.isArray(expectedOverride)) setExpected(expectedOverride.join("\n"));
            else if (typeof expectedOverride === "string") setExpected(expectedOverride);
            else {
                const exp = Array.isArray(data?.expected) ? data.expected.join("\n") : data?.expected ?? "";
                setExpected(String(exp ?? ""));
            }

            // 入力
            const raw = inputOverride ?? (data?.text_inputs ?? data?.text_input ?? "");
            const norm = normalizeInputs(raw);
            setInputTokens(norm.tokens);
            setInputPreview(norm.preview);

            // ヒント開放時間
            const resolved =
                typeof hintMinutes === "number"
                ? hintMinutes
                : Number.isFinite(data?.hint_minutes)
                ? (data!.hint_minutes as number)
                : undefined;

            if (typeof resolved === "number") {
                setHintDelay(resolved);
                setCanOpenHint(resolved === 0);
                setHintTimer(resolved);
            }

            // 報酬（prop優先、無ければAPI）
            const apiReward = Number.isFinite(data?.reward_coin) ? Number(data!.reward_coin) : 0;
            const merged =
                typeof rewardCoin === "number" && Number.isFinite(rewardCoin) ? rewardCoin : apiReward;
            setReward(Math.max(0, Math.floor(Number(merged) || 0)));
            } else {
            setTitle(titleFallback);
            if (typeof hintMinutes === "number") {
                setHintDelay(hintMinutes);
                setCanOpenHint(hintMinutes === 0);
                setHintTimer(hintMinutes);
            }
            setReward(typeof rewardCoin === "number" ? Math.max(0, Math.floor(rewardCoin)) : 0);
            }
        } catch {
            setTitle(titleFallback);
            if (typeof hintMinutes === "number") {
            setHintDelay(hintMinutes);
            setCanOpenHint(hintMinutes === 0);
            setHintTimer(hintMinutes);
            }
            setReward(typeof rewardCoin === "number" ? Math.max(0, Math.floor(rewardCoin)) : 0);
        }

        // 進捗
        try {
            const token = await getAuth().currentUser?.getIdToken();
            const res2 = await fetch(`${apiBase}/${drillId}/progress`, {
            headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            credentials: "include",
            });
            if (alive && res2.ok) {
            const p = await res2.json();
            setCompleted(!!p?.completed_at);
            }
        } catch {}
        })();
        return () => {
        alive = false;
        };
    }, [apiBase, drillId, expectedOverride, inputOverride, titleFallback, hintMinutes, titlePrefer, rewardCoin]);

    /* ヒント開放タイマー */
    useEffect(() => {
        if (hintDelay === 0) return;
        setCanOpenHint(false);
        const t = setTimeout(() => setCanOpenHint(true), hintDelay * 60 * 1000);
        return () => clearTimeout(t);
    }, [hintDelay, drillId]);

    useEffect(() => {
        if (hintDelay === 0 || canOpenHint) return;
        setHintTimer(hintDelay);
        const id = setInterval(() => {
        setHintTimer((t) => (t <= 1 ? (clearInterval(id), 0) : t - 1));
        }, 60 * 1000);
        return () => clearInterval(id);
    }, [hintDelay, canOpenHint, drillId]);

    /* 実行 */
    const evalCurrentBlockly = (): { ok: true; output: string } | { ok: false; error: string } => {
        const code = blocklyRef.current?.getCode("javascript") ?? "";
        if (!code.trim()) return { ok: false, error: "⚠️ まずブロックを組んでコード生成してください" };

        const queue = [...inputTokens];
        const inputFn = () => {
        const v = queue.shift() ?? "";
        const n = Number(v);
        return isNaN(n) ? v : n;
        };

        let printed = "";
        const origLog = console.log;
        const origAlert = window.alert;
        const origPrompt = window.prompt;
        const origConfirm = window.confirm;
        const g = window as any;

        console.log = (...a: unknown[]) => {
        printed += a.join(" ") + "\n";
        };
        window.alert = () => {};
        window.prompt = inputFn as any;
        window.confirm = origConfirm;
        g.input = inputFn;

        try {
        // eslint-disable-next-line no-eval
        eval(code);
        const out = (printed || "").trim() || "(出力なし)";
        return { ok: true, output: out };
        } catch (e: any) {
        const msg = e instanceof Error ? e.message : String(e);
        return { ok: false, error: `❌ 実行エラー\n${msg}` };
        } finally {
        console.log = origLog;
        window.alert = origAlert;
        window.prompt = origPrompt;
        window.confirm = origConfirm;
        delete g.input;

        setTimeout(() => {
            try {
            window.dispatchEvent(new Event("resize"));
            blocklyRef.current?.resize?.();
            } catch {}
        }, 0);
        }
    };

    const openModal = (t: string, message: string) => {
        setResultTitle(t);
        setResultMsg(message);
        setResultModal(true);
    };

    const runCode = () => {
        const r = evalCurrentBlockly();
        if (!r.ok) return openModal("実行エラー", r.error);
        setLastRun(r.output);
        openModal("実行結果", r.output);
    };

    const handleReset = () => {
        blocklyRef.current?.reset();
        setLastRun("(まだ実行していません)");
    };

    const handleScore = async () => {
        if (!expected) {
        openModal("採点エラー", "このドリルは採点基準が設定されていません。");
        return;
        }
        if (scoring) return;
        setScoring(true);

        const r = evalCurrentBlockly();
        if (!r.ok) {
        setLastScoreCorrect(false);
        openModal("実行エラー", r.error);
        setScoring(false);
        return;
        }

        setLastRun(r.output);
        const norm = (s: string) => s.replace(/\r\n?/g, "\n").trim();
        const isCorrect = norm(r.output) === norm(expected);

        if (!isCorrect) {
        setLastScoreCorrect(false);
        openModal(
            "採点結果",
            `出力が違います…もう一度チャレンジ！\n\n期待: ${expected.trim()}\n出力: ${r.output.trim() || "(出力なし)"}`
        );
        setScoring(false);
        return;
        }

        setLastScoreCorrect(true);

        try {
        const token = await getAuth().currentUser?.getIdToken();
        if (!token) throw new Error("not-authenticated");

        const res = await fetch(`${apiBase}/${drillId}/progress`, {
            method: "POST",
            headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            },
            credentials: "include",
            body: JSON.stringify({ completed: true }),
        });

        if (!res.ok) {
            const txt = await res.text().catch(() => "");
            throw new Error(txt || `progress save failed (HTTP ${res.status})`);
        }

        const data = await res.json().catch(() => ({} as any));
        const awarded = Number.isFinite(data?.awarded) ? Number(data.awarded) : 0;

        setCompleted(true);

        const bonusMsg =
            awarded > 0
            ? `\n\n＋${awarded} coin 獲得！`
            : completed
            ? `\n\n（完了済みのためコイン獲得なし）`
            : `\n\n（獲得コインなし）`;

        openModal("採点結果", `正解です！おめでとうございます🎉${bonusMsg}`);
        } catch (e: any) {
        setLastScoreCorrect(false);
        openModal(
            "保存エラー",
            `正解判定はOKですが、進捗保存/コイン付与に失敗しました。\n\n${e?.message ?? e}`
        );
        } finally {
        setScoring(false);
        }
    };

    const loading = expected === "" && inputPreview === "" && inputTokens.length === 0;

    return (
        <div className="flex flex-col h-[calc(100vh-3.5rem)]">
        {/* ヘッダー */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 bg-white/70 backdrop-blur border-b">
            <button onClick={() => nav(-1)} className="px-3 py-2 rounded-xl border hover:bg-gray-50">
            ← 戻る
            </button>

            <h1 className="text-lg font-bold">{title}</h1>
            {showHeaderSuffix}

            <div className="ml-auto flex items-center gap-3">
            {reward > 0 && (
                <span className="px-2 py-0.5 text-[11px] rounded-full bg-amber-100 text-amber-800">
                報酬 {reward} coin
                </span>
            )}

            {completed && (
                <span className="px-2 py-0.5 text-[11px] rounded-full bg-emerald-100 text-emerald-700">
                完了済み
                </span>
            )}

            <button
                className="px-3 py-2 rounded-xl border hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={!canOpenHint}
                onClick={() => setTab("hint")}
                title={canOpenHint ? "ヒントを見る" : "しばらくしてからヒントが開きます"}
            >
                💡 ヒント
                {!canOpenHint && hintTimer > 0 && (
                <span className="ml-1 text-xs text-gray-500">（{hintTimer}分後有効）</span>
                )}
            </button>

            <button
                onClick={runCode}
                disabled={loading}
                className="px-4 py-2 rounded-xl shadow-sm bg-white border hover:bg-gray-50 disabled:opacity-60"
            >
                ▶ テスト実行
            </button>

            <button onClick={handleReset} className="px-3 py-2 rounded-xl border hover:bg-gray-50">
                リセット
            </button>

            <button
                onClick={handleScore}
                disabled={loading || scoring}
                className="px-4 py-2 rounded-xl shadow-sm bg-emerald-600 text-white hover:opacity-90 disabled:opacity-60"
            >
                {scoring ? "採点中…" : "採点"}
            </button>
            </div>
        </div>

        {/* 本体 */}
        <div className="flex flex-1 min-h-0 bg-slate-50/60">
            {/* 左 */}
            <aside className="shrink-0 border-r px-5 py-4 overflow-y-auto" style={{ flex: "0 0 clamp(320px,40%,640px)" }}>
            <div className="rounded-2xl border bg-white p-5 shadow-sm space-y-4">
                <div className="flex gap-2">
                {(["problem", "hint"] as const).map((t) => (
                    <button
                    key={t}
                    onClick={() => (t === "hint" ? canOpenHint && setTab(t) : setTab(t))}
                    disabled={t === "hint" && !canOpenHint}
                    className={`px-4 py-2 rounded-xl border text-sm ${
                        tab === t ? "bg-blue-600 text-white border-blue-600" : "bg-white hover:bg-gray-50"
                    } ${t === "hint" && !canOpenHint ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                    {t === "problem" ? "問題" : "ヒント"}
                    </button>
                ))}
                <div className="flex-1" />
                </div>

                {tab === "problem" ? (
                <div className="space-y-3">{problem}</div>
                ) : (
                <div className="space-y-4">
                    <div>
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold">ヒント</h2>
                        {hint2 && (
                        <button
                            type="button"
                            onClick={() => setOpenHint2((v) => !v)}
                            aria-expanded={openHint2}
                            className="px-3 py-1 text-sm rounded-lg border hover:bg-gray-50"
                            title={openHint2 ? "ヒント2を閉じる" : "ヒント2を開く"}
                        >
                            {openHint2 ? "ヒント2を閉じる" : "ヒント2を開く"}
                        </button>
                        )}
                    </div>
                    <div className="mt-2 space-y-2">{hint}</div>
                    </div>

                    {hint2 && openHint2 && (
                    <div className="pt-4 border-t space-y-2">
                        <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">ヒント2</h3>
                        {hint3 && (
                            <button
                            type="button"
                            onClick={() => setOpenHint3((v) => !v)}
                            aria-expanded={openHint3}
                            className="px-3 py-1 text-sm rounded-lg border hover:bg-gray-50"
                            title={openHint3 ? "ヒント3を閉じる" : "ヒント3を開く"}
                            >
                            {openHint3 ? "ヒント3を閉じる" : "ヒント3を開く"}
                            </button>
                        )}
                        </div>
                        <div className="space-y-2">{hint2}</div>

                        {hint3 && openHint3 && (
                        <div className="mt-3 pt-3 border-t space-y-2">
                            <h4 className="font-semibold">ヒント3</h4>
                            <div className="space-y-2">{hint3}</div>
                        </div>
                        )}
                    </div>
                    )}
                </div>
                )}
            </div>
            </aside>

            {/* 右 */}
            <section className="flex-1 flex min-h-0 relative">
            <div className="absolute inset-0">
                <BlocklyComponent
                ref={blocklyRef}
                textInput={inputPreview || null}
                answer1={expected || null}
                language={language}
                onLanguageChange={setLanguage}
                />
            </div>
            <pre className="border-t bg-gray-50 text-xs p-2 whitespace-pre-wrap">{lastRun}</pre>
            </section>
        </div>

        {/* 結果モーダル */}
        {resultModal && (
            <ScrollModal
            title={resultTitle}
            open={resultModal}
            onClose={() => setResultModal(false)}
            leftFooter={
                lastScoreCorrect && (explanationImage || explanationText) ? (
                <button
                    type="button"
                    className="px-3 py-2 rounded-xl border hover:bg-gray-50 text-sm"
                    onClick={() => setExplanationOpen(true)}
                >
                    解説
                </button>
                ) : undefined
            }
            >
            <pre className="whitespace-pre-wrap">{resultMsg}</pre>
            </ScrollModal>
        )}

        {/* 解説モーダル */}
        {explanationOpen && (
            <ExplanationModal
            open={explanationOpen}
            onClose={() => setExplanationOpen(false)}
            image={explanationImage}
            text={explanationText}
            />
        )}
        </div>
    );
}

function ScrollModal({
    title,
    open,
    onClose,
    okLabel = "OK",
    onOk,
    children,
    leftFooter,
}: {
    title: string;
    open: boolean;
    onClose: () => void;
    okLabel?: string;
    onOk?: () => void;
    children: React.ReactNode;
    leftFooter?: React.ReactNode;
}) {
    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
        };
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
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b px-4 py-3 flex items-center justify-between">
            <h2 className="font-bold truncate pr-3">{title}</h2>
            <button className="px-2 py-1 rounded-lg border hover:bg-gray-50" onClick={onClose} aria-label="閉じる">
                ×
            </button>
            </div>

            <div className="min-h-0 overflow-auto px-4 py-4">
            <div className="[&>pre]:whitespace-pre-wrap [&>pre]:break-words [&>pre]:text-sm">{children}</div>
            </div>

            <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur border-t px-4 py-3 flex items-center justify-between">
            <div>{leftFooter}</div>
            <button className="px-3 py-2 rounded-xl border hover:bg-gray-50" onClick={onOk ?? onClose}>
                {okLabel}
            </button>
            </div>
        </div>
        </div>
    );
}

function ExplanationModal({
    open,
    onClose,
    image,
    text,
}: {
    open: boolean;
    onClose: () => void;
    image?: React.ReactNode;
    text?: React.ReactNode;
}) {
    const [zoomOpen, setZoomOpen] = useState(false);
    if (!open) return null;

    const renderImageArea = () => {
        if (!image) {
        return (
            <div className="w-full h-full flex items-center justify-center text-sm text-gray-500">
            このドリルには解説画像が設定されていません。
            </div>
        );
        }

        const inner = React.isValidElement(image)
        ? React.cloneElement(image as React.ReactElement, {
            className: ["max-h-full max-w-full object-contain", (image as any).props?.className ?? ""]
                .filter(Boolean)
                .join(" "),
            })
        : image;

        return (
        <button type="button" className="group relative w-full h-full" onClick={() => setZoomOpen(true)}>
            <div className="w-full h-full flex items-center justify-center overflow-hidden">{inner}</div>
            <div className="absolute bottom-2 right-2 rounded-full bg-black/60 text-white text-xs px-2 py-1 flex items-center gap-1 group-hover:bg-black/80">
            <span>拡大</span>
            </div>
        </button>
        );
    };

    return (
        <>
        <ScrollModal title="解説" open={open} onClose={onClose} okLabel="閉じる">
            <div className="h-[60vh] max-h-[60vh] flex flex-col gap-4">
            <div className="basis-1/3 shrink-0 overflow-hidden rounded-lg border bg-gray-50">
                {renderImageArea()}
            </div>

            <div className="flex-1 min-h-0 overflow-auto">
                {text ? (
                <div className="text-sm leading-relaxed space-y-2">{text}</div>
                ) : (
                <p className="text-sm text-gray-500">このドリルには解説文章が設定されていません。</p>
                )}
            </div>
            </div>
        </ScrollModal>

        {zoomOpen && (
            <div
            className="fixed inset-0 z-[10000] bg-black/70 flex items-center justify-center p-4"
            onClick={() => setZoomOpen(false)}
            >
            <div className="max-w-[90vw] max-h-[85vh] flex items-center justify-center">
                <div className="max-w-full max-h-full overflow-auto">
                {image
                    ? React.isValidElement(image)
                    ? React.cloneElement(image as React.ReactElement, {
                        className: [
                            "max-w-full max-h-full object-contain rounded-lg shadow-2xl border",
                            (image as any).props?.className ?? "",
                        ]
                            .filter(Boolean)
                            .join(" "),
                        onClick: (e: React.MouseEvent) => e.stopPropagation(),
                        })
                    : image
                    : null}
                </div>
            </div>
            </div>
        )}
        </>
    );
}