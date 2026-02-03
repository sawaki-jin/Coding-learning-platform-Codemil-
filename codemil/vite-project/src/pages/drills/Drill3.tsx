import DrillLayout from "@/components/DrillLayout";

export default function Drill3(){
  return (
    <DrillLayout
      drillId={3}
      titleFallback="型の加算"
      titlePrefer="prop"
      hintMinutes={1}
      problem={
        <>
          <h2 className="text-xl font-semibold">型の違いを理解しよう</h2>
          <p className="mt-2">
            数値の<code className="bg-gray-200 px-1">5</code>と
            <code className="bg-gray-200 px-1">6</code>を加算したものに
            文字の<code className="bg-gray-200 px-1">7</code>を加えて表示してみよう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            数値の加算は「けいさん」のブロックを使いますが、
            文字の付け加えは「ことば」のブロックを使います。
          </p>
        </>
      }
      expectedOverride="117"

      explanationImage={
        <img
          src="/kaisetsu/Drill3.png"
          alt="Drill3 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、
            <code className="bg-gray-200 px-1 ml-1">5</code>と
            <code className="bg-gray-200 px-1 ml-1">6</code>は「数値」として足し算し、
            その結果に「文字」の
            <code className="bg-gray-200 px-1 ml-1">7</code>をくっつけて表示できるかどうかを確認しています。
          </p>
          <p>
            まず、「けいさん」のブロックを使って
            <code className="bg-green-200 px-1 ml-1">5 + 6</code>
            を作り、ここで
            <strong>数値としての 11</strong>
            を作ります。この時点ではまだ「文字」ではなく「数値」です。
          </p>
          <p>
            次に、「ことば」の
            <code className="bg-blue-200 px-1 ml-1">テキストを結合して作成</code>
            ブロックを使って、
            さきほど作った
            <code className="bg-green-200 px-1 ml-1">5 + 6</code>
            に、
            文字の<code className="bg-gray-200 px-1 ml-1">7</code>を
            付け足します。こうすると先程の
            <code className="bg-green-200 px-1 ml-1">5 + 6</code>
            が「数値」から「文字」に変換され、
            <strong>「11」と「7」がつながった文字「117」</strong>
            になります。
          </p>
          <p>
            もし 5・6・7 をすべて数値として足してしまうと
            <code className="bg-gray-200 px-1 ml-1">18</code>
            になってしまい、不正解です。また、
            すべてを文字としてつなげて
            <code className="bg-gray-200 px-1 ml-1">567</code>
            にしてしまっても違う答えになります。
            「数値の計算」と「文字の結合」を
            それぞれ適切なカテゴリのブロックで分けて使うことがポイントです。
          </p>
        </div>
      }
    />
  );
}