import {
    createContext,
    useContext,
    useEffect,
    useState,
    useRef,
    ReactNode,
} from "react";
import Cookies from "js-cookie";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ChevronRight } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

/* ────────────────────────────────────────
    型定義
──────────────────────────────────────── */
export type FontSize = number; // 数値で管理

// 自由な #RRGGBB を許可（既存色も含む）
export type BgColor = string;

export type JpTextMode = "hiragana" | "standard";

export interface SettingsState {
  fontSize: FontSize; // 文字の大きさ
  bgColor: BgColor;   // 背景色
  jpTextMode: JpTextMode; // 日本語テキストモード
}

interface SettingsContextValue extends SettingsState {
    setFontSize: (size: FontSize) => void;
    setBgColor: (c: BgColor) => void;
    setJpTextMode: (m: JpTextMode) => void;
    reset: () => void;
}

/* ────────────────────────────────────────
    Cookie ユーティリティ
──────────────────────────────────────── */
const COOKIE_KEY = "app_settings";
const COOKIE_OPTIONS = { expires: 365, sameSite: "strict" } as const;

const isValidHexColor = (v: unknown): v is BgColor => {
    return typeof v === "string" && /^#[0-9A-Fa-f]{6}$/.test(v);
};

const loadFromCookie = (): SettingsState | null => {
    try {
        const raw = Cookies.get(COOKIE_KEY);
        if (!raw) return null;

        const parsed = JSON.parse(raw) as Partial<SettingsState> | null;
        if (!parsed) return null;

        const fs = Number((parsed as any).fontSize);
        const bg = (parsed as any).bgColor;
        const jm = (parsed as any).jpTextMode;

        const fontSize: FontSize =
        Number.isFinite(fs) && fs > 0 ? (fs as FontSize) : defaultState.fontSize;
        const bgColor: BgColor = isValidHexColor(bg) ? bg : defaultState.bgColor;

        const jpTextMode: JpTextMode =
        jm === "standard" || jm === "hiragana" ? jm : defaultState.jpTextMode;

        return { fontSize, bgColor, jpTextMode };
    } catch {
        return null;
    }
};

const saveToCookie = (state: SettingsState) => {
    const clean: SettingsState = {
        fontSize: Number(state.fontSize) as FontSize,
        bgColor: state.bgColor,
        jpTextMode: state.jpTextMode,
    };
    Cookies.set(COOKIE_KEY, JSON.stringify(clean), COOKIE_OPTIONS);
};

/* ────────────────────────────────────────
    Context 実装
──────────────────────────────────────── */
const defaultState: SettingsState = {
    fontSize: 16,
    bgColor: "#FFFFFF",
    jpTextMode: "hiragana",
};

const bootState = loadFromCookie() ?? defaultState;

const main =
    typeof document !== "undefined"
        ? ((document.getElementById("app-content") as HTMLElement | null))
        : null;
if (main) {
    main.style.backgroundColor = bootState.bgColor;
    main.style.setProperty("--content-font-size", `${bootState.fontSize}px`);
}

