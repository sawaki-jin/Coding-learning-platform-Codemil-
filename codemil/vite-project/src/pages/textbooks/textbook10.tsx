import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook10() {
    const lesson: Lesson = {
        id: 10,
        title: "第4章-10 break（くり返しを途中でやめる）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>break</b> は「いま回している くり返し を<b>すぐに終了</b>する」ブロックだと説明できる</li>
            <li>break は <b>while / for の中</b>でしか使えないと分かる</li>
            <li>入れ子のときは<b>一番内側</b>の くり返しだけ抜けると理解する</li>
        </ul>
        ),
        sections: [
        {
            h: "10-1 どのブロックが break？",
            body: (
            <>
                <p>「くりかえし」カテゴリの一番下付近にある、次のブロックが <b>break</b> です。</p>
                <div className="mt-2">
                <InlineBlock variant="loop" textColor="text-white" title="break（ループから抜け出す）">
                    ループから抜け出す
                </InlineBlock>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                これを実行すると、<b>その場で くり返しが終わり</b>、ループの外の処理へ進みます。
                </p>
            </>
            ),
        },
        {
            h: "10-2 いつ使う？（よくある使い道）",
            body: (
            <ul className="list-disc pl-5 space-y-2">
                <li><b>見つかったら終わり</b>にしたいとき（最初の答えだけでよい検索 など）</li>
                <li>決まった条件になったら、<b>それ以上は不要</b>なとき</li>
            </ul>
            ),
        },
        {
            h: "10-3 例：最初に 3 の倍数を見つけたら止める",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    くり返しを用意：
                    <InlineBlock variant="loop" textColor="text-white" className="ml-1">
                    <b>i</b> を <InlineBlock variant="math" className="mx-1">1</InlineBlock> から <InlineBlock variant="math" className="mx-1">9</InlineBlock> まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                    </InlineBlock>
                </li>
                <li>
                    中で判定：
                    <InlineBlock variant="control" textColor="text-white" className="ml-1" title="比較">
                    <InlineSocket /> が 3 の倍数？
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（「i ÷ 3 の余り 0」などで表現）</span>
                </li>
                <li className="flex items-center">
                    見つかったら表示：
                    <InlineBlock className="ml-2" textColor="text-white" title="表示する（text_print）">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（<code>i</code> を表示）</span>
                </li>
                <li>
                    そして
                    <InlineBlock variant="loop" textColor="text-white" className="ml-1" title="break">
                    ループから抜け出す
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（最初の一つだけで終了）</span>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">
                ポイント：<b>見つけた瞬間に break</b>。こうするとムダに最後まで回さずに済みます。
                </p>
            </>
            ),
        },
        {
            h: "10-4 while の中でも同じ",
            body: (
            <>
                <p>
                <InlineBlock variant="loop" textColor="text-white">繰り返す：続ける条件 <InlineSocket /></InlineBlock>
                の中でも、条件しだいで終わらせたいときに
                <InlineBlock variant="loop" textColor="text-white" className="mx-1">ループから抜け出す</InlineBlock>
                を置けばOKです。
                </p>
                <p className="text-sm text-gray-600 mt-1">
                ただし <b>更新を忘れて止まらない</b>ケース（無限ループ）には注意。break は「条件に関係なく今すぐ終了」なので、設計をよく考えて使いましょう。
                </p>
            </>
            ),
        },
        {
            h: "10-5 入れ子（ネスト）に注意",
            body: (
            <>
                <p>
                くり返しが入れ子のとき、<InlineBlock variant="loop" textColor="text-white">ループから抜け出す</InlineBlock>
                で止まるのは<b>そのブロックを置いた、一番内側のくり返し</b>だけです。
                </p>
                <div className="text-sm text-gray-700 mt-2">
                例：外側（i）、内側（j）の2重ループで、内側に break を置くと「j のループだけ終了」。<br/>
                外側も止めたい場合は、条件設計やフラグ変数を使って外側の判定で抜けるなどの工夫をします。
                </div>
            </>
            ),
        },
        {
            h: "10-6 よくあるつまずき",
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
                    <td className="border px-2 py-1">break を置いても終わらない</td>
                    <td className="border px-2 py-1">くり返しの外に置いている</td>
                    <td className="border px-2 py-1">必ず <b>while / for の中</b>に入れる</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">外側のループも止めたい</td>
                    <td className="border px-2 py-1">break は一番内側だけ終了</td>
                    <td className="border px-2 py-1">外側の条件で判定／フラグ変数で制御</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">本当に break が必要？</td>
                    <td className="border px-2 py-1">条件設計があいまい</td>
                    <td className="border px-2 py-1">まずは「条件で終わる」設計を考え、必要なときだけ break を使う</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<b>覚えるページ</b>です。右の<strong>ビジュアルエディタ</strong>で形を確認し、実践は<b>ドリル</b>で練習しましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="list"  // break は章終わりページ → 一覧へ戻る
        />
    );
}