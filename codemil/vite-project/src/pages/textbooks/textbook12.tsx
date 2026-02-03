import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook12() {
    const lesson: Lesson = {
        id: 12,
        title: "第5章-12 多次元配列（表・マス目のかたち）",
        intro: (
        <ul className="list-disc pl-5 space-y-1">
            <li>配列の中に配列を入れて、<b>表（行×列）</b>のように扱えると分かる</li>
            <li><b>場所は2つ</b>（行・列）で指定することを覚える</li>
            <li>ぜんぶを見るときは<b>二重のくり返し</b>（外：行／内：列）を使う</li>
        </ul>
        ),
        sections: [
        {
            h: "12-1 多次元配列ってなに？",
            body: (
            <>
                <p>
                <b>配列の中に配列</b>を入れたものです。ノートの<strong>マス目</strong>や<strong>表</strong>のように、
                たて（行）とよこ（列）で場所を決めます。
                </p>
                <div className="mt-2 space-y-2">
                <div>
                    <InlineBlock variant="list" textColor="text-white" title="配列を作る" stack={true}>
                    <span>以下を使ってリストを作成： <InlineSocket /></span>
                    <span>　　　　　　　　　　　 <InlineSocket /></span>
                    </InlineBlock>
                    <div className="text-sm text-gray-600 mt-1">
                    例：行（1行ぶん）をまず作ります。{`[1, 2, 3]`} や {`[4, 5, 6]`} など。
                    </div>
                </div>
                <div>
                    <InlineBlock variant="list" textColor="text-white" title="配列の中に配列" stack={true}>
                    <span>以下を使ってリストを作成： </span>
                    <InlineBlock variant="list" textColor="text-white" title="配列を作る" stack={true}>
                    <span>以下を使ってリストを作成： <InlineSocket /></span>
                    <span>　　　　　　　　　　　 <InlineSocket /></span>
                    </InlineBlock>
                    <InlineBlock variant="list" textColor="text-white" title="配列を作る" stack={true}>
                    <span>以下を使ってリストを作成： <InlineSocket /></span>
                    <span>　　　　　　　　　　　 <InlineSocket /></span>
                    </InlineBlock>
                    </InlineBlock>
                    <div className="text-sm text-gray-600 mt-1">
                    これで <code>[[1,2,3], [4,5,6]]</code> のように「2行×3列」の形になります。
                    </div>
                </div>
                </div>
            </>
            ),
        },
        {
            h: "12-2 場所のよみ方（行・列）",
            body: (
            <>
                <ul className="list-disc pl-5 space-y-1">
                <li>場所は <b>1番から</b> はじまります（行も列も 1,2,3…）。</li>
                <li>
                    読むときは
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">
                    リスト <InlineSocket /> 取得 <b>#</b> <InlineSocket />
                    </InlineBlock>
                    を<b>2回</b>使うイメージ（先に行、つぎに列）。
                </li>
                <li>
                    書きかえるときは
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">
                    リスト <InlineSocket /> セット <b>#</b> <InlineSocket /> 値：<InlineSocket />
                    </InlineBlock>
                    で、まず行の配列を取り、さらにその中の列をセットします。
                </li>
                </ul>
                <div className="text-sm text-gray-600 mt-2">
                例：<code>matrix</code> の 1行2列（2行目・3列目）なら「行：<code>1</code>、列：<code>2</code>」です。
                </div>
            </>
            ),
        },
        {
            h: "12-3 例：3×3 の合計（ぜんぶ足す）",
            body: (
            <>
                <ol className="list-decimal pl-5 space-y-1">
                <li>
                    行を作る：
                    <InlineBlock variant="list" textColor="text-white" className="ml-1">
                    以下を使ってリストを作成： <InlineBlock variant="math" className="mx-1">1</InlineBlock>{" "}
                    <InlineBlock variant="math" className="mx-1">2</InlineBlock>{" "}
                    <InlineBlock variant="math" className="mx-1">3</InlineBlock>
                    </InlineBlock>
                    <span className="text-sm text-gray-700 ml-2">（同じ形で 2行目・3行目も作る）</span>
                </li>
                <li>
                    表を作る（配列の中に配列）：
                    <InlineBlock variant="list" textColor="text-white" className="ml-1">
                    以下を使ってリストを作成：{" "}
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">…1行目…</InlineBlock>{" "}
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">…2行目…</InlineBlock>{" "}
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">…3行目…</InlineBlock>
                    </InlineBlock>
                </li>
                <li>
                    合計用の入れもの：
                    <InlineBlock className="!bg-[#FFB572] ml-1">
                    <b>sum</b> に 0 をセット
                    </InlineBlock>
                </li>
                <li>
                    外側（行）を回す：
                    <InlineBlock variant="loop" textColor="text-white" className="ml-1">
                    <b>r</b> を <InlineBlock variant="math" className="mx-1">0</InlineBlock> から{" "}
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">
                        <InlineSocket /> の長さ
                    </InlineBlock>{" "}
                    まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                    </InlineBlock>
                </li>
                <li>
                    内側（列）を回す：
                    <InlineBlock variant="loop" textColor="text-white" className="ml-1">
                    <b>c</b> を <InlineBlock variant="math" className="mx-1">0</InlineBlock> から{" "}
                    <InlineBlock variant="list" textColor="text-white" className="mx-1">
                        {/* 行 r の配列の長さ */}
                        リスト <InlineSocket /> 取得 <b>#</b> <InlineSocket />
                    </InlineBlock>{" "}
                    の長さ まで <InlineBlock variant="math" className="mx-1">1</InlineBlock> ずつカウントする
                    </InlineBlock>
                </li>
                <li>
                    ぜんぶ足す：
                    <InlineBlock className="!bg-[#FFB572] ml-1">
                    <b>sum</b> に{" "}
                    <InlineBlock variant="math" className="mx-1">
                        <InlineSocket /> +{" "}
                        <InlineBlock variant="list" textColor="text-white" className="mx-1">
                        {/* matrix[r][c] のイメージ */}
                        リスト{" "}
                        <InlineBlock variant="list" textColor="text-white" className="mx-1">
                            リスト <InlineSocket /> 取得 <b>#</b> <InlineSocket />
                        </InlineBlock>{" "}
                        取得 <b>#</b> <InlineSocket />
                        </InlineBlock>
                    </InlineBlock>{" "}
                    をセット
                    </InlineBlock>
                </li>
                <li className="flex items-center">
                    結果を表示：
                    <InlineBlock className="ml-2" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                    <span className="ml-2 text-sm text-gray-700">（<code>sum</code>）</span>
                </li>
                </ol>
                <p className="text-xs text-gray-600 mt-2">
                コツ：まず<b>行</b>の長さを回し、その中で<b>列</b>の長さを回します（内側の長さは行によって違うこともあります）。
                </p>
            </>
            ),
        },
        {
            h: "12-4 例：よこに読む／たてに読む",
            body: (
            <>
                <p>表示の順番を決めるだけで、よこ（行ごと）・たて（列ごと）に読み方を変えられます。</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                <li>
                    よこ：外側 <b>行 r</b>、内側 <b>列 c</b> →
                    <InlineBlock className="ml-1" textColor="text-white">
                    <InlineSocket /> <span className="font-bold">を表示</span>
                    </InlineBlock>
                </li>
                <li>
                    たて：外側 <b>列 c</b>、内側 <b>行 r</b>（列の長さに注意）
                </li>
                </ul>
            </>
            ),
        },
        {
            h: "12-5 よくあるつまずき",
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
                    <td className="border px-2 py-1">場所をまちがえる</td>
                    <td className="border px-2 py-1">行と列の順番を逆にしている</td>
                    <td className="border px-2 py-1"><b>行 → 列</b> の順で考える（r, cなどの名前も役立つ）</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">最後でエラーになる</td>
                    <td className="border px-2 py-1">長さそのものまで回している</td>
                    <td className="border px-2 py-1">0 〜 <code>長さ−1</code> まで回す（行の長さ／列の長さ）</td>
                </tr>
                <tr>
                    <td className="border px-2 py-1">列の長さが行で違う</td>
                    <td className="border px-2 py-1">ぎざぎざ配列（ジャグ配列）</td>
                    <td className="border px-2 py-1">内側は毎回その行の <code>長さ</code> を取り直す</td>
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
        nextMode="list"  // 多次元配列は章終わり → 一覧へ戻る
        />
    );
}