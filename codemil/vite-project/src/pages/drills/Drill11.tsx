import DrillLayout from "@/components/DrillLayout";

export default function Drill11(){
  return (
    <DrillLayout
      drillId={11}
      titleFallback="繰り返し文 - for"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">
            回数が限られてかつ現在のループ回数が分かる繰り返し文について理解しよう
          </h2>
          <p className="mt-2">
            iを用いてループ回数を表示する処理を作成しよう。
            <br />
            条件は以下の通りである。
          </p>
          <ul className="pl-5 mt-2 space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-black font-bold">①</span>
              <span>1から始めて、3回繰り返す。</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-black font-bold">②</span>
              <span>
                1回のループごとに、
                <code className="bg-gray-200 px-1">
                  [ループ回数]回ループしています。
                </code>
                というメッセージを表示する。
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span>
                例：
                <code className="bg-gray-200 px-1">
                  1回ループしています。
                </code>
              </span>
            </li>
          </ul>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            繰り返し回数が分かる回数指定する繰り返しは「くりかえし」の
            <code className="bg-gray-200 px-1">
              iを~から~まで~ずつカウントする
            </code>
            ブロックを使います。
          </p>
          <p className="mt-2">
            <code className="bg-gray-200 px-1">i</code>
            は変数扱いとして「いれもの」に入っています。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill11.png"
          alt="Drill11 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、「回数が決まっている繰り返し」と
            「今何回目のループなのか」を両方意識して、
            <strong>for 文の基本的な使い方</strong>
            を確認します。
          </p>
          <p>
            まず、「くりかえし」の
            <code className="bg-yellow-200 px-1 ml-1">
              iを ~ から ~ まで ~ ずつカウントする
            </code>
            ブロックを使って、
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>開始：1</li>
            <li>終了：3</li>
            <li>増やす量：1</li>
          </ul>
          <p>
            のように設定します。これで
            <code className="bg-orange-200 px-1 ml-1">i</code>
            は
            <code className="bg-gray-200 px-1 ml-1">1 → 2 → 3</code>
            と変化しながら、全部で 3 回ループするようになります。
          </p>
          <p>
            ループの中では、今の
            <code className="bg-orange-200 px-1 ml-1">i</code>
            の値を使って
            <code className="bg-blue-200 px-1 ml-1">
              [ループ回数]回ループしています。
            </code>
            というメッセージを表示します。
            ここでは「ことば」のブロックと変数の
            <code className="bg-orange-200 px-1 ml-1">i</code>
            を組み合わせて、
            例えば
            <code className="bg-blue-200 px-1 ml-1">
              i + 「回ループしています。」
            </code>
            のように文字列を作るのがポイントです。
          </p>
          <p>
            1回目のループでは
            <code className="bg-gray-200 px-1 ml-1">i = 1</code>
            なので
            <code className="bg-gray-200 px-1 ml-1">
              1回ループしています。
            </code>
            が表示されます。
            同様に 2 回目は
            <code className="bg-gray-200 px-1 ml-1">
              2回ループしています。
            </code>
            、3 回目は
            <code className="bg-gray-200 px-1 ml-1">
              3回ループしています。
            </code>
            となります。
          </p>
          <p>
            ポイントは、
            <strong>
              「i は現在のループ回数が入っている変数」であり、ループの中で自由に使える
            </strong>
            ということです。
            この考え方を覚えておくと、回数に応じてメッセージを変えたり、
            配列の i 番目の要素を取り出したりするときにも応用できます。
          </p>
        </div>
      }
    />
  );
}