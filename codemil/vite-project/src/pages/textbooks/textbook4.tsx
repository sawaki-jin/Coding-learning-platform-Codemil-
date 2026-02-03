import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook4() {
    const lesson: Lesson = {
        id: 4,
        title: "第2章-4 変数（いれもの：名前をつけて値をしまう）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>変数＝入れもの</b>に、値を入れる・取り出す・入れ直すが言える</li>
            <li>名前のつけ方（意味が伝わる名前）と、使う順番を理解する</li>
            <li>「いれもの」（オレンジ色）ブロックの役割を見分けられる</li>
        </ul>
        ),
        sections: [
        {
            h: "4-1 変数ってなに？（入れもののイメージ）",
            body: (
            <>
                <p>
                変数は、値をしまっておける<strong>名前つきの入れもの</strong>です。あとで名前を呼ぶと中身が取り出せます。
                </p>
                <p className="mt-2">
                ビジュアルエディタでは、オレンジ色の
                <code className="bg-gray-100 px-1 ml-1">いれもの</code>カテゴリにあります。
                </p>
            </>
            ),
        },
        {
            h: "4-2 4つの基本動作（だいじ！）",
            body: (
            <ol className="list-decimal pl-5 space-y-2">
                <li>
                <b>作る（宣言）</b>：
                変数の作成・・・
                <span className="text-sm text-gray-600 ml-2">例：変数「count」を作成</span>
                </li>
                <li>
                <b>入れる（代入）</b>：
                <InlineBlock title="入れる" className="!bg-[#FFB572] ml-1">
                    <b>count</b> に <InlineSocket /> をセット
                </InlineBlock>
                <span className="text-sm text-gray-600 ml-2">例：count に 0 を入れる</span>
                </li>
                <li>
                <b>取り出す（参照）</b>：
                <InlineBlock title="取り出す" className="!bg-[#FFB572] ml-1">
                    <b>count</b>
                </InlineBlock>
                <span className="text-sm text-gray-600 ml-2">例：
                    <InlineBlock title="表示する（text_print）" className="ml-2" textColor="text-white">
                    {/* 色が黒色のcountを表示 */}
                    <span className="text-black mr-2"><b>count</b></span>
                    <span className="font-bold">を表示</span>
                    </InlineBlock>
                </span>
                </li>
                <li>
                <b>入れ直す（上書き）</b>：
                <InlineBlock title="上書き" className="!bg-[#FFB572] ml-1">
                    <b>count</b> に <InlineSocket /> をセット
                </InlineBlock>
                <span className="text-sm text-gray-600 ml-2">例：1回ふやしたら count に count + 1 を入れる</span>
                </li>
            </ol>
            ),
        },
        {
            h: "4-3 例：あいさつの文を作って表示",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    名前を入れる：
                    変数<InlineBlock className="!bg-[#FFB572] ml-1" title="変数に入れる">
                    <b>name</b>
                    </InlineBlock>
                    に値を入れる
                    （<InlineBlock variant="text" title="文字列" className="ml-1">“ 太郎 ”</InlineBlock> など）
                </li>
                <li>
                    文をつなぐ（見た目）：
                    <InlineBlock variant="text" title="文字をつなぐ" className="ml-1">
                    テキストを結合して作成  “ こんにちは ”  <InlineBlock className="!bg-[#FFB572] mx-1"><b>name</b></InlineBlock>  “ さん ”
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    表示する：
                    <InlineBlock title="表示する（text_print）" className="ml-2" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">
                実際の組み立ては右の<strong>ビジュアルエディタ</strong>で行います（本文のブロックは見た目の例です）。
                </p>
            </>
            ),
        },
        {
            h: "4-4 例：カウンターで数を数える",
            body: (
            <ol className="list-decimal pl-5 space-y-1">
                <li>
                はじめに
                変数
                <InlineBlock className="!bg-[#FFB572] ml-1" title="初期化">
                    <b>count</b>
                </InlineBlock>
                に 0 を入れる
                <InlineBlock className="!bg-[#FFB572] ml-1" title="上書き">
                    <b>count</b> に <InlineBlock variant="math" className="mx-1">1</InlineBlock> をセット
                </InlineBlock>
                </li>
                <li>
                1を加える
                <InlineBlock className="!bg-[#FFB572] ml-1" title="上書き">
                    <b>count</b> に <InlineBlock variant="math" className="mx-1"><InlineBlock className="!bg-[#FFB572] ml-1" title="加算"><b>count</b></InlineBlock> + 1</InlineBlock> をセット
                </InlineBlock>
                </li>
                <li>
                最後に
                <InlineBlock className="ml-1" title="表示" textColor="text-white">
                    <InlineBlock className="!bg-[#FFB572] mr-2"><b>count</b></InlineBlock>
                    <span className="font-bold">を表示</span>
                </InlineBlock>
                </li>
            </ol>
            ),
        },
        {
            h: "4-5 名前の付け方（迷ったらコレ）",
            body: (
            <ul className="list-disc pl-5 space-y-1">
                <li>中身が分かる名前に：<b>price</b>（値段）, <b>total</b>（合計）, <b>count</b>（回数）</li>
                <li>1文字の名前（a, i など）は短い式だけに使う</li>
                <li>同じ名前を別の意味で使い回さない（まちがいのもと）</li>
            </ul>
            ),
        },
        {
            h: "4-6 よくあるつまずき",
            body: (
            <table className="w-full text-sm border">
                <thead>
                <tr className="bg-gray-100">
                    <th className="border px-2 py-1 w-48">症状</th>
                    <th className="border px-2 py-1">原因</th>
                    <th className="border px-2 py-1">ヒント</th>
                </tr>
                </thead>
                <tbody>
                <tr>
                    <td className="border px-2 py-1">思った値が出ない</td>
                    <td className="border px-2 py-1">どこかで上書きしている</td>
                    <td className="border px-2 py-1">入れた順番を確認／途中で表示して確かめる</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">"5"と 5 が混ざる</td>
                    <td className="border px-2 py-1">文字列と数値がごっちゃ</td>
                    <td className="border px-2 py-1">「型（第1章-3）」を見直し、必要なら数に直す</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">変数名の重複</td>
                    <td className="border px-2 py-1">同じ名前を別の意味で再利用</td>
                    <td className="border px-2 py-1">意味の違うものは別名にする</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<b>覚えるページ</b>です。実際の手ならし（スコア計算・カウンターなど）は<b>ドリル</b>で練習しましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}   // 0以外は「前へ」あり
        nextMode="next"  // 第2章-4は章終わりではない → 次へ
        />
    );
}