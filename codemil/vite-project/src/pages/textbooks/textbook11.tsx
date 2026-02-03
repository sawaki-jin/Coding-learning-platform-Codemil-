import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook11() {
    const lesson: Lesson = {
        id: 11,
        title: "第5章-11 配列（順番つきの箱）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li>配列は<strong>順番に並んだ入れもの</strong>だと説明できる</li>
            <li>場所（インデックス）は<strong>0番から</strong>はじまると覚える</li>
            <li><code>length</code>（長さ）と <b>for</b> での回し方を知る</li>
        </ul>
        ),
        sections: [
        {
            h: "11-1 配列のきほん",
            body: (
            <>
                <p>同じ仲間の値を、ひとまとめにして順番に並べたものが<strong>配列</strong>です。</p>
                <div className="mt-2 space-y-2">
                <div>
                    <InlineBlock variant="list" textColor="text-white" title="配列を作る" stack={true}>
                    <span>以下を使ってリストを作成： <InlineSocket /></span>
                    <span>　　　　　　　　　　　 <InlineSocket /></span>
                    <span>　　　　　　　　　　　 <InlineSocket /></span>
                    </InlineBlock>
                    <p className="text-sm text-gray-600 mt-1">
                    例：{`[2, 5, 7]`} のように、3つの値を並べて1つのリスト（配列）にします。
                    </p>
                </div>
                <div>
                    <InlineBlock variant="list" textColor="text-white" title="長さ（要素の数）">
                    <InlineSocket /> の長さ
                    </InlineBlock>
                    <span className="ml-2 text-sm text-gray-700">配列に入っている数（要素数）。</span>
                </div>
                </div>
                <ul className="list-disc pl-5 space-y-1 mt-3">
                <li>場所（インデックス）は <strong>1番, 2番, 3番...</strong> と数える（最初が1）</li>
                <li>例：{`[10, 20, 30]`} の 1番は <code>10</code>、2番は <code>20</code>、3番は <code>30</code></li>
                </ul>
            </>
            ),
        },
        {
            h: "11-2 取り出し・入れかえ",
            body: (
            <>
                <p>ある場所の中身を読む・書きかえるブロックです。</p>
                <div className="mt-2 space-y-2">
                <div>
                    <InlineBlock variant="list" textColor="text-white" title="取り出し（get）">
                    リスト <InlineSocket /> 取得 <b>#</b> <InlineSocket />
                    </InlineBlock>
                    <span className="ml-2 text-sm text-gray-700">
                    例：1番の値を読む（最初の要素）。
                    </span>
                </div>
                <div>
                    <InlineBlock variant="list" textColor="text-white" title="入れかえ（set）">
                    リスト <InlineSocket /> セット <b>#</b> <InlineSocket /> 値：<InlineSocket />
                    </InlineBlock>
                    <span className="ml-2 text-sm text-gray-700">
                    例：2番の中身を新しい値にする。
                    </span>
                </div>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                「#」には<strong>場所（1からはじまる番号）</strong>を入れます。
                </p>
            </>
            ),
        },
        {
            h: "11-3 例：合計・最大・平均",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    配列を作る：
                    <InlineBlock variant="list" textColor="text-white" className="ml-1">
                    以下を使ってリストを作成： <InlineBlock variant="math" className="mx-1">3</InlineBlock>{" "}
                    <InlineBlock variant="math" className="mx-1">5</InlineBlock>{" "}
                    <InlineBlock variant="math" className="mx-1">7</InlineBlock>
                    </InlineBlock>
                </li>
                <li>
                    合計：
                    変数
                    <InlineBlock className="!bg-[#FFB572] ml-1">
                    <b>sum</b> に 0 をセット
                    </InlineBlock>
                    →
                    <InlineBlock variant="loop" textColor="text-white" className="ml-1">
                    <b>i</b> を <InlineBlock variant="math" className="mx-1">0</InlineBlock> から{" "}
                    <InlineBlock variant="list" textColor="text-white"> <InlineSocket /> の長さ</InlineBlock>{" "}
                    まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                    </InlineBlock>
                    <div className="mt-1">
                    <InlineBlock className="!bg-[#FFB572]">
                        <b>sum</b> に{" "}
                        <InlineBlock variant="math" className="mx-1">
                        <InlineSocket /> +{" "}
                        <InlineBlock variant="list" textColor="text-white" className="mx-1">
                            リスト <InlineSocket /> 取得 <b>#</b> <InlineSocket />
                        </InlineBlock>
                        </InlineBlock>{" "}
                        をセット
                    </InlineBlock>
                    </div>
                </li>
                <li className="mt-1">
                    最大：
                    変数
                    <InlineBlock className="!bg-[#FFB572] ml-1">
                    <b>mx</b> に{" "}
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">
                        リスト <InlineSocket /> 取得 <b>#</b> <InlineBlock variant="math" className="mx-1">0</InlineBlock>
                    </InlineBlock>{" "}
                    をセット
                    </InlineBlock>
                    →
                    <span className="text-sm text-gray-700">毎回 取った値が mx より大きければ mx を入れかえる</span>
                </li>
                <li className="flex items-center mt-1">
                    平均の表示：
                    <InlineBlock className="ml-2" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="ml-2 text-sm text-gray-700">
                    （<code>sum ÷ 長さ</code> を作って差し込む）
                    </span>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">
                ポイント：<code>0 から 長さ−1</code> までを回す。長さそのもの（例：3）まで回すと1つ先まで読みに行ってしまいます。
                </p>
            </>
            ),
        },
        {
            h: "11-4 ぜんぶを見る方法（回し方）",
            body: (
            <>
                <p>配列を一つずつ見る代表的な方法は2つあります。</p>
                <div className="mt-2 space-y-2">
                <div>
                    <b>① i で数えながら</b>
                    <div className="mt-1">
                    <InlineBlock variant="loop" textColor="text-white">
                        <b>i</b> を <InlineBlock variant="math" className="mx-1">0</InlineBlock> から{" "}
                        <InlineBlock variant="list" textColor="text-white"> <InlineSocket /> の長さ</InlineBlock>{" "}
                        まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                    </InlineBlock>
                    </div>
                    <p className="text-sm text-gray-600">「位置（i）」が必要なときに便利。</p>
                </div>
                <div>
                    <b>② 各項目について（場所は自動）</b>
                    <div className="mt-1">
                    <InlineBlock variant="list" textColor="text-white" title="foreach">
                        リスト <InlineSocket /> 取得 <b>#</b> <InlineBlock variant="var" className="mx-1">i</InlineBlock>
                    </InlineBlock>
                    </div>
                    <p className="text-sm text-gray-600">中では「いまの値」を <code>i</code> として使えます（場所は要りません）。</p>
                </div>
                </div>
            </>
            ),
        },
        {
            h: "11-5 よくあるつまずき",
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
                    <td className="border px-2 py-1">最初の要素が読めない</td>
                    <td className="border px-2 py-1">場所が1からだと思っている</td>
                    <td className="border px-2 py-1">最初は<strong>0番</strong>！ 0,1,2… と数える</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">最後でエラー</td>
                    <td className="border px-2 py-1">長さまで回している</td>
                    <td className="border px-2 py-1">0 〜 <code>長さ−1</code> まで回す</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">入れかえたのに変わらない</td>
                    <td className="border px-2 py-1">「取得」と「セット」を混同</td>
                    <td className="border px-2 py-1">読みは「取得」、書きかえは「セット」ブロック</td>
                </tr>
                </tbody>
            </table>
            ),
        },
        ],
        note: (
        <p>
            ここは<strong>覚えるページ</strong>です。右の<strong>ビジュアルエディタ</strong>で形を確認し、練習は<strong>ドリル</strong>で行いましょう。
        </p>
        ),
    };

    return (
        <TextbookLayout
        lesson={lesson}
        showPrev={true}
        nextMode="next"  // 多次元配列（12）へ進む
        />
    );
}