import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook6() {
    const lesson: Lesson = {
        id: 6,
        title: "第3章-6 演算子（くらべる／条件をつなぐ）＋真偽（true/false）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>比較</b>（＝, ≠, &lt;, &gt;, ≤, ≥）で値をくらべられる</li>
            <li><b>論理</b>（かつ／または／〜ではない）で条件を組み合わせられる</li>
            <li>結果は<b>真偽</b>（<code>true</code> / <code>false</code>）になると理解する</li>
        </ul>
        ),
        sections: [
        {
            h: "6-1 真偽（しんぎ）ってなに？",
            body: (
            <>
                <p>
                くらべたり、条件を考えたりすると、答えは <code>true（ほんとう）</code> か <code>false（うそ）</code> のどちらかになります。これが
                <b>真偽の値</b>です。
                </p>
                <div className="mt-2 space-x-2">
                <InlineBlock variant="control" title="true（ほんとう）" className="font-bold" textColor="text-white">
                    true
                </InlineBlock>
                <InlineBlock variant="control" title="false（うそ）" className="font-bold" textColor="text-white">
                    false
                </InlineBlock>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                真偽は、このあと学ぶ <b>if（条件分岐）</b> でとても大切になります（次のページで扱います）。
                </p>
            </>
            ),
        },
        {
            h: "6-2 比較（ひかく）：2つの値をくらべる",
            body: (
            <>
                <p>代表的な比較は次のとおり。結果は <code>true</code> か <code>false</code> です。</p>
                <div className="mt-2 space-x-2">
                <InlineBlock variant="control" title="左が右と等しい？" textColor="text-white">
                    <InlineSocket /> ＝ <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="control" title="左が右と等しくない？" textColor="text-white">
                    <InlineSocket /> ≠ <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="control" title="左が右より小さい？" textColor="text-white">
                    <InlineSocket /> &lt; <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="control" title="左が右より大きい？" textColor="text-white">
                    <InlineSocket /> &gt; <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="control" title="左が右以下？" textColor="text-white">
                    <InlineSocket /> ≤ <InlineSocket />
                </InlineBlock>
                <InlineBlock variant="control" title="左が右以上？" textColor="text-white">
                    <InlineSocket /> ≥ <InlineSocket />
                </InlineBlock>
                </div>
                <ul className="list-disc pl-5 space-y-1 mt-3">
                <li>
                    例：
                    <InlineBlock variant="control" className="ml-1" title="例：3 &lt; 5" textColor="text-white">
                    3 &lt; 5
                    </InlineBlock>
                    {' '}→ <code>true</code>
                </li>
                <li>
                    例：
                    <InlineBlock variant="control" className="ml-1" title='例："5" ＝ 5 は?' textColor="text-white">
                    “ 5 ” ＝ 5
                    </InlineBlock>
                    {' '}→ <span className="text-sm">型が違うと判定が想像と違うことがあります（ビジュアルエディタでは分かりやすいように違う型だと入らないようになっています）。</span>
                </li>
                </ul>
            </>
            ),
        },
        {
            h: "6-3 論理（ろんり）：条件を組み合わせる",
            body: (
            <>
                <p>複数の条件を <b>かつ</b>（AND）・<b>または</b>（OR）・<b>〜ではない</b>（NOT）で組み合わせます。</p>
                <div className="mt-2 space-y-2">
                <div>
                    <InlineBlock variant="control" title="かつ（AND）" textColor="text-white">
                    <InlineSocket /> かつ <InlineSocket />
                    </InlineBlock>
                    <span className="ml-2 text-sm">両方が <code>true</code> のときだけ <code>true</code></span>
                </div>
                <div>
                    <InlineBlock variant="control" title="または（OR）" textColor="text-white">
                    <InlineSocket /> または <InlineSocket />
                    </InlineBlock>
                    <span className="ml-2 text-sm">どちらか一方でも <code>true</code> なら <code>true</code></span>
                </div>
                <div>
                    <InlineBlock variant="control" title="〜ではない（NOT）" textColor="text-white">
                    <InlineSocket />ではない
                    </InlineBlock>
                    <span className="ml-2 text-sm"><code>true</code> と <code>false</code> をひっくり返す</span>
                </div>
                </div>
            </>
            ),
        },
        {
            h: "6-4 例：合格の判定（複数条件）",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    合計が 60 点以上
                    <InlineBlock variant="control" className="ml-1" title="比較" textColor="text-white">
                    <InlineSocket /> ≥ 60
                    </InlineBlock>
                </li>
                <li>
                    かつ、欠席が 3 回以下
                    <InlineBlock variant="control" className="ml-1" title="比較" textColor="text-white">
                    <InlineSocket /> ≤ 3
                    </InlineBlock>
                </li>
                <li>
                    2つを
                    <InlineBlock variant="control" className="ml-1" title="かつ（AND）" textColor="text-white">
                    <InlineSocket /> かつ <InlineSocket />
                    </InlineBlock>
                    でつなぐ（両方満たしたら <code>true</code>）
                </li>
                <li className="flex items-center">
                    結果を
                    <InlineBlock className="ml-2" textColor="text-white" title="表示する（text_print）">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">
                「先にどっちを判定する？」は、内側のブロック（入れ子）で表します。
                </p>
            </>
            ),
        },
        {
            h: "6-5 優先順位とコツ（入れ子で表そう）",
            body: (
            <>
                <ul className="list-disc pl-5 space-y-1">
                <li><b>〜ではない（NOT）</b> の先に格納。 次に<b>かつ（AND）</b>、最後に <b>または（OR）</b> と考える</li>
                <li>読みやすさ重視：長くなるときは条件を分け、途中で表示して確かめる</li>
                </ul>
                <div className="text-sm text-gray-600 mt-2">
                例：
                <InlineBlock variant="control" className="ml-1" title="ネスト例" textColor="text-white">
                    <InlineBlock variant="control" className="mx-1" textColor="text-white">
                    <InlineBlock variant="control" className="mx-1" textColor="text-white">
                    <InlineSocket /> かつ <InlineSocket />
                    </InlineBlock>
                    または <InlineSocket />
                    </InlineBlock>
                    ではない
                </InlineBlock>
                （先に「かつ」を作ってから「〜ではない」、そのあと「または」）
                </div>
            </>
            ),
        },
        {
            h: "6-6 よくあるつまずき",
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
                    <td className="border px-2 py-1">「56歳以上」判定がうまくいかない</td>
                    <td className="border px-2 py-1">“ 56 ” と 56 が混ざっている</td>
                    <td className="border px-2 py-1">型（第1章-3）をそろえる。数値でくらべる</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">かつ／または がごちゃごちゃ</td>
                    <td className="border px-2 py-1">先にどれを評価するか不明確</td>
                    <td className="border px-2 py-1">途中で表示して確認</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">「〜ではない」の向きが分からない</td>
                    <td className="border px-2 py-1">どの条件をひっくり返すか曖昧</td>
                    <td className="border px-2 py-1">ひっくり返したい条件を<b>一つの塊</b>にしてから「〜ではない」を置く</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<b>覚えるページ</b>です。判定づくりの練習は右の<strong>ビジュアルエディタ</strong>で形を確認し、手を動かすのは<b>ドリル</b>で行いましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="next"  // 6は章終わりではない → 次へ（以降1つずつIDが前倒し、最終は14）
        />
    );
}