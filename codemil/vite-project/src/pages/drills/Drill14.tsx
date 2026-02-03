import DrillLayout from "@/components/DrillLayout";

export default function Drill14(){
  return (
    <DrillLayout
      drillId={14}
      titleFallback="多次元配列 - ２次元配列"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">多次元配列について理解しよう</h2>
          <p className="mt-2">
            DBから取ってきた数値をリストの1つ目と2つ目にそれぞれ3つずつ入れた後、
            リストのそれぞれの3つ目を加算したものを表示する処理を作成しよう。
          </p>
          <p className="mt-2">ただし、２次元配列の形式で行いなさい。</p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            リストを多次元にするには、リストの中にリストを入れます。
            リストの要素数を減らすには横の歯車マークで調整します。
          </p>
          <p className="mt-2">
            多次元配列から値を取得するには
            <br />
            <code className="bg-gray-300 px-1">
              リスト
              <code className="bg-gray-400 px-1">
                リスト [変数名] 取得 #~
              </code>
              取得 #~
            </code>
            <br />
            という形式で行います。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill14.png"
          alt="Drill14 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、２次元配列（多次元配列）を使って、
            <strong>「リストの中にリストが入っている形」</strong>
            を扱えるかどうかを確認しています。
            やりたいことは、
            「1つ目のリストの3つ目の数値」と
            「2つ目のリストの3つ目の数値」を取り出して足し算し、
            その結果を表示することです。
          </p>
          <p>
            まず、「配列」の
            <code className="bg-purple-200 px-1">以下を使ってリストを作成</code>
            ブロックを使って、
            <code className="bg-purple-200 px-1">[ [?, ?, ?], [?, ?, ?] ]</code>
            のような形になるように、
            「リストの中にリスト」を入れます。
            外側のリストの要素は 2 つ（1つ目と2つ目）、
            それぞれの内側のリストには DB から取ってきた数値を 3 つずつ入れます。
          </p>
          <p>
            例えばイメージとしては、
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>1つ目のリスト：1行目の数たち（3つ）</li>
            <li>2つ目のリスト：2行目の数たち（3つ）</li>
          </ul>
          <p>
            という感じで、「表（2行3列）」のように並んでいると思うと分かりやすいです。
          </p>
          <p>
            作った２次元リストは、そのままでは使い回しづらいので、
            「いれもの」のブロックで変数（例えば
            <code className="bg-orange-200 px-1">リストA</code>
            など）に入れておきます。
          </p>
          <p>
            次に、多次元配列から「それぞれの3つ目の値」を取り出します。
            ヒントにあるように、
            <br />
            <code className="bg-purple-200 px-1">
              リスト
              <code className="bg-purple-300 px-1">
                リスト [リストA] 取得 #~
              </code>
              取得 #~
            </code>
            という形を使います。
          </p>
          <p>
            1つ目のリストの 3 つ目を取り出す場合は、
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>内側の
              <code className="bg-purple-200 px-1">リスト [リストA] 取得 #1</code>
              で「1つ目のリスト」を取り出す
            </li>
            <li>その結果に対して
              <code className="bg-purple-200 px-1">…取得 #3</code>
              で「そのリストの3つ目」を取り出す
            </li>
          </ul>
          <p>
            同じように、2つ目のリストの 3 つ目を取り出すときは、
            内側の「取得 #2」→外側の「取得 #3」という形になります。
          </p>
          <p>
            最後に、取り出した 2 つの数値を
            「けいさん」のブロックで足し算して、
            その結果を
            <code className="bg-blue-200 px-1">を表示</code>
            ブロックで表示すれば完成です。
          </p>
          <p>
            ポイントは、
            <strong>
              「行（外側のリストの何番目か）」と
              「列（内側のリストの何番目か）」の 2 つの番号で指定している
            </strong>
            ということです。
            ２次元配列は、「表」や「座標」のように
            行・列の両方を意識する場面でよく使われます。
          </p>
        </div>
      }
    />
  );
}