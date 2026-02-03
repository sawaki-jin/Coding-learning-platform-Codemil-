import DrillLayout from "@/components/DrillLayout";

export default function Drill9(){
  return (
    <DrillLayout
      drillId={9}
      titleFallback="if文 - 応用➁"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">if文の複数条件について理解しよう</h2>
          <p className="mt-2">
            DBから取ってきた1つ目の値が
            <code className="bg-gray-200 px-1">こんにちは</code>
            と等しいかつ2つ目の値が
            <code className="bg-gray-200 px-1">こんばんは</code>
            と等しい場合に
            <code className="bg-gray-200 px-1">等しいです</code>
            という文字を表示するif文を作成してみよう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            複数の条件を組み合わせるには「めいれい」の
            <code className="bg-gray-200 px-1">かつ</code>
            ブロックを使います。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill9.png"
          alt="Drill9 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、if文の条件を
            <strong>2つ同時に満たしたときだけ</strong>
            処理を実行する、
            「複数条件の AND（かつ）」を使えるかどうかを確認しています。
          </p>
          <p>
            まず、DBから 1つ目と 2つ目の値をそれぞれ受け取り、
            1つ目が
            <code className="bg-gray-200 px-1 ml-1">こんにちは</code>
            と等しいかどうかを比べるブロック、
            2つ目が
            <code className="bg-gray-200 px-1 ml-1">こんばんは</code>
            と等しいかどうかを比べるブロックを作ります。
            それぞれ
            <code className="bg-red-300 px-1 ml-1">=</code>
            の比較ブロックを使って作成します。
          </p>
          <p>
            次に、「めいれい」の
            <code className="bg-red-300 px-1 ml-1">かつ</code>
            ブロックを用意し、
            左側に「1つ目 = こんにちは」、
            右側に「2つ目 = こんばんは」の条件ブロックを入れます。
            これで
            「1つ目の条件も 2つ目の条件も両方 <code className="bg-red-300 px-1 ml-1">true</code> のときだけ、
            全体として <code className="bg-red-300 px-1 ml-1">true</code> になる条件」
            ができあがります。
          </p>
          <p>
            作った
            <code className="bg-red-300 px-1 ml-1">かつ</code>
            ブロック全体を、
            <code className="bg-red-300 px-1 ml-1">もし ~ 実行</code>
            ブロックの「~」の部分にはめ込みます。
            そして「実行」の中に
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックを置き、
            その中に
            <code className="bg-gray-200 px-1 ml-1">等しいです</code>
            という文字を入れます。
          </p>
          <p>
            こうすることで、
            「1つ目の値が こんにちは で、なおかつ 2つ目の値が こんばんは
            のときだけ『等しいです』と表示される」
            if文になります。
            どちらか一方でも条件が満たされない場合は、
            全体が<code className="bg-red-300 px-1 ml-1">false</code>になるので何も表示されません。
          </p>
          <p>
            ポイントは、
            <code className="bg-red-300 px-1 ml-1">かつ</code>
            ブロックの左右に「それぞれ完結した条件ブロック」を入れてから、
            その結果を if に渡していることです。
            条件が増えてきたときは、
            「1つ1つの条件」と「それらをどう組み合わせるか」を
            分けて考えるようにしましょう。
          </p>
        </div>
      }
    />
  );
}