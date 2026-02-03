import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook9() {
    const lesson: Lesson = {
        id: 9,
        title: "第4章-9 for（回数が決まったくり返し）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>for</b> は「回数が分かっているくり返し」に向いていると説明できる</li>
            <li>2種類の for を見分けられる（<b>回数で</b>くり返す／<b>数を数えながら</b>くり返す）</li>
            <li>はじめ・つづける条件・ふやし方の3つが大切だと分かる</li>
        </ul>
        ),
        sections: [
        {
            h: "9-1 どのブロックが for？（2種類あります）",
            body: (
            <>
                <p>「くりかえし」カテゴリの <b>上から1番目</b> と <b>3番目</b> が for に当たります。</p>
                <div className="mt-2 space-y-2">
                <div>
                    <InlineBlock variant="loop" textColor="text-white" title="回数でくり返す（repeat N times）">
                    <InlineSocket /> 回繰り返す
                    </InlineBlock>
                    <div className="text-sm text-gray-600 mt-1">決まった回数だけ同じ処理を行うときに使います。</div>
                </div>
                <div>
                    <InlineBlock variant="loop" textColor="text-white" title="数を数えながらくり返す（for i from a to b step s）">
                    <b>i</b> を <InlineSocket /> から <InlineSocket /> まで <InlineSocket /> ずつカウントする
                    </InlineBlock>
                    <div className="text-sm text-gray-600 mt-1">数え上げ用の変数（ここでは <code>i</code>）が動きます。</div>
                </div>
                </div>
            </>
            ),
        },
        {
            h: "9-2 回数でくり返す（上から1番目）",
            body: (
            <>
                <p>「<b>◯回繰り返す</b>」は、回数だけ決まっていればOK。回数ぶん、同じ処理を繰り返します。</p>
                <ol className="list-decimal pl-5 space-y-1 mt-2">
                <li>
                    回数を入れる：
                    <InlineBlock variant="math" className="ml-1">5</InlineBlock>
                    を
                    <InlineBlock variant="loop" textColor="text-white" className="ml-1">
                    <InlineSocket /> 回繰り返す
                    </InlineBlock>
                    の丸に差し込む
                </li>
                <li className="flex items-center">
                    中でやること：
                    <InlineBlock className="ml-2" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（毎回 “こんにちは” を表示 など）</span>
                </li>
                </ol>
                <p className="text-sm text-gray-600 mt-1">カウンター（<code>i</code> 等）は自動では使えません。回数だけの単純な繰り返しに向いています。</p>
            </>
            ),
        },
        {
            h: "9-3 数を数えながらくり返す（上から3番目）",
            body: (
            <>
                <p>「<b>i を a から b まで s ずつカウントする</b>」は、<b>はじめ・条件・更新</b>の3つが1か所にまとまっています。</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                <li><b>はじめ</b>：<code>i</code> の最初の値（例：<InlineBlock variant="math">1</InlineBlock>）</li>
                <li><b>条件</b>：<code>i</code> がどこまで（例：<InlineBlock variant="math">9</InlineBlock> まで）</li>
                <li><b>更新</b>：毎回どれだけ動かす（例：<InlineBlock variant="math">1</InlineBlock> ずつ）</li>
                </ul>
                <div className="mt-2">
                <InlineBlock variant="loop" textColor="text-white">
                    <b>i</b> を <InlineBlock variant="math" className="mx-1">1</InlineBlock> から <InlineBlock variant="math" className="mx-1">9</InlineBlock> まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                </InlineBlock>
                </div>
                <p className="text-sm text-gray-600 mt-2">このくりかえししの中では、<code>i</code> の値をそのまま使えます。</p>
                <p className="text-sm text-gray-600 mt-2">くりかえしの中で<code>i</code>の値を使う必要がある場合は３つ目のくりかえしを。使う必要がない場合は１つ目のくりかえしを使用しましょう。</p>
            </>
            ),
        },
        {
            h: "9-4 例：九九の一だん（2 の段の表示）",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>数 <b>n</b> を決める（例：<InlineBlock variant="math">2</InlineBlock>）</li>
                <li>
                    <InlineBlock variant="loop" textColor="text-white" className="mt-1">
                    <b>i</b> を <InlineBlock variant="math" className="mx-1">1</InlineBlock> から <InlineBlock variant="math" className="mx-1">9</InlineBlock> まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                    </InlineBlock>
                </li>
                <li>
                    毎回
                    <InlineBlock variant="math" className="mx-1">
                    <InlineSocket /> × <InlineSocket />
                    </InlineBlock>
                    をつくって
                    <InlineBlock className="ml-1" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（左に <code>n</code>、右に <code>i</code>）</span>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">「くり返しの中で <code>i</code> を使う」がポイントです。</p>
            </>
            ),
        },
        {
            h: "9-5 while とのちがい",
            body: (
            <>
                <table className="w-full text-sm border">
                <thead>
                    <tr className="bg-gray-100">
                    <th className="border px-2 py-1 w-40">ブロック</th>
                    <th className="border px-2 py-1">得意な場面</th>
                    <th className="border px-2 py-1">注意点</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                    <td className="border px-2 py-1">
                        <InlineBlock variant="loop" textColor="text-white">◯ 回繰り返す</InlineBlock><br/>
                        <InlineBlock variant="loop" textColor="text-white" className="mt-1"><b>i</b> を … ずつカウント</InlineBlock>
                    </td>
                    <td className="border px-2 py-1">回数が分かっている／数え上げたい</td>
                    <td className="border px-2 py-1">条件と更新が一体なので分かりやすい</td>
                    </tr>
                    <tr>
                    <td className="border px-2 py-1">
                        <InlineBlock variant="loop" textColor="text-white">繰り返す：続ける条件 <InlineSocket /></InlineBlock>
                    </td>
                    <td className="border px-2 py-1">「いつまで？」が条件で決まるとき</td>
                    <td className="border px-2 py-1">更新（+1 等）を忘れると止まらない</td>
                    </tr>
                </tbody>
                </table>
            </>
            ),
        },
        {
            h: "9-6 よくあるつまずき",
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
                    <td className="border px-2 py-1">2番目の for で回数が合わない</td>
                    <td className="border px-2 py-1">開始・終了・増やし方の設定ミス</td>
                    <td className="border px-2 py-1">「はじめ／まで／ずつ」を落ち着いて確認</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">毎回同じものしか出ない</td>
                    <td className="border px-2 py-1">中で <code>i</code> を使っていない</td>
                    <td className="border px-2 py-1">式や表示に <code>i</code> を入れて変化させる</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">無限ループになった</td>
                    <td className="border px-2 py-1">while と混同／更新忘れ</td>
                    <td className="border px-2 py-1">回数が決まっているなら for を使う</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<b>覚えるページ</b>です。右の<strong>ビジュアルエディタ</strong>で形を確認し、練習は<b>ドリル</b>で行いましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="next"  // for は章終わりではない → 次へ（次は break）
        />
    );
}