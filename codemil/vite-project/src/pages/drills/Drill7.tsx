import DrillLayout from "@/components/DrillLayout";

export default function Drill7(){
  return (
    <DrillLayout
      drillId={7}
      titleFallback="if文"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">if文について理解しよう</h2>
          <p className="mt-2">
            DBから取ってきた値と
            <code className="bg-gray-200 px-1">こんにちはこどみる</code>
            が等ければ
            <code className="bg-gray-200 px-1">等しいです</code>
            という文字を表示するif文を作成してみよう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            ifは「めいれい」の「もし ~ 実行」ブロックを使います。
          </p>
          <p className="mt-2">
            もし~の内側に
            <code className="bg-gray-200 px-1">を表示</code>
            ブロックを入れます。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill7.png"
          alt="Drill7 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、DBから取ってきた値が
            <code className="bg-gray-200 px-1 ml-1">こんにちはこどみる</code>
            と<strong>等しいときだけ</strong>、
            <code className="bg-gray-200 px-1 ml-1">等しいです</code>
            という文字を表示する
            <code className="bg-red-300 px-1 ml-1">if文（もし〜なら）</code>
            を作れるかどうかを確認しています。
          </p>
          <p>
            まず、「DBから値を取ってくるブロック」と
            <code className="bg-gray-200 px-1 ml-1">こんにちはこどみる</code>
            の文字を、比較演算子
            <code className="bg-red-300 px-1 ml-1">=</code>
            の両側に入れて、
            「DBの値 と こんにちはこどみる が等しいか？」という
            条件ブロック（ひし形）を作ります。
          </p>
          <p>
            次に、その条件ブロックを「めいれい」の
            <code className="bg-red-300 px-1 ml-1">もし ~ 実行</code>
            ブロックの「~」の部分にはめ込みます。
            これで「もし（DBの値が こんにちはこどみる と等しい）なら…」という
            if文の枠組みが完成します。
          </p>
          <p>
            そして、「実行」の内側には
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックを入れ、その中に文字の
            <code className="bg-gray-200 px-1 ml-1">等しいです</code>
            を入れます。
            こうすることで、条件が
            <code className="bg-red-300 px-1 ml-1">true</code>
            のときだけ
            <code className="bg-gray-200 px-1 ml-1">等しいです</code>
            と表示されるようになります。
          </p>
          <p>
            重要なのは、「DBの値をそのまま表示する」のではなく、
            いったん<strong>条件として比較してから</strong>
            結果に応じて表示する、という流れです。
            if文は「条件が成り立ったときだけ実行したい処理」を書くための
            ブロックだということを覚えておきましょう。
          </p>
        </div>
      }
    />
  );
}
