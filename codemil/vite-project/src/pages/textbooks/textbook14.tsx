import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook14() {
    const lesson: Lesson = {
        id: 14,
        title: "第6章-14 再帰（同じやり方を小さくくり返す）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>再帰</b>は「関数が<strong>自分自身をよぶ</strong>」ことだと説明できる</li>
            <li><b>止める合図（終わりの条件）</b>と<b>小さく近づく一歩</b>の2つが大事だと分かる</li>
            <li>ループで書けるものも多いが、再帰は<strong>分割して考える</strong>のに向くと知る</li>
        </ul>
        ),
        sections: [
        {
            h: "14-1 再帰ってなに？",
            body: (
            <>
                <p>
                再帰は、ある問題を「<b>同じ形の もっと小さい問題</b>」に分けて考える方法です。関数が
                <b>自分自身をよび出す</b>のが特徴です。
                </p>
                <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2">
                    <InlineBlock variant="func" textColor="text-white" title="関数（再帰の入れ物）">
                    関数 <b>なまえ</b>
                    </InlineBlock>
                    <span className="text-sm text-gray-700">（中からもう一度 <b>なまえ</b> をよぶ）</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                    <li><b>終わりの条件</b>（小さすぎて もうよばないとき）</li>
                    <li><b>小さく近づく一歩</b>（次は少し小さい問題にする）</li>
                </ul>
                </div>
            </>
            ),
        },
        {
            h: "14-2 2つの約束（これが大事！）",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-2">
                <li>
                    <b>終わりの条件（ベース）</b>：
                    <InlineBlock variant="control" textColor="text-white" className="ml-1">
                    もし <InlineSocket /> なら
                    </InlineBlock>
                    <InlineBlock variant="func" textColor="text-white" className="ml-1">
                    返す <InlineSocket />
                    </InlineBlock>
                    <span className="ml-1 text-sm text-gray-700">（ここで終了）</span>
                </li>
                <li>
                    <b>小さくする（再帰ステップ）</b>：
                    <InlineBlock variant="func" textColor="text-white" className="ml-1">
                    <b>なまえ</b> を呼び出す
                    </InlineBlock>
                    <span className="ml-1 text-sm text-gray-700">（前より小さい値を渡す）</span>
                </li>
                </ol>
            </>
            ),
        },
        {
            h: "14-3 例①：カウントダウン（表示するだけ：戻り値なし）",
            body: (
            <>
                <p>n, n-1, …, 1 の順に表示する例です。</p>
                <ol className="list-decimal pl-5 space-y-1 mt-1">
                <li className="flex items-center">
                    作る：
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    関数 <b>down</b>（引数：<b>n</b>）
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    終わりの条件：
                    <InlineBlock variant="control" textColor="text-white" className="ml-2">
                    もし <InlineBlock variant="control" textColor="text-white" className="mx-1"><InlineSocket /> ≤ 0</InlineBlock> なら
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（0以下なら ここでおしまい）</span>
                </li>
                <li className="flex items-center">
                    表示：
                    <InlineBlock className="ml-2" textColor="text-white" title="表示する">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（いまの <code>n</code>）</span>
                </li>
                <li className="flex items-center">
                    小さくする：
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    <b>down</b> を呼び出す
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（<code>n - 1</code> を渡す）</span>
                </li>
                <li className="flex items-center">
                    使う：
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    <b>down</b> を呼び出す
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（たとえば <code>5</code>）</span>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">毎回 <code>n</code> が1ずつ小さくなり、0で止まります。</p>
            </>
            ),
        },
        {
            h: "14-4 例②：階乗（かいじょう）n!（計算して返す：戻り値あり）",
            body: (
            <>
                <p>階乗は <code>n! = n × (n-1) × … × 1</code>。小さくしていけるので再帰に向いています。</p>
                <ol className="list-decimal pl-5 space-y-1 mt-1">
                <li className="flex items-center">
                    作る：
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    関数 <b>fact</b>（引数：<b>n</b>）
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    終わりの条件：
                    <InlineBlock variant="control" textColor="text-white" className="ml-2">
                    もし <InlineBlock variant="control" textColor="text-white" className="mx-1"><InlineSocket /> ≤ 1</InlineBlock> なら
                    </InlineBlock>
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    返す <InlineBlock variant="math" className="mx-1">1</InlineBlock>
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    再帰ステップ（小さく）：
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    返す{" "}
                    <InlineBlock variant="math" className="mx-1">
                        <InlineSocket /> ×{" "}
                        <InlineBlock variant="func" textColor="text-white" className="mx-1">
                        <b>fact</b> を呼び出す
                        </InlineBlock>
                    </InlineBlock>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（中には <code>n-1</code> を渡す）</span>
                </li>
                <li className="flex items-center">
                    使う：
                    <InlineBlock className="ml-2" textColor="text-white" title="表示する">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">
                    （中に <InlineBlock variant="func" textColor="text-white" className="mx-1"><b>fact</b> を呼び出す</InlineBlock> を入れて
                    <code>5</code> を渡す → <code>120</code>）
                    </span>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">
                ポイント：<code>返す</code> を使うと、その時点で関数は終了します。<b>返す</b>は再帰でもとても大切です。
                </p>
            </>
            ),
        },
        {
            h: "14-5 例③：1〜n の合計（分けて考える）",
            body: (
            <>
                <p>
                合計 <code>sum(n)</code> を「<code>n</code> を足したら、残りは <code>sum(n-1)</code>」と分けて考えます。
                </p>
                <ol className="list-decimal pl-5 space-y-1 mt-1">
                <li>
                    終わりの条件：
                    <InlineBlock variant="control" textColor="text-white" className="ml-1">
                    もし <InlineBlock variant="control" textColor="text-white" className="mx-1"><InlineSocket /> ＝ 0</InlineBlock> なら
                    </InlineBlock>
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    返す <InlineBlock variant="math" className="mx-1">0</InlineBlock>
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    再帰ステップ：
                    <InlineBlock variant="func" textColor="text-white" className="ml-2">
                    返す{" "}
                    <InlineBlock variant="math" className="mx-1">
                        <InlineSocket /> +{" "}
                        <InlineBlock variant="func" textColor="text-white" className="mx-1">
                        <b>sum</b> を呼び出す
                        </InlineBlock>
                    </InlineBlock>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（中には <code>n-1</code>）</span>
                </li>
                </ol>
            </>
            ),
        },
        {
            h: "14-6 ループと再帰、どっちを使う？",
            body: (
            <>
                <ul className="list-disc pl-5 space-y-1">
                <li><b>回数で回す・数え上げる</b>なら、ふつうは <b>for / while</b> が簡単</li>
                <li><b>分割して同じ形にする</b>なら、<b>再帰</b>が考えやすい（木構造・探索 など）</li>
                <li>どちらでも表せるときは、<b>読みやすい方</b>を選ぼう</li>
                </ul>
            </>
            ),
        },
        {
            h: "14-7 よくあるつまずき",
            body: (
            <table className="w-full text-sm border">
                <thead>
                <tr className="bg-gray-100">
                    <th className="border px-2 py-1 w-56">症状</th>
                    <th className="border px-2 py-1">原因</th>
                    <th className="border px-2 py-1">ヒント</th>
                </tr>
                </thead>
                <tbody>
                <tr>
                    <td className="border px-2 py-1">止まらない（ずっと呼び出す）</td>
                    <td className="border px-2 py-1">終わりの条件がない／近づいていない</td>
                    <td className="border px-2 py-1"><b>終わりの条件</b>と<b>小さくする一歩</b>を必ず入れる</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">値が返ってこない</td>
                    <td className="border px-2 py-1">「返す」を使っていない／場所が外</td>
                    <td className="border px-2 py-1"><b>返す</b>は関数の中に置く。条件に合わせて正しい値を返す</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">思った順に表示されない</td>
                    <td className="border px-2 py-1">表示の場所が前後している</td>
                    <td className="border px-2 py-1">「表示 → 再帰」か「再帰 → 表示」かで順番が変わる</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<strong>覚えるページ</strong>です。右の<strong>ビジュアルエディタ</strong>で形を確認し、実践は<strong>ドリル</strong>で行いましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="list"  // 再帰は章終わり → 一覧へ戻る
        />
    );
}