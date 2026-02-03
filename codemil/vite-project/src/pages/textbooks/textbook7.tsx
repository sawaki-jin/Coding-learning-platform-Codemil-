import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket, InlineHex, InlineHexSocket } from "../../components/InlineBlock";

export default function Textbook7() {
    const lesson: Lesson = {
        id: 7,
        title: "第3章-7 if（条件分岐：もし／それ以外で〜なら／それ以外）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>if</b> は「もし 条件が成り立つなら、この中を実行」と説明できる</li>
            <li>条件は <b>true/false（真偽）</b> を返す式（第3章-6の比較・論理）で作る</li>
            <li><b>もし</b>／<b>それ以外で〜なら</b>／<b>それ以外</b> の3パターンを見分けられる</li>
        </ul>
        ),
        sections: [
        {
            h: "7-1 if の基本：1つの条件だけ",
            body: (
            <>
                <p>
                <b>if</b> は「<b>もし</b> 条件が <code>true</code> なら、その下の処理を<b>実行</b>」という意味です。
                ビジュアルエディタではピンク色（めいれい）にあります。
                </p>
                <div className="mt-2">
                {/* もし ○ なら / 実行 の<見た目（説明用） */}
                <InlineBlock variant="control" textColor="text-white" title="もし（if）" stack={true}>
                    <span>もし <InlineHexSocket /></span>
                    <span>実行</span>
                </InlineBlock>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                条件（<InlineHexSocket /> の場所）には、第3章-6で学んだ
                <b>比較</b>（＝, &lt;, ≥ など）や<b>論理</b>（かつ／または／〜ではない）を組み合わせます。
                </p>
            </>
            ),
        },
        {
            h: "7-2 例：60点以上なら「合格」を表示",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    条件を作る：
                    <InlineBlock variant="control" className="ml-1" textColor="text-white" title="比較">
                    <InlineSocket /> ≥ 60
                    </InlineBlock>
                    （左に点数）
                </li>
                <li className="flex items-center">
                    if に差し込む：
                    <InlineBlock variant="control" className="ml-2" textColor="text-white" title="もし（if）" stack={true}>
                    <span>もし <InlineHex bg="#FF8B94" width={85} point={0.14}><InlineSocket /> ≥ 60</InlineHex></span>
                    <span>実行</span>
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    中で表示する：
                    <InlineBlock variant="control" className="ml-2" textColor="text-white" title="もし（if）" stack={true}>
                    <span>もし <InlineHex bg="#FF8B94" width={85} point={0.14}><InlineSocket /> ≥ 60</InlineHex></span>
                    <span>実行 <InlineBlock variant="text"> "合格"を表示</InlineBlock></span>
                    </InlineBlock>
                </li>
                </ol>
            </>
            ),
        },
        {
            h: "7-3 else（そうでなければ）も付ける",
            body: (
            <>
                <p>
                条件が <code>false</code> のときにやることは、<b>そうでなければ</b>（else）に入れます。
                </p>
                <div className="mt-2 space-y-1">
                <InlineBlock variant="control" textColor="text-white" title="もし〜そうでなければ（if-else）" stack={true}>
                    <span>もし <InlineHex bg="#FF8B94" width={85} point={0.14}><InlineSocket /> ≥ 60</InlineHex></span>
                    <span>実行　　　　<InlineBlock variant="text"> "合格"を表示</InlineBlock></span>
                    <span>そうでなければ<InlineBlock variant="text"> "不合格"を表示</InlineBlock></span>
                </InlineBlock>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                例では「60点以上なら “合格” を表示、<b>それ以外</b>は “不合格” を表示」。の場合が記載されています。
                </p>
            </>
            ),
        },
        {
            h: "7-4 else if（そうでなくもし）で分ける",
            body: (
            <>
                <p>
                条件がいくつもあるときは、<b>そうでなくもし</b>（else if）を追加します。
                </p>
                <div className="mt-2 space-y-1">
                <InlineBlock variant="control" textColor="text-white" title="もし〜そうでなくもし〜そうでなければ（if-else if-else）" stack={true}>
                    <span>もし <InlineHex bg="#FF8B94" width={85} point={0.14}><InlineSocket /> ≥ 80</InlineHex></span>
                    <span>実行　　　　<InlineBlock variant="text"> "たいへんよくできました"を表示</InlineBlock></span>
                    <span>そうでなくもし <InlineHex bg="#FF8B94" width={85} point={0.14}><InlineSocket /> ≥ 60</InlineHex></span>
                    <span>実行　　　　<InlineBlock variant="text"> "よくできました"を表示</InlineBlock></span>
                    <span>そうでなければ<InlineBlock variant="text"> "もう少し"を表示</InlineBlock></span>
                </InlineBlock>
                </div>
                <p className="text text-gray-600 mt-2">
                例では「80点以上なら “たいへんよくできました”、そうでなくもし60点以上なら “よくできました”、 それ以外は “もう少し”」の場合が記載されています。
                <br/>
                <b>そうでなくもし</b>
                「もし」の左側の歯車マークから追加できます。
                </p>
            </>
            ),
        },
        {
            h: "7-5 複合条件：論理（かつ／または／〜ではない）",
            body: (
            <>
                <p>条件が2つ以上なら、第3章-6の論理ブロックを使います。</p>
                <div className="mt-2">
                <InlineBlock variant="control" textColor="text-white" title="もし〜そうでなくもし〜そうでなければ（if-else if-else）" stack={true}>
                    <span>もし <InlineHex className="ml-1" textColor="text-white" width={220} point={0.1}>
                    <InlineSocket /> ≥ 80 かつ <InlineSocket /> = "A"
                    </InlineHex></span>
                    <span>実行　　　　<InlineBlock variant="text"> "合格"を表示</InlineBlock></span>
                    <span>そうでなければ<InlineBlock variant="text"> "不合格"を表示</InlineBlock></span>
                </InlineBlock>
                </div>
            </>
            ),
        },
        {
            h: "7-6 よくあるつまずき",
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
                    <td className="border px-2 py-1">条件に数字が入らない</td>
                    <td className="border px-2 py-1">比較ブロックを使っていない</td>
                    <td className="border px-2 py-1">左に値、右に値を入れて <b>＝ / &lt; / ≥</b> などで比較</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">順番で意図しない判定</td>
                    <td className="border px-2 py-1">論理の入れ子が曖昧</td>
                    <td className="border px-2 py-1">先に判定したい式を<b>内側</b>に作ってから外側へ</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">“60” と 60 が混在</td>
                    <td className="border px-2 py-1">型の混在（文字列と数値）</td>
                    <td className="border px-2 py-1">第1章-3の型を見直し、数値で比較</td>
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
        nextMode="list"  // if は章終わりページ → 一覧へ戻る
        />
    );
}