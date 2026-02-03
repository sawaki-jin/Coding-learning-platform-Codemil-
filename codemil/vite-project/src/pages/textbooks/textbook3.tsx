import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook3() {
    const lesson: Lesson = {
        id: 3,
        title: "第1章-3 型（数値・文字・真偽のちがい）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>型</b>とは「データの種類」のことだと説明できる</li>
            <li><b>数値</b>と<b>文字</b>のちがいを、見分けられる</li>
            <li><b>true/false</b> という値があると知っておく(詳細は後で)</li>
        </ul>
        ),
        sections: [
        {
            h: "3-1 型ってなに？（データのなまえ札）",
            body: (
            <>
                <p>
                コンピュータは、値の種類ごとに扱いかたが変わります。
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                <li>
                    <b>数値</b>：数そのもの（例：
                    <InlineBlock variant="math" title="数ブロック">
                    123
                    </InlineBlock>
                    ）
                </li>
                <li>
                    <b>文字</b>：文字のならび（例：
                    <InlineBlock variant="text" title="文字ブロック">
                    “ こんにちは ”
                    </InlineBlock>
                    ）
                </li>
                <li>
                    <b>真偽</b>：ほんとう/うそ（
                    <code>true</code> / <code>false</code>
                    ）…ここでは軽く紹介だけ
                </li>
                </ul>
            </>
            ),
        },
        {
            h: "3-2 数値（number/integer）",
            body: (
            <>
                <p>
                数そのものです。数値ブロックはけいさんカテゴリーに格納されています。
                </p>
                <p>
                たとえば年齢を表すときは
                <InlineBlock variant="math" title="数ブロック">
                    15
                </InlineBlock>
                と表します。
                </p>
                <p>
                数は<strong>計算</strong>できます。
                </p>
                <p className="mt-2">
                計算のイメージ（本文の見た目）：
                <InlineBlock variant="math" title="足し算イメージ">
                    <InlineSocket /> + <InlineSocket />
                </InlineBlock>
               ，
                <InlineBlock variant="math" title="かけ算イメージ" className="ml-1">
                    <InlineSocket /> × <InlineSocket />
                </InlineBlock>
                </p>
                <p className="text-sm text-gray-600 mt-1">
                例：2 + 3 → 5／ 4 × 5 → 20
                </p>
            </>
            ),
        },
        {
            h: "3-3 文字（string）",
            body: (
            <>
                <p>
                文字のならびです。文字ブロックはことばカテゴリーに格納されています。
                </p>
                <p>
                たとえば名前を表すときは：
                <InlineBlock variant="text" title="文字ブロック">
                    “ 名前 ”
                </InlineBlock>
                と表します。
                </p>
                <p>
                文字は計算せず、そのままつなげます。
                </p>
                <p className="mt-2">
                つなげるイメージ（本文の見た目）：
                <InlineBlock variant="text" title="文字つなぐイメージ">
                    テキストを結合して作成<InlineSocket /><InlineSocket />
                </InlineBlock>
                </p>
                <p className="text-sm text-gray-600 mt-1">
                例：「“太郎” と “さん” をつなぐ」→ “太郎さん”
                </p>
            </>
            ),
        },
        {
            h: "3-4 数値と文字のちがい（ここが大事）",
            body: (
            <>
                <ul className="list-disc pl-5 space-y-2">
                <li>
                    同じ「5」でも、
                    <InlineBlock variant="math" title="数値の5">
                    5
                    </InlineBlock>
                    は<b>数値</b>。
                    <InlineBlock variant="text" title="文字の5">
                    “ 5 ”
                    </InlineBlock>
                    は<b>文字</b>。
                </li>
                <li>
                    数値の「+」は<b>たす</b>、文字の「+」は<b>つなげる</b>。
                </li>
                </ul>
                <div className="mt-2 text-sm">
                <div className="mt-2">
                    例2：数値 + 数値 → たす
                    <div className="mt-1">
                    <InlineBlock variant="math" title="数値の加算">
                        5 + 6 ＝ 11
                    </InlineBlock>
                    </div>
                </div>
                <div className="mb-1">
                    例1：文字 + 文字 → つなぐ
                    <div className="mt-1">
                    <InlineBlock variant="text" title="文字の連結">
                        “ 5 ” + “ 6 ” ＝ “ 56 ”
                    </InlineBlock>
                    </div>
                </div>
                </div>

                { /* 表示が被っているので高さをもっと持たせる */ }
                <p className="text text-gray-600 mt-4">
                <strong>ビジュアルエディタ</strong>では、分かりやすいように四則ブロックには文字が入らないようになっています。テキストのプログラミングを行う際に参考にしてください。
                <br/>
                また、ブロックは色や形で見分けられます。
                <code className="bg-gray-100 px-1 ml-1">けいさん</code>は黄緑色です。
                <code className="bg-gray-100 px-1 ml-1">ことば</code>カテゴリは水色です。
                </p>
            </>
            ),
        },
        {
            h: "3-5 ちょっとだけ：真偽（boolean）",
            body: (
            <>
                <p>
                判定の結果として、<code>true</code>（ほんとう）か <code>false</code>（うそ）になる<b>型</b>です。
                たとえばめいれいカテゴリーの
                <InlineBlock variant="logic" title="比較の例" className="ml-1">
                    <InlineSocket /> = <InlineSocket />
                </InlineBlock>
                や
                <InlineBlock variant="logic" title="比較の例" className="ml-1">
                    <InlineSocket /> &gt; <InlineSocket />
                </InlineBlock>
                のような「くらべる」式は、結果が <code>true/false</code> になります。
                </p>
                <p className="text-sm text-gray-600 mt-1">
                真偽そのものの使い方は、次の章（演算子・if）でくわしく学びます。ここでは「そういう型がある」と知っておけばOK。
                </p>
            </>
            ),
        },
        {
            h: "3-6 よくあるつまずき",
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
                    <td className="border px-2 py-1">5 と "5" のちがいで混乱</td>
                    <td className="border px-2 py-1">数値と文字の区別がついていない</td>
                    <td className="border px-2 py-1">色と形で見分ける／文字は“ ”で囲まれるイメージ</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">足し算が「56」になった</td>
                    <td className="border px-2 py-1">文字どうしの連結になっている</td>
                    <td className="border px-2 py-1">数値ブロックに差し替える（または型をそろえる）</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">比較がうまくいかない</td>
                    <td className="border px-2 py-1">“10” と 2 など、型が混ざっている</td>
                    <td className="border px-2 py-1">型をそろえてからくらべる</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<b>覚えるページ</b>です。右の<strong>ビジュアルエディタ</strong>では、色（ことば＝水色／けいさん＝黄緑）で型の手がかりをつかみ、練習は<b>ドリル</b>で行いましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="list"  // 3は章終わり：一覧へ
        />
    );
}