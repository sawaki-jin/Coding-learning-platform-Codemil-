import DrillLayout from "@/components/DrillLayout";

export default function Drill10(){
  return (
    <DrillLayout
      drillId={10}
      titleFallback="繰り返し文 - while"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">条件を指定する繰り返し文について理解しよう</h2>
          <p className="mt-2">
            変数strを作成後、while文に
            <code className="bg-gray-200 px-1">こどみるこどみるこどみる</code>
            でなければ繰り返し継続という条件を入れて、
            1回の繰り返しで変数strに
            <code className="bg-gray-200 px-1">こどみる</code>
            を加えるという処理を作成。
          </p>
          <p className="mt-2">
            繰り返しが終わった後に変数strの中身を表示してみよう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            条件を指定する繰り返しは「くりかえし」の
            <code className="bg-gray-200 px-1">繰り返す：続ける条件</code>
            ブロックを使います。
          </p>
        </>
      }
      hint2={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            変数に値を加えるには
            <code className="bg-gray-200 px-1">[変数名]に~をセット</code>
            ブロックに
            <code className="bg-gray-200 px-1">テキストを結合</code>
            ブロックを入れ、変数名と追加したい値を入れます。
          </p>
          <p className="mt-2">
            条件部分は、こどみるこどみるこどみる
            <code className="bg-gray-200 px-1">
              <strong>でなければ</strong>
            </code>
            繰り返し継続というところが大事です。
          </p>
        </>
      }
      expectedOverride="こどみるこどみるこどみる"

      explanationImage={
        <img
          src="/kaisetsu/Drill10.png"
          alt="Drill10 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、条件つきの繰り返し文
            （while文）の考え方を、
            <strong>文字列を少しずつ足していく</strong>
            例で確認しています。
          </p>
          <p>
            まず、文字列用の変数
            <code className="bg-orange-200 px-1 ml-1">str</code>
            を作り、最初は何も入っていない状態（空文字）にしておきます。
          </p>
          <p>
            そのあと「くりかえし」の
            <code className="bg-yellow-200 px-1 ml-1">繰り返す：続ける条件</code>
            ブロックを使って、
            <code className="bg-red-300 px-1 ml-1">
              str ≠ 「こどみるこどみるこどみる」
            </code>
            という条件を作ります。
            これは
            「<strong>str が こどみるこどみるこどみる でないあいだは、ずっと繰り返す</strong>」
            という意味になります。
          </p>
          <p>
            繰り返しの中では、毎回
            <code className="bg-orange-200 px-1 ml-1">str</code>
            に
            <code className="bg-gray-200 px-1 ml-1">こどみる</code>
            を 1 回ぶん足していきます。
            ここで、
            <code className="bg-orange-200 px-1 ml-1">
              [str に ~ をセット]
            </code>
            ブロックの「~」の部分に
            <code className="bg-blue-200 px-1 ml-1">テキストを結合</code>
            ブロックを入れ、
            上側に
            <code className="bg-orange-200 px-1 ml-1">str</code>、
            下側に
            <code className="bg-gray-200 px-1 ml-1">こどみる</code>
            を入れる形にします。
          </p>
          <p>
            こうすると、1 回目の繰り返しで
            <code className="bg-orange-200 px-1 ml-1">str = 「こどみる」</code>、
            2 回目で
            <code className="bg-orange-200 px-1 ml-1">str = 「こどみるこどみる」</code>、
            3 回目で
            <code className="bg-orange-200 px-1 ml-1">
              str = 「こどみるこどみるこどみる」
            </code>
            となり、ここで条件
            <code className="bg-red-300 px-1 ml-1">
              str ≠ 「こどみるこどみるこどみる」
            </code>
            が
            <code className="bg-red-300 px-1 ml-1">false</code>
            になるので、繰り返しが終了します。
          </p>
          <p>
            最後に、繰り返しの外側で
            <code className="bg-orange-200 px-1 ml-1">str</code>
            の中身を
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックで 1 回だけ表示すると、
            出力は
            <code className="bg-gray-200 px-1 ml-1">
              こどみるこどみるこどみる
            </code>
            になります。
          </p>
          <p>
            ポイントは、
            <strong>
              「条件が成り立つあいだ繰り返す」「中で変数を少しずつ変えていく」
            </strong>
            という 2 つの役割の組み合わせです。
            この考え方は、カウンタやフラグを使う while 文でもそのまま応用できます。
          </p>
        </div>
      }
    />
  );
}