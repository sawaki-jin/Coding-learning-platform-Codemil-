import DrillLayout from "@/components/DrillLayout";

export default function Drill12(){
  return (
    <DrillLayout
      drillId={12}
      titleFallback="繰り返し文からの抜け出し - break"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">繰り返し文からの抜け出しについて理解しよう</h2>
          <p className="mt-2">
            繰り返す条件に
            <code className="bg-gray-200 px-1">true</code>
            を指定したwhile文に
            <code className="bg-gray-200 px-1">ループから抜け出す</code>
            ブロックを入れて、ループを抜け出す処理を作成しよう。
          </p>
          <p className="mt-2">
            また、抜け出した際に
            <code className="bg-gray-200 px-1">ループから抜け出した</code>
            という文を表示する処理を追加しよう。
          </p>
          <br />
          <p className="mt-2 text-gray-400">
            ※
            <code className="bg-gray-200 px-1">ループから抜け出す</code>
            ブロックを追加していない状態だと無限ループになっちゃうよ！
            一度確認してみよう！
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            <code className="bg-gray-200 px-1">ループから抜け出す</code>
            ブロックは「くりかえし」の一番下に入っています。
          </p>
        </>
      }
      expectedOverride="ループから抜け出した"

      explanationImage={
        <img
          src="/kaisetsu/Drill12.png"
          alt="Drill12 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、
            <code className="bg-yellow-200 px-1">while(true)</code>
            のように「いつまでも続くはずの繰り返し」から、
            <strong>途中で抜け出す方法</strong>
            を学びます。
          </p>
          <p>
            まず、「くりかえし」の
            <code className="bg-yellow-200 px-1">繰り返す：続ける条件</code>
            ブロックを使って、
            条件を
            <code className="bg-red-300 px-1">true</code>
            にします。
            これは「ずっとtrue」なので、
            何もしなければこのループは
            <strong>永遠に終わりません（無限ループ）</strong>
            。
          </p>
          <p>
            そこで登場するのが、
            <code className="bg-yellow-200 px-1">ループから抜け出す</code>
            ブロックです。
            これは「今いる繰り返しをただちに終了させる」
            特別な命令で、while の条件が true でも、
            その瞬間にループの外へ飛び出します。
          </p>
          <p>
            今回は、while の中に
            <code className="bg-yellow-200 px-1">ループから抜け出す</code>
            ブロックを 1 つ入れておくだけで OK です。
            ループが 1 回だけ実行され、
            その中で「抜け出す」命令が実行されるイメージになります。
          </p>
          <p>
            そのあと、while 文の
            <strong>外側</strong>
            に
            <code className="bg-gray-200 px-1">ループから抜け出した</code>
            という文字を
            <code className="bg-blue-200 px-1">を表示</code>
            ブロックで表示する処理を置きます。
            これにより、
            <br />
            ・ループ内では何も実行しない
            <br />
            ・ループから抜けたあとに
            <code className="bg-gray-200 px-1">ループから抜け出した</code>
            と表示される
            <br />
            という動きになります。
          </p>
          <p>
            もし
            <code className="bg-yellow-200 px-1">ループから抜け出す</code>
            ブロックを入れ忘れると、
            条件がずっと
            <code className="bg-red-300 px-1">true</code>
            のままなので、処理はいつまでも終わらず、
            外側の「ループから抜け出した」が
            表示されないことも確認できます。
          </p>
          <p>
            ポイントは、
            <strong>
              「条件で続けるか決める」方法と
              「強制的に抜け出す」方法の 2 つがある
            </strong>
            ことです。
            今回のように
            <code className="bg-yellow-200 px-1">while(true)</code>
            と
            <code className="bg-yellow-200 px-1">ループから抜け出す</code>
            を組み合わせると、
            「いつ終わるかは中の処理で決める」
            というパターンを作ることができます。
          </p>
        </div>
      }
    />
  );
}