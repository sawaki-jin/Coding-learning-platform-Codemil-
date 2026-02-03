import TextbookLayout, { Lesson } from "../../components/TextbookLayout";
import { InlineBlock, InlineSocket } from "../../components/InlineBlock";

export default function Textbook2() {
  const lesson: Lesson = {
    id: 2,
    title: "第1章-2 入出力（はじめての受け取り・見せ方）",
    intro: (
      <ul className="list-disc pl-5 space-y-1">
        <li><b>入力</b>＝データを受け取る方法を知る</li>
        <li><b>出力</b>＝結果を見せる方法を知る</li>
        <li>入力 → 計算 → 出力 の流れを覚える</li>
      </ul>
    ),
    sections: [
      {
        h: "2-1 入力は2つのタイプ",
        body: (
          <>
            <table className="w-full text-sm border mb-3">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border px-2 py-1 w-40">種類</th>
                  <th className="border px-2 py-1">役割</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border px-2 py-1">ユーザー入力</td>
                  <td className="border px-2 py-1">人が直接、値を入れる。</td>
                </tr>
                <tr>
                  <td className="border px-2 py-1">問題(DB)入力</td>
                  <td className="border px-2 py-1">問題側の値を受け取る。</td>
                </tr>
              </tbody>
            </table>

            {/* 本文中の“見た目だけのブロック” */}
            <p className="text-sm">
              ユーザー入力は、数値ならけいさんカテゴリーのブロック
              {' '}
              <InlineBlock variant="math" title="値を入力する（text_prompt）">
                0
              </InlineBlock>
              {' '}
              を使うと、ユーザーから数値を受け取れます。
            </p>
            <p className="text-sm">
              文字型ならことばカテゴリーのブロック
              {' '}
              <InlineBlock variant="text" title="文字を入力する（text_prompt）">
                ""
              </InlineBlock>
              {' '}
              を使うと、ユーザーから文字を受け取れます。
            </p>
            <p className="text-sm">
              DB入力は、ことばカテゴリーのブロック
              {' '}
              <InlineBlock
                className="!bg-[#5AA486] rounded-full font-bold"
                textColor="text-white"
                title="値を取得する（text_db_input）"
              >
                値を取得する
              </InlineBlock>
              {' '}
              を使うと、問題から値を受け取れます。
            </p>
          </>
        ),
      },
      {
        h: "2-2 出力（結果を見せる）",
        body: (
          <>
            <ul className="list-disc pl-5 space-y-1 mb-2">
              <li>
                文字を出す：
                <code className="bg-gray-100 px-1">"こんにちは"</code>
                {' '}→{' '}
                <InlineBlock title="表示する（text_print）">
                  <InlineSocket /> <span className="font-bold text-white">を表示</span>
                </InlineBlock>
              </li>
              <li>
                数を出す：
                <code className="bg-gray-100 px-1">1 + 2</code>
                {' '}→{' '}
                <InlineBlock title="表示する（text_print）">
                  <InlineSocket /> <span className="font-bold text-white">を表示</span>
                </InlineBlock>
                （計算結果）
              </li>
            </ul>
            <p className="text-xs text-gray-600">
              左の丸い部分（<InlineSocket />）に、文字や数のブロックを差しこむイメージです（本文上の見た目だけ。右のビジュアルエディタで実際に組み立てます）。
            </p>
          </>
        ),
      },
      {
        h: "2-3 例：2つの数の和",
        body: (
          <>
            <ol className="list-decimal pl-5 space-y-1 mb-2">
              <li>
                入力ブロックを2つ置く（ユーザー or 問題）。DB入力なら
                {' '}
                <InlineBlock
                  className="!bg-[#5AA486] rounded-full font-bold"
                  textColor="text-white"
                  title="値を取得する（text_db_input）"
                >
                  値を取得する
                </InlineBlock>
                。
              </li>
              <li>
                足し算ブロック
                {' '}
                <InlineBlock variant="math" title="けいさん（＋）">
                  <InlineSocket /> + <InlineSocket />
                </InlineBlock>
                {' '}
                に左右を差し込む
              </li>
              <li>
                結果を
                {' '}
                <InlineBlock title="表示する（text_print）">
                  <InlineSocket /> <span className="font-bold text-white">を表示</span>
                </InlineBlock>
                {' '}
                につなぐ → <b>▶ 実行</b>
              </li>
            </ol>
          </>
        ),
      },
      {
        h: "2-4 よくあるつまずき",
        body: (
          <table className="w-full text-sm border">
            <thead>
              <tr className="bg-gray-100">
                <th className="border px-2 py-1 w-44">症状</th>
                <th className="border px-2 py-1">原因</th>
                <th className="border px-2 py-1">ヒント</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border px-2 py-1">数字が足せない</td>
                <td className="border px-2 py-1">文字として扱われている</td>
                <td className="border px-2 py-1">数ブロックを使う／次の「型」で変換を学ぶ</td>
              </tr>
              <tr>
                <td className="border px-2 py-1">何も出ない</td>
                <td className="border px-2 py-1">表示につながっていない</td>
                <td className="border px-2 py-1">配線（つながり）を確認</td>
              </tr>
            </tbody>
          </table>
        ),
      },
    ],
    note: <p>入出力は<b>プログラムの入口と出口</b>です。流れ（入力→計算→出力）を言えるように覚えましょう。</p>,
  };

  return (
    <TextbookLayout
      lesson={lesson}
      showPrev={true}
      nextMode="next" // 2は次へ
    />
  );
}