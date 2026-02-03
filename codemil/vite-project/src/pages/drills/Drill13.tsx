import DrillLayout from "@/components/DrillLayout";

export default function Drill13(){
  return (
    <DrillLayout
      drillId={13}
      titleFallback="配列"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">配列について理解しよう</h2>
          <p className="mt-2">
            DBから取ってきた値を3つ
            <code className="bg-gray-200 px-1">リスト</code>
            ブロックに入れた後、リストの3つ目を表示する処理を作成しよう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">リストは「配列」に入っています。</p>
          <p className="mt-2">
            リストは
            <code className="bg-gray-200 px-1">変数</code>
            の中に入れて使う必要があります。
          </p>
        </>
      }
      hint2={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            リストに値を新しく入れる場合には
            <code className="bg-gray-200 px-1">以下を使ってリストを作成</code>
            ブロックを使い、リストの中身を変更する場合には
            <code className="bg-gray-200 px-1">リスト~セット #~</code>
            ブロックを使います。今回は前者を使います。
          </p>
          <p className="mt-2">
            リストの中身を取り出すには「配列」の
            <code className="bg-gray-200 px-1">リスト~取得 #~</code>
            ブロックで値を指定して使います。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill13.png"
          alt="Drill13 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、「配列」や「リスト」と呼ばれる
            <strong>値を順番に並べてまとめて管理する仕組み</strong>
            を確かめています。
            今回は DB から取ってきた 3 つの値を 1 つのリストに入れ、
            そのうち「3つ目だけ」を取り出して表示するのがゴールです。
          </p>
          <p>
            まず、「配列」の
            <code className="bg-purple-200 px-1">以下を使ってリストを作成</code>
            ブロックを使って、3 つの要素を持つリストを作ります。
            それぞれの枠に DB から取ってきた 3 つの値を入れましょう。
          </p>
          <p>
            作ったリストは、そのままでは使い回しができないので、
            「いれもの」のブロックを使って
            <strong>変数に入れておく</strong>
            必要があります。
            例えば「リストA」などの名前で変数を作り、
            <code className="bg-orange-200 px-1">[リストA] に [リスト作成…] をセット</code>
            のような形にすると、あとから
            <code className="bg-orange-200 px-1">リストA</code>
            という名前でそのリストを参照できるようになります。
          </p>
          <p>
            次に、リストの中から 3 つ目の値だけを取り出します。
            ここで使うのが「配列」の
            <code className="bg-purple-200 px-1">リスト ~ 取得 # ~</code>
            ブロックです。
            リストの部分に
            <code className="bg-orange-200 px-1">リストA</code>
            を入れ、# のところに
            <code className="bg-gray-200 px-1">3</code>
            を入れることで、「リストA の 3 番目の値」を取り出すことができます。
          </p>
          <p>
            最後に、その「リストA の 3 番目の値」を
            <code className="bg-blue-200 px-1">を表示</code>
            ブロックの中に入れてあげれば、
            3 つ目の要素だけが画面に表示されます。
          </p>
          <p>
            ポイントは、
            <strong>
              「値をまとめて 1 つのリストにする」→「変数に入れて名前をつける」→「必要な番号の要素だけを取り出す」
            </strong>
            という流れです。
            配列は「順番付きの箱の並び」と考えるとイメージしやすく、
            今回のように「何番目」を指定して使う場面がたくさん出てきます。
          </p>
        </div>
      }
    />
  );
}