const SettingsContext = createContext<SettingsContextValue | undefined>(
    undefined
);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
    const [state, setState] = useState<SettingsState>(
        () => loadFromCookie() ?? defaultState
    );
    const location = useLocation();

    /* 永続化 */
    useEffect(() => {
        saveToCookie(state);
    }, [state]);

    /* 文字サイズ (メイン領域のみ) */
    useEffect(() => {
        const target = document.getElementById("app-content");
        if (!target) return;
        const safe = Number.isFinite(Number(state.fontSize))
        ? Number(state.fontSize)
        : defaultState.fontSize;
        target.style.setProperty("--content-font-size", `${safe}px`);
    }, [state.fontSize]);

    /* 背景色 */
    useEffect(() => {
        const target = document.getElementById("app-content") as HTMLElement | null;
        if (target) target.style.backgroundColor = state.bgColor;
    }, [state.bgColor]);

    /* ルート遷移時に反映（念のため） */
    useEffect(() => {
        const target = document.getElementById("app-content");
        if (!target) return;
        const safe = Number.isFinite(Number(state.fontSize))
        ? Number(state.fontSize)
        : defaultState.fontSize;
        target.style.setProperty("--content-font-size", `${safe}px`);
        target.style.backgroundColor = state.bgColor;
    }, [location.pathname, state.fontSize, state.bgColor]);

    const ctx: SettingsContextValue = {
        ...state,
        setFontSize: (size) =>
        setState((s) => ({ ...s, fontSize: Number(size) as FontSize })),
        setBgColor: (c) => setState((s) => ({ ...s, bgColor: c })),
        setJpTextMode: (m) => setState((s) => ({ ...s, jpTextMode: m })),
        reset: () => setState(defaultState),
    };

    return (
        <SettingsContext.Provider value={ctx}>
        {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const ctx = useContext(SettingsContext);
    if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
    return ctx;
};

/* ────────────────────────────────────────
    UI コンポーネント
──────────────────────────────────────── */

const SectionRow = ({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) => (
    <div className="flex items-center justify-between py-4">
        <span className="text-lg font-medium">{label}</span>
        {children}
    </div>
);

// 固定パレット
const palette: BgColor[] = [
    "#FFFFFF",
    "#f9b4b9",
    "#f6e7b7",
    "#ccffd5",
    "#c0d9f2",
    "#dfd4ff",
    "#ffdec0",
    "#f7c9e8",
    "#767676",
];

const fontValues: FontSize[] = [12, 14, 16, 20, 23];

export const SettingsPanel = () => {
    const { fontSize, bgColor, jpTextMode, setFontSize, setBgColor, setJpTextMode } = useSettings();
    const navigate = useNavigate();

    const colorInputRef = useRef<HTMLInputElement | null>(null);

    const [showPicker, setShowPicker] = useState(false);

    // 数値でない/非有限なら既定値へ退避
    const safeFontSize = Number.isFinite(Number(fontSize))
        ? Number(fontSize)
        : defaultState.fontSize;

    const isCustomColor = !palette.includes(bgColor);

    return (
        <Card className="w-[720px] border-2 border-black rounded-2xl shadow-lg bg-card text-card-foreground">
        <CardContent className="p-10 space-y-8">
            <h2 className="text-4xl font-bold">設定</h2>

            <SectionRow label="表示（ひらがな/標準）">
            <div className="flex gap-2">
                <Button
                variant={jpTextMode === "hiragana" ? "default" : "secondary"}
                onClick={() => setJpTextMode("hiragana")}
                >
                ひらがな
                </Button>
                <Button
                variant={jpTextMode === "standard" ? "default" : "secondary"}
                onClick={() => setJpTextMode("standard")}
                >
                標準
                </Button>
            </div>
            </SectionRow>

            {/* 文字の大きさ */}
            <SectionRow label="文字の大きさ">
            <div className="flex flex-col items-center w-64">
                <Slider
                value={[safeFontSize]}
                min={12}
                max={20}
                step={0.5}
                onValueChange={(v: number[]) =>
                    setFontSize(Number(v[0]) as FontSize)
                }
                className="w-full"
                />
                <div className="flex justify-between w-full text-xs mt-1">
                <span>{safeFontSize.toFixed(1)}px</span>
                </div>
            </div>
            </SectionRow>

            {/* 背景色 */}
            <SectionRow label="背景色">
            <div className="flex gap-2 flex-wrap max-w-[320px] items-center">
                {/* 既存の丸いパレット */}
                {palette.map((c) => (
                <button
                    key={c}
                    onClick={() => setBgColor(c)}
                    className={cn(
                    "h-8 w-8 rounded-full border-2 transition-shadow",
                    bgColor === c
                        ? "border-black ring-2 ring-black"
                        : "border-transparent"
                    )}
                    style={{ background: c }}
                    aria-label={c === "#FFFFFF" ? "white" : c}
                />
                ))}

                {/* 自由色（虹色） */}
                <button
                type="button"
                onClick={() => colorInputRef.current?.click()}
                className={cn(
                    "relative h-8 w-8 rounded-full border-2 overflow-hidden transition-shadow",
                    isCustomColor ? "border-black ring-2 ring-black" : "border-transparent"
                )}
                aria-label="custom-color"
                >
                {/* 虹色グラデーション */}
                <span
                    className="absolute inset-0"
                    style={{
                    background:
                        "conic-gradient(from 0deg,#ff8a92,#ffdf77,#74ff8d,#66b3ff,#906bff,#ff62cb,#ff6872)",
                    }}
                />
                <span
                    className="absolute inset-[6px] rounded-full border border-white"
                    style={{ backgroundColor: isCustomColor ? bgColor : "transparent" }}
                />
                </button>

                <input
                ref={colorInputRef}
                type="color"
                className="hidden"
                value={isValidHexColor(bgColor) ? bgColor : "#FFFFFF"}
                onChange={(e) => {
                    const value = e.target.value;
                    if (isValidHexColor(value)) {
                    setBgColor(value);
                    }
                }}
                />
            </div>
            </SectionRow>

            {/* お問い合わせ */}
            <SectionRow label="お問い合わせ">
            <Button
                variant="secondary"
                className="flex items-center gap-2 px-6 py-3"
                onClick={() => navigate("/contact")}
            >
                <ChevronRight size={20} className="stroke-current" />
            </Button>
            </SectionRow>
        </CardContent>
        </Card>
    );
};

/* ────────────────────────────────────────
    ページ
──────────────────────────────────────── */
export default function Setting() {
    return (
        <div className="flex justify-center items-start pt-12 min-h-screen">
        <SettingsPanel />
        </div>
    );
}