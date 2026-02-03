import { useCallback, useEffect, useMemo, useState } from "react";
import { getAuth } from "firebase/auth";
import { Button } from "@/components/ui/button";

type ShopProduct = {
    productId: number;
    productName: string;
    productType: string; // "icon" | "background"
    coinRequire: number;
    imageId: number | null;
    backgroundId: number | null;
    imageFilename: string | null;
    backgroundFilename: string | null;
    owned: boolean;
};

type ShopPayload = {
    coin: number;
    products: ShopProduct[];
};

export default function Shop() {
    const auth = getAuth();

    const [loading, setLoading] = useState(true);
    const [coin, setCoin] = useState(0);
    const [products, setProducts] = useState<ShopProduct[]>([]);

    const [modalOpen, setModalOpen] = useState(false);
    const [selected, setSelected] = useState<ShopProduct | null>(null);
    const [buying, setBuying] = useState(false);
    const [errMsg, setErrMsg] = useState("");

    const [bgSearch, setBgSearch] = useState("");
    type BgSortType = "name-asc" | "name-desc" | "price-asc" | "price-desc";

    const [bgSort, setBgSort] = useState<BgSortType>("name-asc");

    const [iconSearch, setIconSearch] = useState("");
    const [iconSort, setIconSort] = useState<
    "name-asc" | "name-desc" | "price-asc" | "price-desc">("name-asc");

    const BG_PAGE_SIZE =10;
    const [bgPage, setBgPage] = useState(1);

    const ICON_PAGE_SIZE = 10;
    const [iconPage, setIconPage] = useState(1);

    // 購入済みを非表示にするか
    const [hideOwned, setHideOwned] = useState(false);



    const authFetch = useCallback(
        async (url: string, init: RequestInit = {}) => {
        const token = await auth.currentUser!.getIdToken();
        const headers: HeadersInit = {
            ...(init.headers || {}),
            Authorization: `Bearer ${token}`,
        };
        if ((init as any).body && !(headers as any)["Content-Type"]) {
            (headers as any)["Content-Type"] = "application/json";
        }
        return fetch(url, { ...init, headers, credentials: "include" });
        },
        [auth]
    );

    const fetchShop = useCallback(async () => {
        setLoading(true);
        setErrMsg("");
        try {
        const res = await authFetch("/api/shop");
        if (!res.ok) throw new Error(await res.text());
        const data: ShopPayload = await res.json();
        setCoin(Number(data.coin ?? 0));
        setProducts(Array.isArray(data.products) ? data.products : []);
        } catch {
        setErrMsg("ショップ情報の取得に失敗しました。");
        } finally {
        setLoading(false);
        }
    }, [authFetch]);

    useEffect(() => {
        void fetchShop();
    }, [fetchShop]);
        useEffect(() => {
        setBgPage(1);
    }, [bgSearch, bgSort]);
        useEffect(() => {
        setIconPage(1);
    }, [iconSearch, iconSort]);



    const { backgrounds, icons } = useMemo(() => {
        const bg = products.filter((p) => p.productType === "background");
        const ic = products.filter((p) => p.productType === "icon");
        return { backgrounds: bg, icons: ic };
    }, [products]);

    const openProduct = (p: ShopProduct) => {
        if (p.owned) return; // 購入済みは開かない
        setSelected(p);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setSelected(null);
        setBuying(false);
    };

    const buySelected = async () => {
        if (!selected) return;
        setBuying(true);
        setErrMsg("");
        try {
        const res = await authFetch("/api/shop/purchase", {
            method: "POST",
            body: JSON.stringify({ productId: selected.productId }),
        });

        if (!res.ok) {
            const t = await res.text();
            // 既に購入済み(409)やコイン不足(400)もここに来る
            throw new Error(t || "purchase failed");
        }

        const data = await res.json();
        setCoin(Number(data.coin ?? coin));

        // 購入済みに更新
        setProducts((prev) =>
            prev.map((p) =>
            p.productId === selected.productId ? { ...p, owned: true } : p
            )
        );

        closeModal();
        } catch (e: any) {
        // サーバのjsonエラー/テキスト混在に備えて雑に表示
        setErrMsg("購入に失敗しました（コイン不足・購入済み・サーバエラーの可能性）");
        setBuying(false);
        }
    };

     // 背景の絞り込みとソート
        const filteredBackgrounds = useMemo(() => {
  return backgrounds
    .filter((b) => {
      if (hideOwned && b.owned) return false; // ← 追加
      return b.productName
        .toLowerCase()
        .includes(bgSearch.toLowerCase());
    })
    .sort((a, b) => {
      switch (bgSort) {
        case "name-asc":
          return a.productName.localeCompare(b.productName, "ja");
        case "name-desc":
          return b.productName.localeCompare(a.productName, "ja");
        case "price-asc":
          return a.coinRequire - b.coinRequire;
        case "price-desc":
          return b.coinRequire - a.coinRequire;
        default:
          return 0;
      }
    });
    }, [backgrounds, bgSearch, bgSort, hideOwned]);



    // アイコンの絞り込みとソート
    const filteredIcons = useMemo(() => {
  return icons
    .filter((i) => {
      if (hideOwned && i.owned) return false; // ← 追加
      return i.productName
        .toLowerCase()
        .includes(iconSearch.toLowerCase());
    })
    .sort((a, b) => {
      switch (iconSort) {
        case "name-asc":
          return a.productName.localeCompare(b.productName, "ja");
        case "name-desc":
          return b.productName.localeCompare(a.productName, "ja");
        case "price-asc":
          return a.coinRequire - b.coinRequire;
        case "price-desc":
          return b.coinRequire - a.coinRequire;
        default:
          return 0;
      }
    });
    }, [icons, iconSearch, iconSort, hideOwned]);


    const pagedIcons = useMemo(() => {
    const start = (iconPage - 1) * ICON_PAGE_SIZE;
    const end = start + ICON_PAGE_SIZE;
    return filteredIcons.slice(start, end);
    }, [filteredIcons, iconPage]);

    const iconTotalPages = Math.ceil(
    filteredIcons.length / ICON_PAGE_SIZE
    );



    const pagedBackgrounds = useMemo(() => {
    const start = (bgPage - 1) * BG_PAGE_SIZE;
    const end = start + BG_PAGE_SIZE;
    return filteredBackgrounds.slice(start, end);
    }, [filteredBackgrounds, bgPage]);

    const bgTotalPages = Math.ceil(
        filteredBackgrounds.length / BG_PAGE_SIZE
    );




        const renderCard = (p: ShopProduct) => {
            const owned = p.owned;

            const imgSrc =
            p.productType === "icon"
                ? p.imageFilename
                ? `/${p.imageFilename}`
                : "/default.png"
                : p.backgroundFilename
                ? `/${p.backgroundFilename}`
                : "";


            return (
            <button
                key={p.productId}
                type="button"
                onClick={() => openProduct(p)}
                disabled={owned}
                className={[
                "w-full text-left rounded-2xl border bg-white p-3 shadow-sm transition",
                owned ? "opacity-60 cursor-not-allowed" : "hover:shadow-md hover:border-gray-300",
                ].join(" ")}
            >
                <div className="flex gap-3 items-center">
                {/* 画像 */}
                {p.productType === "icon" ? (
                    <img
                    src={imgSrc}
                    alt={p.productName}
                    className="w-16 h-16 rounded-xl object-cover border bg-white"
                    onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/default.png";
                    }}
                    />
                ) : (
                    <div
                    className="w-20 h-14 rounded-xl border bg-gray-50"
                    style={
                        imgSrc
                        ? { backgroundImage: `url(${imgSrc})`, backgroundSize: "cover", backgroundPosition: "center" }
                        : {}
                    }
                    />
                )}

            {/* 名前/価格 */}
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                <div className="font-semibold truncate">{p.productName}</div>
                {owned && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    購入済
                    </span>
                )}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                {p.coinRequire} coin
                </div>
            </div>
            </div>
        </button>
        );
    };

    if (loading) return <div className="p-6">読み込み中…</div>;

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-6">
        <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-center gap-3 mb-5">
            <h1 className="text-xl font-bold">SHOP</h1>
            <div className="ml-auto px-3 py-2 rounded-xl border bg-white shadow-sm text-sm">
                所持コイン：<b>{coin}</b>
            </div>
            {/* 購入済み非表示 */}
            <button
            type="button"
            onClick={() => setHideOwned((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border h-9 px-2 text-sm transition shrink-0
                ${
                hideOwned
                    ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                    : "border-gray-300 bg-white text-gray-700"
                }
            `}
            title="購入済みを非表示"
            >
            <span className="text-xs font-medium">購入済を隠す</span>
            </button>
            <Button variant="secondary" onClick={fetchShop}>
                更新
            </Button>
            </div>

            {errMsg && (
            <div className="mb-4 p-3 rounded-xl border bg-red-50 text-red-700 text-sm">
                {errMsg}
            </div>
            )}

            {/* 左：背景 / 右：アイコン */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="rounded-2xl border bg-white p-4 shadow-sm">
                <h2 className="font-bold mr-2">背景</h2><br />
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                {/* 左側：検索・並び替え */}
                <div className="flex flex-wrap items-center gap-2">
            
                    <input
                    type="text"
                    placeholder="背景名で検索"
                    value={bgSearch}
                    onChange={(e) => setBgSearch(e.target.value)}
                    className="px-3 py-2 text-sm border rounded-lg w-50"
                    />

                    <select
                    value={bgSort}
                    onChange={(e) => setBgSort(e.target.value as BgSortType)}
                    className="px-3 py-2 text-sm border rounded-lg"
                    >
                    <option value="name-asc">名前：昇順</option>
                    <option value="name-desc">名前：降順</option>
                    <option value="price-asc">価格：安い順</option>
                    <option value="price-desc">価格：高い順</option>
                    </select>

                </div>

                {/* 右側：ページ切り替え */}
                <div className="flex items-center gap-2">
                    <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setBgPage((p) => Math.max(1, p - 1))}
                    disabled={bgPage === 1}
                    >
                    前へ
                    </Button>

                    <span className="text-sm text-gray-600">
                    {bgPage} / {bgTotalPages}
                    </span>

                    <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setBgPage((p) => Math.min(bgTotalPages, p + 1))}
                    disabled={bgPage === bgTotalPages}
                    >
                    次へ
                    </Button>
                </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                {pagedBackgrounds.map(renderCard)}

                {filteredBackgrounds.length === 0 && (
                    <div className="text-sm text-gray-500">
                    背景商品がありません
                    </div>
                )}
                </div>
            </section>
            
            <section className="rounded-2xl border bg-white p-4 shadow-sm">
                <h2 className="font-bold mr-2">アイコン</h2><br />
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                {/* 左：タイトル・検索・並び替え */}
                <div className="flex flex-wrap items-center gap-2 mb-3">

                {/* 検索 */}
                <input
                    type="text"
                    placeholder="アイコン名で検索"
                    value={iconSearch}
                    onChange={(e) => setIconSearch(e.target.value)}
                    className="px-3 py-2 text-sm border rounded-lg w-50"
                />

                {/* 並び替え */}
                <select
                    value={iconSort}
                    onChange={(e) =>
                    setIconSort(
                        e.target.value as
                        | "name-asc"
                        | "name-desc"
                        | "price-asc"
                        | "price-desc"
                    )
                    }
                    className="px-3 py-2 text-sm border rounded-lg"
                >
                    <option value="name-asc">名前：昇順</option>
                    <option value="name-desc">名前：降順</option>
                    <option value="price-asc">価格：安い順</option>
                    <option value="price-desc">価格：高い順</option>
                </select>

                {/* ← 前へ */}
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIconPage((p) => Math.max(1, p - 1))}
                    disabled={iconPage === 1}
                >
                    前へ
                </Button>

                {/* ページ表示 */}
                <span className="text-sm text-gray-600">
                    {iconPage} / {iconTotalPages}
                </span>

                {/* 次へ → */}
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIconPage((p) => Math.min(iconTotalPages, p + 1))}
                    disabled={iconPage === iconTotalPages}
                >
                    次へ
                </Button>
                </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                {pagedIcons.map(renderCard)}
                {icons.length === 0 && (
                    <div className="text-sm text-gray-500">
                    アイコン商品がありません
                    </div>
                )}
                </div>


            </section>
            </div>
        </div>

        {/* 購入モーダル */}
        {modalOpen && selected && (
            <div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div
                className="bg-white rounded-2xl shadow-2xl border w-full max-w-lg overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-4 border-b flex items-center justify-between">
                <h3 className="font-bold">購入確認</h3>
                <button
                    className="px-2 py-1 rounded-lg border hover:bg-gray-50"
                    onClick={closeModal}
                >
                    ×
                </button>
                </div>

                <div className="px-5 py-4 space-y-4">
                <div className="flex gap-3 items-center">
                    {selected.productType === "icon" ? (
                    <img
                        src={selected.imageFilename ? `/${selected.imageFilename}` : "/default.png"}
                        alt={selected.productName}
                        className="w-20 h-20 rounded-2xl object-cover border bg-white"
                        onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/default.png";
                        }}
                    />
                    ) : (
                    <div
                        className="w-32 h-20 rounded-2xl border bg-gray-50"
                        style={
                        selected.backgroundFilename
                            ? {
                                backgroundImage: `url(/${selected.backgroundFilename})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                            }
                            : {}
                        }
                    />
                    )}

                    <div className="min-w-0 flex-1">
                    <div className="font-semibold">{selected.productName}</div>
                    <div className="text-sm text-gray-600 mt-1">
                        価格：<b>{selected.coinRequire}</b> coin
                    </div>
                    <div className="text-sm text-gray-600">
                        所持：<b>{coin}</b> coin
                    </div>
                    </div>
                </div>

                {coin < selected.coinRequire && (
                    <div className="text-sm p-3 rounded-xl border bg-amber-50 text-amber-800">
                    コインが足りません。
                    </div>
                )}
                </div>

                <div className="px-5 py-4 border-t flex justify-end gap-2">
                <Button variant="secondary" onClick={closeModal} disabled={buying}>
                    キャンセル
                </Button>
                <Button
                    onClick={buySelected}
                    disabled={buying || coin < selected.coinRequire}
                >
                    {buying ? "購入中…" : "購入する"}
                </Button>
                </div>
            </div>
            </div>
        )}
        </div>
    );
}