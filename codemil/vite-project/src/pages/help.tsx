import React, { useMemo, useState } from "react";
import { Search, ShieldCheck, User2, CreditCard, LifeBuoy, BookOpenText, Wrench, MessageSquare, Mail, ExternalLink, ArrowRight, CheckCircle2, XCircle, Star, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

type Article = {
    id: string;
    title: string;
    description: string;
    category: string;
    minutes: number;
    updated: string;
    featured?: boolean;
};

type HelpCenterProps = {
    onSearch?: (query: string) => void;
    className?: string;
};

const CATEGORIES = [
    { key: "account", icon: User2, label: "アカウント" , desc: "登録/ログイン/プロフィール" },
    { key: "billing", icon: CreditCard, label: "支払い" , desc: "請求/領収書/返金" },
    { key: "tech", icon: Wrench, label: "技術的な問題" , desc: "エラー/不具合/動作環境" },
    { key: "security", icon: ShieldCheck, label: "セキュリティ" , desc: "2段階認証/権限/ポリシー" },
    { key: "guide", icon: BookOpenText, label: "使い方ガイド" , desc: "はじめに/ベストプラクティス" },
    { key: "contact", icon: LifeBuoy, label: "お問い合わせ" , desc: "サポートへの連絡" },
] as const;

const ARTICLES: Article[] = [
    { id: "getting-started", title: "はじめてのセットアップ", description: "初期設定から基本操作までを5分で。", category: "guide", minutes: 5, updated: "2025-09-01", featured: true },
    { id: "reset-password", title: "パスワードをリセットする", description: "メール認証を使った再設定の手順。", category: "account", minutes: 3, updated: "2025-08-21" },
    { id: "manage-plan", title: "プランの変更/解約", description: "プラン切替、請求日、返金ポリシーの概要。", category: "billing", minutes: 4, updated: "2025-08-12", featured: true },
    { id: "2fa-setup", title: "二要素認証(2FA)の有効化", description: "Authenticatorアプリでの設定方法。", category: "security", minutes: 6, updated: "2025-07-25" },
    { id: "troubleshooting", title: "よくある不具合の対処集", description: "キャッシュ/拡張機能/ネットワークの切り分け。", category: "tech", minutes: 7, updated: "2025-06-30" },
];

const FAQ = [
    { q: "登録確認メールが届きません", a: "迷惑メールフォルダをご確認ください。ドメイン指定受信を設定の上、再送をお試しください。社内メールの場合は管理者にブロック状況をご確認ください。" },
    { q: "請求書はどこでダウンロードできますか？", a: "[設定] > [請求] から対象期間を選び、PDFをダウンロードできます。法人請求書が必要な場合はサポートまでご連絡ください。" },
    { q: "2段階認証のバックアップコードを失いました", a: "本人確認後に2FAのリセットが可能です。ご登録の身分証明と共にサポートへご連絡ください。" },
    { q: "推奨ブラウザ/環境は？", a: "最新のChrome/Edge/Firefox/Safariを推奨します。CookieとJavaScriptを有効にし、VPN/企業プロキシをご利用の場合はネットワークポリシーをご確認ください。" },
] as const;

export default function Help({ onSearch, className }: HelpCenterProps) {
    const [query, setQuery] = useState("");
    const [feedback, setFeedback] = useState<"yes" | "no" | null>(null);

    const filteredFeatured = useMemo(() => ARTICLES.filter(a => a.featured), []);

    const handleSearch = () => {
        const q = query.trim();
        if (!q) return;
        onSearch?.(q);
    };

    return (
        <main className={"mx-auto max-w-6xl px-4 py-8 " + (className ?? "")}>      
        {/* パンくず */}
        <Breadcrumb className="mb-6">
            <BreadcrumbList>
            <BreadcrumbItem>
                <BreadcrumbLink href="/">ホーム</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
                <BreadcrumbPage>ヘルプセンター</BreadcrumbPage>
            </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>

        {/* ヒーロー/検索 */}
        <section className="rounded-2xl border bg-card p-6 md:p-10 shadow-sm">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
                <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">ヘルプセンター</h1>
                <p className="text-muted-foreground mt-2">わからないことは検索してすぐ解決。ガイド、FAQ、サポートをご用意しています。</p>
            </div>
            <div className="w-full md:w-[420px]">
                <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                    placeholder="キーワードで検索…"
                    className="pl-8"
                    value={query}
                    onChange={(e)=>setQuery(e.target.value)}
                    onKeyDown={(e)=> e.key === 'Enter' && handleSearch()}
                    aria-label="ヘルプ検索"
                    />
                </div>
                <Button onClick={handleSearch} className="shrink-0" aria-label="検索実行">
                    検索
                </Button>
                </div>
                <div className="mt-2 text-xs text-muted-foreground">例: アカウント 2FA / 請求書 / エラー 500 / 使い方</div>
            </div>
            </div>
        </section>

        {/* クイックリンク */}
        <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" className="rounded-full" onClick={()=>onSearch?.("はじめてのセットアップ")}>はじめてのセットアップ</Button>
            <Button variant="secondary" size="sm" className="rounded-full" onClick={()=>onSearch?.("パスワード リセット")}>パスワード</Button>
            <Button variant="secondary" size="sm" className="rounded-full" onClick={()=>onSearch?.("請求書")}>請求書</Button>
            <Button variant="secondary" size="sm" className="rounded-full" onClick={()=>onSearch?.("エラー")}>トラブルシュート</Button>
        </div>

        {/* カテゴリグリッド */}
        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map(({ key, icon: Icon, label, desc }) => (
            <Card key={key} className="hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center gap-3">
                <div className="rounded-2xl border p-2"><Icon className="h-5 w-5" /></div>
                <div>
                    <CardTitle className="text-base">{label}</CardTitle>
                    <CardDescription>{desc}</CardDescription>
                </div>
                </CardHeader>
                <CardFooter className="pt-0">
                <Button variant="ghost" className="gap-1 px-0" asChild>
                    <a href={`/help/category/${key}`}>
                    詳細を見る <ArrowRight className="h-4 w-4" />
                    </a>
                </Button>
                </CardFooter>
            </Card>
            ))}
        </section>

        {/* ピックアップ記事 & FAQ */}
        <section className="mt-12 grid gap-6 lg:grid-cols-2">
            <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                <CardTitle>ピックアップ記事</CardTitle>
                <Badge variant="secondary" className="gap-1"><Star className="h-3 w-3"/>おすすめ</Badge>
                </div>
                <CardDescription>まずはこちらから。基本がまとまっています。</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
                {filteredFeatured.map((a)=> (
                <div key={a.id} className="flex items-start justify-between gap-4 rounded-lg border p-4">
                    <div>
                    <a href={`/help/article/${a.id}`} className="font-medium hover:underline inline-flex items-center gap-1">
                        {a.title} <ExternalLink className="h-4 w-4"/>
                    </a>
                    <p className="text-sm text-muted-foreground mt-1">{a.description}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3"/>{a.minutes}分で読了</span>
                        <span>最終更新 {a.updated}</span>
                    </div>
                    </div>
                    <Badge variant="outline">{labelFromCategory(a.category)}</Badge>
                </div>
                ))}
            </CardContent>
            </Card>

            <Card>
            <CardHeader>
                <CardTitle>よくある質問</CardTitle>
                <CardDescription>最も問い合わせの多い質問への回答です。</CardDescription>
            </CardHeader>
            <CardContent>
                <Accordion type="single" collapsible className="w-full">
                {FAQ.map((item, idx)=> (
                    <AccordionItem key={idx} value={`item-${idx}`}>
                    <AccordionTrigger className="text-left">{item.q}</AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground">{item.a}</AccordionContent>
                    </AccordionItem>
                ))}
                </Accordion>
            </CardContent>
            </Card>
        </section>

        {/* 記事一覧(タブ) */}
        <section className="mt-12">
            <Tabs defaultValue="all" className="w-full">
            <div className="flex items-center justify-between">
                <TabsList>
                <TabsTrigger value="all">すべて</TabsTrigger>
                <TabsTrigger value="guide">使い方ガイド</TabsTrigger>
                <TabsTrigger value="account">アカウント</TabsTrigger>
                <TabsTrigger value="billing">支払い</TabsTrigger>
                <TabsTrigger value="tech">技術</TabsTrigger>
                <TabsTrigger value="security">セキュリティ</TabsTrigger>
                </TabsList>
                <div className="text-sm text-muted-foreground">最終更新: 2025-10-03</div>
            </div>
            <Separator className="my-4" />
            {(["all","guide","account","billing","tech","security"] as const).map(k => (
                <TabsContent key={k} value={k}>
                <div className="grid gap-4 md:grid-cols-2">
                    {ARTICLES.filter(a => k === "all" ? true : a.category === k).map(a => (
                    <Card key={a.id} className="hover:shadow-sm transition-shadow">
                        <CardHeader>
                        <CardTitle className="text-base">
                            <a href={`/help/article/${a.id}`} className="hover:underline inline-flex items-center gap-1">{a.title} <ExternalLink className="h-4 w-4"/></a>
                        </CardTitle>
                        <CardDescription>{a.description}</CardDescription>
                        </CardHeader>
                        <CardFooter className="justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-3">
                            <Badge variant="outline">{labelFromCategory(a.category)}</Badge>
                            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3"/>{a.minutes}分</span>
                        </div>
                        <span>更新: {a.updated}</span>
                        </CardFooter>
                    </Card>
                    ))}
                </div>
                </TabsContent>
            ))}
            </Tabs>
        </section>

        {/* サポート導線 */}
        <section className="mt-12 grid gap-4 md:grid-cols-3">
            <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><MessageSquare className="h-5 w-5"/>チャットで相談</CardTitle>
                <CardDescription>平日 10:00–18:00(JST)</CardDescription>
            </CardHeader>
            <CardFooter>
                <Button className="gap-1" asChild>
                <a href="/contact/chat">今すぐチャット</a>
                </Button>
            </CardFooter>
            </Card>
            <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Mail className="h-5 w-5"/>メールで問い合わせ</CardTitle>
                <CardDescription>24時間受付・通常1営業日で返信</CardDescription>
            </CardHeader>
            <CardFooter>
                <Button variant="outline" className="gap-1" asChild>
                <a href="../../contact">お問い合わせフォーム</a>
                </Button>
            </CardFooter>
            </Card>
            <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><BookOpenText className="h-5 w-5"/>コミュニティ</CardTitle>
                <CardDescription>他のユーザーの知見を検索</CardDescription>
            </CardHeader>
            <CardFooter>
                <Button variant="ghost" className="gap-1" asChild>
                <a href="/community">コミュニティへ</a>
                </Button>
            </CardFooter>
            </Card>
        </section>

        {/* フィードバック */}
        <section className="mt-12 rounded-xl border p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <p className="font-medium">このページは役に立ちましたか？</p>
            <div className="flex items-center gap-2">
                <Button
                variant={feedback === "yes" ? "default" : "secondary"}
                onClick={()=>setFeedback("yes")}
                className="gap-1"
                >
                <CheckCircle2 className="h-4 w-4"/> はい
                </Button>
                <Button
                variant={feedback === "no" ? "destructive" : "secondary"}
                onClick={()=>setFeedback("no")}
                className="gap-1"
                >
                <XCircle className="h-4 w-4"/> いいえ
                </Button>
            </div>
            </div>
            {feedback && (
            <p className="mt-3 text-sm text-muted-foreground">
                {feedback === "yes" ? "ご協力ありがとうございます。より良いヘルプに改善していきます。" : "ご不便をおかけしています。改善のため、具体的な内容をお問い合わせからお知らせください。"}
            </p>
            )}
        </section>

        <footer className="mt-10 text-xs text-muted-foreground">
            <Separator className="mb-4"/>
            <p>© {new Date().getFullYear()} Codemil. ヘルプセンター(ベータ)。コンテンツは予告なく変更される場合があります。</p>
        </footer>
        </main>
    );
}

function labelFromCategory(cat: string) {
    switch (cat) {
        case "account": return "アカウント";
        case "billing": return "支払い";
        case "tech": return "技術";
        case "security": return "セキュリティ";
        case "guide": return "使い方ガイド";
        default: return cat;
    }
}