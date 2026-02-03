import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineHex, InlineSocket } from "../../components/InlineBlock";

export default function Textbook13() {
    const lesson: Lesson = {
        id: 13,
        title: "第6章-13 関数（処理をひとまとめに）",
        intro: (
            <ul className="list-disc pl-5 space-y-1">
                <li>関数は「<b>入力（引数）→ 処理 → 出力（戻り値）</b>」の箱と説明できる</li>
                <li>同じ処理を何度も使うとき、<b>名前をつけてまとめる</b>と便利と分かる</li>
                <li><b>かえす（戻り値あり）</b>／<b>かえさない（戻り値なし）</b>の2パターンを区別できる</li>
            </ul>
        ),
        sections: [
            {
                h: "13-1 なんのために関数？",
                body: (
                    <>
                        <ul className="list-disc pl-5 space-y-1">
                            <li>同じ手順を<b>何回も書かなくてよい</b>（短く・見やすくなる）</li>
                            <li><b>名前</b>で役割が分かるから、読みやすく、直しやすい</li>
                            <li>あとから中身を直しても、<b>呼び出す場所はそのまま</b>でOK</li>
                        </ul>
                    </>
                ),
            },
            {
                h: "13-2 関数の見た目（つくる／よぶ）",
                body: (
                    <>
                        <p>ビジュアルエディタの <b>関数</b>（ピンク）にあります。</p>
                        <div className="mt-2 space-y-2">
                            <div className="flex items-center gap-2">
                                <InlineBlock variant="func" textColor="text-white" title="関数（戻り値なし）を定義">
                                    関数 <b>なまえ</b>
                                </InlineBlock>
                                <span className="text-sm text-gray-700">…この中に<b>やりたい処理</b>を書く</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <InlineBlock variant="func" textColor="text-white" title="関数（戻り値あり）を定義" stack={true}>
                                    <span>関数 <b>なまえ</b></span>
                                    <span> 返す <InlineSocket /></span>
                                </InlineBlock>
                                <span className="text-sm text-gray-700">…この中に<b>やりたい処理</b>を書く</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <InlineBlock variant="func" textColor="text-white" title="関数を呼び出す（引数つきでも可）">
                                    <b>[関数名]</b>
                                </InlineBlock>
                                を呼び出す
                                <span className="text-sm text-gray-700">…作った関数を<b>使う</b></span>
                            </div>
                        </div>
                        <p className="text-sm">
                            入力が必要なときは、関数の定義で<b>引数</b>（ひきすう）を作り、呼び出すときに値を渡します。
                            引数は関数ブロック上部左側の歯車マークから追加出来ます。13-4 パターン②で詳しく説明します。
                        </p>
                    </>
                ),
            },
            {
                h: "13-3 パターン①：かえさない関数（表示だけ など）",
                body: (
                    <>
                        <p>結果をどこかに「<b>返さず</b>」、その場で表示したり、動かしたりする関数です。</p>
                        <div className="mt-2 space-y-2">
                            <div>
                                <b>例１</b>
                                <ol className="list-decimal pl-5 space-y-1 mt-1">
                                    <li className="flex flex-wrap items-center">
                                        <b>[作る]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-1" stack={true}>
                                            <span>関数 <b>あいさつ</b></span>
                                            <span className="font-bold">　　<InlineBlock variant="text"> "こんにちは"を表示</InlineBlock></span>
                                        </InlineBlock>
                                    </li>
                                    <li className="flex flex-wrap items-center">
                                        <b>[使う]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2">
                                            <b>あいさつ</b>
                                        </InlineBlock>
                                        を呼び出す
                                    </li>
                                </ol>
                            </div>
                            <div>
                                <b>例２</b>
                                <ol className="list-decimal pl-5 space-y-1 mt-1">
                                    <li className="flex flex-wrap items-center">
                                        <b>[作る]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        歯車から引数を１つ追加
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-1" stack={true}>
                                            <span>関数 <b>あいさつ</b> 引数：x</span>
                                            <span className="font-bold">　　<InlineBlock variant="text"> <InlineBlock variant="var">x</InlineBlock>を表示</InlineBlock></span>
                                        </InlineBlock>
                                    </li>
                                    <li className="flex flex-wrap items-center">
                                        <b>[使う]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2" stack={true}>
                                            あいさつ 引数：
                                            <span>　　　　x <InlineSocket /></span>
                                        </InlineBlock>
                                        を呼び出す
                                    </li>
                                </ol>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">
                            何も返さないので、式の中には入れず、<b>単独の命令</b>として使います。
                        </p>
                    </>
                ),
            },
            {
                h: "13-4 パターン②：かえす関数（計算して戻す）",
                body: (
                    <>
                        <p>計算した結果を<b>返して</b>、どこかで使ってもらう関数です。</p>
                        <div className="mt-2 space-y-2">
                            <div>
                                <b>例１：合計値関数</b> <code>sum(a, b)</code>
                                <ol className="list-decimal pl-5 space-y-1 mt-1">
                                    {/* [作る] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[作る]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        歯車から引数を２つ追加
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2" stack={true}>
                                            <span>関数 <b>sum</b> 引数：a,b</span>
                                            <span>　　　　　　返す <InlineSocket /></span>
                                        </InlineBlock>
                                    </li>

                                    {/* [中で処理] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[中で処理]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="var" textColor="text-white" className="ml-2" stack={true}>
                                            <span>
                                                合計 に{" "}
                                                <InlineBlock variant="math" textColor="text-white">
                                                    <code>a + b</code>
                                                </InlineBlock>{" "}
                                                をセット
                                            </span>
                                        </InlineBlock>
                                    </li>

                                    {/* [返す] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[返す]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2">
                                            返す <b>sum</b>
                                        </InlineBlock>
                                    </li>

                                    {/* [関数外] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[関数外]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock className="ml-2" textColor="text-white" title="表示する">
                                            <InlineBlock variant="func" textColor="text-white" stack={true}>
                                                sum 引数：
                                                <span>　　　　a <InlineSocket /></span>
                                                <span>　　　　b <InlineSocket /></span>
                                            </InlineBlock>
                                            を表示
                                        </InlineBlock>
                                    </li>
                                </ol>
                            </div>
                            <div>
                                <b>例２</b>：最大値関数 <code>max(a, b)</code>
                                <ol className="list-decimal pl-5 space-y-1 mt-1">
                                    {/* [作る] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[作る]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        歯車から引数を２つ追加
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2" stack={true}>
                                            <span>関数 <b>sum</b> 引数：a,b</span>
                                            <span>　　　　　　返す <InlineSocket /></span>
                                        </InlineBlock>
                                    </li>

                                    {/* [中で処理] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[中で処理]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2" stack={true}>
                                            <span>
                                                もし <InlineHex textColor="text-white" bg="#FF8B94" width={100} point={0.14}>
                                                    <code>a &gt; b</code>
                                                    </InlineHex>
                                                かえす
                                            </span>
                                            <span>
                                                もし <InlineHex textColor="text-white" bg="#FF8B94" width={100} point={0.14}>
                                                    <code>a &lt; b</code>
                                                    </InlineHex>
                                                かえす
                                            </span>
                                        </InlineBlock>
                                    </li>

                                    {/* [返す] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[返す]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock variant="func" textColor="text-white" className="ml-2">
                                            返す <InlineBlock variant="text" textColor="text-white">"同じ値です"</InlineBlock>
                                        </InlineBlock>
                                    </li>

                                    {/* [関数外] */}
                                    <li className="flex flex-wrap items-center">
                                        <b>[関数外]</b>
                                        <span className="basis-full h-0" aria-hidden="true" />
                                        <InlineBlock className="ml-2" textColor="text-white" title="表示する">
                                            <InlineBlock variant="func" textColor="text-white" stack={true}>
                                                max 引数：
                                                <span>　　　　a <InlineSocket /></span>
                                                <span>　　　　b <InlineSocket /></span>
                                            </InlineBlock>
                                            を表示
                                        </InlineBlock>
                                    </li>
                                </ol>
                            </div>
                        </div>
                        <br />
                        <p className="text-sm text-gray-600 mt-2">
                            返すと<b>その時点で関数は終了</b>します。<br />
                            条件付きで返す時は例外的なパターンが起きても対応できるように、最後に必ず<b>返す</b>を置きましょう。
                        </p>
                    </>
                ),
            },
            {
                h: "13-5 引数（ひきすう）と呼び出し",
                body: (
                    <>
                        <ul className="list-disc pl-5 space-y-1">
                            <li>
                                引数は、関数に渡す<b>入力</b>です。定義側で<b>入れものの名前</b>を決め、呼び出し側で<b>実際の値</b>を渡します。
                            </li>
                            <li>
                                例：
                                <InlineBlock variant="func" textColor="text-white" className="mx-1">
                                    関数 <b>足す</b>引数：<b>x</b>, <b>y</b>
                                </InlineBlock>
                                を作っておき、
                                <InlineBlock variant="func" textColor="text-white" className="mx-1">
                                    <b>足す</b>
                                </InlineBlock>
                                を呼び出す側で <code>2</code> と <code>3</code> を渡す → 返ってきた値は <code>5</code>
                            </li>
                            <li>
                                返ってきた値は、さらに計算に使ったり、表示したりできます：
                                <InlineBlock className="ml-1" textColor="text-white">
                                    <InlineSocket /> <span className="font-bold">を表示</span>
                                </InlineBlock>
                            </li>
                        </ul>
                    </>
                ),
            },
            {
                h: "13-6 よくあるつまずき",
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
                                <td className="border px-2 py-1">呼び出しても何も出ない</td>
                                <td className="border px-2 py-1">戻り値なし関数を式の中で使っている</td>
                                <td className="border px-2 py-1">表示したいなら中で<b>を表示</b>、計算に使うなら<b>返す</b>を使う</td>
                            </tr>
                            <tr>
                                <td className="border px-2 py-1">返したのに表示されない</td>
                                <td className="border px-2 py-1">返ってきた値をどこにもつないでいない</td>
                                <td className="border px-2 py-1">呼び出した結果を<b>表示</b>や<b>計算</b>につなぐ</td>
                            </tr>
                            <tr>
                                <td className="border px-2 py-1">引数の順番をまちがえる</td>
                                <td className="border px-2 py-1">定義側と呼び出し側で並びがずれている</td>
                                <td className="border px-2 py-1"><b>名前と順番</b>をそろえる（x, y の順なら、呼び出しも x, y）</td>
                            </tr>
                        </tbody>
                    </table>
                ),
            },
        ],
        note: (
            <p>
                ここは<strong>覚えるページ</strong>です。右の<strong>ビジュアルエディタ</strong>で形を確認し、実践は<strong>ドリル</strong>で練習しましょう。
            </p>
        ),
    };

    return (
        <TextbookLayout
            lesson={lesson}
            showPrev={true}
            nextMode="list" // 次は 14（再帰）だが、一旦無し。 一覧に戻す
        />
    );
}
