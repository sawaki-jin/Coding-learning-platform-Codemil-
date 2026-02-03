import DrillLayout from "@/components/DrillLayout";

export default function Drill15(){
  return (
    <DrillLayout
      drillId={15}
      titleFallback="関数"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">関数について理解しよう</h2>
          <p className="mt-2">
            DBから取ってきた文字2つを加算したものを表示する処理を、繰り返しで3回行う処理を作成しよう。
          </p>
          <p className="mt-2">
            ただし、加算する処理は関数を使って行うこと。
          </p>
          <p className="mt-2 text-gray-500">
            ※1つ目と2つ目の合計を表示。3つ目と4つ目の合計を表示。5つ目と6つ目の合計を表示。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            関数は「関数」に入っています。2種類の関数ブロックがありますが、今回は値を返す方のブロックを使います。
          </p>
          <p className="mt-2">
            関数ブロックの左側の歯車から「入力名」と書かれた項目を追加することで引数を追加できます。
          </p>
          <p className="mt-2">
            関数から値を返すには、関数ブロックの
            <code className="bg-gray-200 px-1">返す</code>
            に返したい値を入れます。
          </p>
          <p className="mt-2">
            関数ブロックとはまた別のメイン領域で引数を指定して関数を呼び出すことによって、関数を使うことが出来ます。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill15.png"
          alt="Drill15 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、「同じ処理（文字2つの結合）を何度も使う」ときに、
            <strong>関数としてひとまとめにして再利用する</strong>
            考え方を確認します。
          </p>
          <p>
            目的は、
            <br />
            ・1つ目と2つ目の文字を足したものを表示<br />
            ・3つ目と4つ目の文字を足したものを表示<br />
            ・5つ目と6つ目の文字を足したものを表示<br />
            の 3 パターンを、同じ「処理」を使いまわして実行することです。
          </p>
          <p>
            まず、「関数」のカテゴリから
            <code className="bg-pink-200 px-1 ml-1"><strong>値を返すタイプ</strong>
            の関数ブロック</code>
            を使い、文字を 2 つ受け取って結合して返す関数を作ります。
            歯車マークから「入力名」を 2 つ追加し、
            例えば「x」「y」のように名前をつけます。
          </p>
          <p>
            関数の中では「ことば」の
            <code className="bg-blue-200 px-1 ml-1">テキストを結合</code>
            ブロックなどを使って、
            「x と y をくっつけた文字列」を作り、
            それを関数ブロックの
            <code className="bg-pink-200 px-1 ml-1">返す</code>
            部分に入れます。
            こうして、「2つの文字を受け取って、くっつけて返す関数」が完成します。
          </p>
          <p>
            次に、メインの処理側では、DB から文字受け取り、
            1・2 番目、3・4 番目、5・6 番目という組み合わせで関数を呼び出します。
            例えばイメージとしては：
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>1回目：関数(文字1, 文字2)</li>
            <li>2回目：関数(文字3, 文字4)</li>
            <li>3回目：関数(文字5, 文字6)</li>
          </ul>
          <p>
            これを「くりかえし」のブロックを使って 3 回ループさせることで、
            同じ関数を 3 回呼び出す形にすることができます。
            ループの中では、現在の回数に応じて
            「どの DB の値を使うか」を切り替えるイメージです。
          </p>
          <p>
            関数を呼び出した結果（返り値）は、そのまま
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックの中に入れることで表示できます。
            つまり「関数が返した文字列」を 1 回ごとに出力していく形になります。
          </p>
          <p>
            ポイントは、
            <strong>
              「2つの文字を結合するロジック」は 1 か所（関数の中）に書き、
              メイン側では「どの文字を渡すか」だけを考えればよくなる
            </strong>
            という点です。
            同じ処理を何度も書かずに済むので、修正や再利用がとてもやりやすくなります。
          </p>
        </div>
      }
    />
  );
}