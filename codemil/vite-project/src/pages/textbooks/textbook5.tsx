import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook5() {
    const lesson: Lesson = {
        id: 5,
        title: "第2章-5 四則演算と優先順位（計算の順番）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>四則演算</b>（＋・−・×・÷）の意味をおさえる</li>
            <li><b>優先順位</b>（×・÷が先、＋・−が後）を言える</li>
        </ul>
        ),
        sections: [
        {
            h: "5-1 四則演算（しそくえんざん）のきほん",
            body: (
            <>
                <p>ビジュアルエディタの <code className="bg-gray-100 px-1">けいさん</code>（黄緑）にあるブロックで計算します。</p>
                <div className="mt-2 space-x-2">
                <InlineBlock variant="math" title="たし算">
                    <InlineSocket /> + <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="math" title="ひき算">
                    <InlineSocket /> − <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="math" title="かけ算">
                    <InlineSocket /> × <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="math" title="わり算">
                    <InlineSocket /> ÷ <InlineSocket />
                </InlineBlock>
                </div>
                <p className="text-sm text-gray-600 mt-2">左の丸（<InlineSocket />）に数ブロックを差しこむイメージです。</p>
            </>
            ),
        },
        {
            h: "5-2 優先順位：どれから計算する？",
            body: (
            <>
                <ul className="list-disc pl-5 space-y-1">
                <li><b>× と ÷ が先</b>、そのあとに <b>＋ と −</b></li>
                <li>同じ強さ（例：× と ×、＋ と −）なら、<b>左から右</b>へ順に計算</li>
                </ul>
                <div className="mt-2 text-sm">
                <div className="mb-1">
                    例：<InlineBlock variant="math" title="例1"><span>2 + 3 × 4</span></InlineBlock>
                    {' '}→ 先に <b>3 × 4 = 12</b>、次に <b>2 + 12 = 14</b>
                </div>
                <div>
                    例：<InlineBlock variant="math" title="例2"><span>20 ÷ 5 × 2</span></InlineBlock>
                    {' '}→ 同じ強さなので左から：<b>20 ÷ 5 = 4</b>、<b>4 × 2 = 8</b>
                </div>
                </div>
            </>
            ),
        },
        {
            h: "5-3 出力して確かめる（表示ブロック）",
            body: (
            <>
                <p>できた計算結果は</p>
                <p className="mt-1">
                <InlineBlock title="表示する（text_print）" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                </InlineBlock>
                {' '}で画面に出して、正しいか確認しましょう。
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2 text-sm text-gray-700">
                <li>
                    例：
                    <InlineBlock variant="math" className="ml-1" title="サンプル式">
                    {/* （2 + 3）× 4 を入れ子で表現 */}
                    <InlineBlock variant="math" className="mr-1">
                        <InlineSocket /> + <InlineSocket />
                    </InlineBlock>
                    × <InlineSocket />
                    </InlineBlock>
                    {' '}→{' '}
                    <InlineBlock textColor="text-white" className="ml-1" title="表示">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                </li>
                </ul>
            </>
            ),
        },
        {
            h: "5-5 よくあるつまずき",
            body: (
            <table className="w-full text-sm border">
                <thead>
                <tr className="bg-gray-100">
                    <th className="border px-2 py-1 w-52">症状</th>
                    <th className="border px-2 py-1">原因</th>
                    <th className="border px-2 py-1">ヒント</th>
                </tr>
                </thead>
                <tbody>
                <tr>
                    <td className="border px-2 py-1">結果が「56」になる</td>
                    <td className="border px-2 py-1">数値ではなく<b>文字列</b>になっている</td>
                    <td className="border px-2 py-1">第1章-3「型」を見直し、数ブロックで計算する</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">わり算の端数が気になる</td>
                    <td className="border px-2 py-1">小数の扱いへの理解不足</td>
                    <td className="border px-2 py-1">必要なら <b>四捨五入</b> や 桁数の調整ブロックを使う</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        {
            h: "5-6 まとめ",
            body: (
            <ul className="list-disc pl-5 space-y-1">
                <li><b>×・÷ が先、＋・− は後。</b></li>
                <li>同じ強さは<b>左から右</b>に計算</li>
                <li>文字列と数値はちがう（型に注意）</li>
            </ul>
            ),
        },
        ],
        note: (
        <p>
            ここは<b>覚えるページ</b>です。計算の練習は右の<strong>ビジュアルエディタ</strong>で形を確認し、手を動かすのは<b>ドリル</b>で行いましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="list"  // 第2章の章終わり：一覧へ
        />
    );
}