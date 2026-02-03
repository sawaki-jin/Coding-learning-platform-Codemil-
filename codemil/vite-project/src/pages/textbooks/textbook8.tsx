import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook8() {
    const lesson: Lesson = {
        id: 8,
        title: "第4章-8 while（条件つきのくり返し）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li><b>while</b> は「<b>条件が true のあいだ</b>くり返す」ブロックだと説明できる</li>
            <li>くり返しの中では<b>値を変える（更新）</b>ことが大事だと分かる</li>
            <li>更新を忘れると<b>止まらない（無限ループ）</b>ことを知る</li>
        </ul>
        ),
        sections: [
        {
            h: "8-1 どのブロックが while？",
            body: (
            <>
                <p>
                画像の「くりかえし」カテゴリで、<b>上から2番目</b>のブロックが while にあたります。
                </p>
                <div className="mt-2">
                <InlineBlock variant="loop" textColor="text-white" title="while（条件つきのくり返し）">
                    繰り返す：続ける条件 <InlineSocket />
                </InlineBlock>
                <div className="mt-1">
                    <InlineBlock variant="loop" textColor="text-white" title="実行（中身）">
                    実行
                    </InlineBlock>
                </div>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                <InlineSocket /> の場所に入る式（条件）が <code>true</code> のあいだ、下の「実行」をくり返します。
                条件が <code>false</code> になったら止まります。
                </p>
            </>
            ),
        },
        {
            h: "8-2 基本の考え方（4ステップ）",
            body: (
            <ol className="list-decimal pl-5 space-y-1">
                <li>
                <b>はじめの値</b>を用意（例：
                変数
                <InlineBlock className="!bg-[#FFB572] ml-1">
                    <b>i</b> に 1 をセット
                </InlineBlock>
                ）
                </li>
                <li>
                <b>条件</b>を決める（例：
                <InlineBlock variant="control" className="ml-1" textColor="text-white">
                    <InlineSocket /> ≤ 5
                </InlineBlock>
                ）
                </li>
                <li>
                <b>中身</b>を実行（例：
                <InlineBlock className="ml-1" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                </InlineBlock>
                で <code>i</code> を表示）
                </li>
                <li>
                <b>更新</b>をする（例：
                <InlineBlock className="!bg-[#FFB572] ml-1">
                    <b>i</b> に <InlineBlock variant="math" className="mx-1"><InlineBlock variant="var">{`i`}</InlineBlock> + 1</InlineBlock> をセット
                </InlineBlock>
                ）
                </li>
            </ol>
            ),
        },
        {
            h: "8-3 例：1〜N の合計",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    変数
                    <InlineBlock className="!bg-[#FFB572]">
                    <b>sum</b> に 0 をセット
                    </InlineBlock>
                    <InlineBlock className="!bg-[#FFB572] ml-2">
                        <b>i</b> に 1 をセット
                    </InlineBlock>
                </li>
                <li>
                    <InlineBlock variant="loop" textColor="text-white" className="mt-1">
                    繰り返す：続ける条件
                    <InlineBlock variant="control" className="ml-1" textColor="text-white">
                        <InlineSocket /> ≤ <InlineSocket />
                    </InlineBlock>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（左に <code>i</code>、右に <code>N</code>）</span>
                </li>
                <li>
                    実行の中で：
                    <InlineBlock className="!bg-[#FFB572] ml-1">
                        <b>sum</b> に <InlineBlock variant="math" className="mx-1"><InlineBlock variant="var">{`sum`}</InlineBlock> + <InlineBlock variant="var">{`i`}</InlineBlock></InlineBlock> をセット
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（<code>sum</code> に <code>i</code> を足す）</span>
                </li>
                <li>
                    つぎに：
                    <InlineBlock className="!bg-[#FFB572] ml-1">
                        <b>i</b> に <InlineBlock variant="math" className="mx-1"><InlineBlock variant="var">{`i`}</InlineBlock> + 1</InlineBlock> をセット
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    終わったら：
                    <InlineBlock className="ml-2" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="ml-2 text-sm text-gray-700">（<code>sum</code> を表示）</span>
                </li>
                </ol>
                <p className="text text-gray-600 mt-2">
                右の<strong>ビジュアルエディタ</strong>で、実際に「続ける条件」に比較ブロックを差し込み、実行の中で更新しましょう。
                </p>
            </>
            ),
        },
        {
            h: "8-4 無限ループに注意！",
            body: (
            <>
                <p>
                <b>更新</b>を忘れると、条件がずっと <code>true</code> のままになり、止まりません（無限ループ）。
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-1">
                <li>毎回どこかの値が進む（増える／減る）ようにする</li>
                <li>必要に応じて、途中で
                    <InlineBlock className="ml-1" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    して、今どこまで来たか確認する
                </li>
                </ul>
            </>
            ),
        },
        {
            h: "8-5 よくあるつまずき",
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
                    <td className="border px-2 py-1">止まらない（終わらない）</td>
                    <td className="border px-2 py-1">更新していない／条件が変わらない</td>
                    <td className="border px-2 py-1">カウンターを <code>+1</code>、条件に使われる値を変える</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">すぐに終わってしまう</td>
                    <td className="border px-2 py-1">はじめの値と条件の関係がおかしい</td>
                    <td className="border px-2 py-1">初期値・条件・更新の向きをセットで確認（増やすなら ≤ / 減らすなら ≥ など）</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">合計が合わない</td>
                    <td className="border px-2 py-1">更新の順番が逆／別の変数を足している</td>
                    <td className="border px-2 py-1">「先に足す→その後で i をふやす」の順に</td>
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
        nextMode="next"  // while は章終わりではない → 次へ
        />
    );
}