import DrillLayout from "@/components/DrillLayout";

export default function Drill2(){
  return (
    <DrillLayout
      drillId={2}
      titleFallback="文字出力（DBから取得）"
      titlePrefer="prop"
      hintMinutes={0}
      problem={
        <>
          <h2 className="text-xl font-semibold">DBから受け取った値を表示しよう</h2>
          <p className="mt-2">DBから値を取得して<code className="bg-gray-200 px-1">こんにちはこどみる</code>と表示してみよう。</p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
            <p className="mt-2">カテゴリ<strong>「ことば」</strong>の <code className="bg-gray-200 px-1">値を取得する</code> ブロックがDBから値を受け取るブロックです。</p>
        </>
      }

      explanationImage={
        <img
          src="../../../public/kaisetsu/Drill2.png"
          alt="Drill2 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }

      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、DB（データベース）にあらかじめ保存されている
            <code className="bg-gray-200 px-1 ml-1">こんにちはこどみる</code>
            という文字を、ブロックを使って画面に表示できるかどうかを確認しています。
          </p>
          <p>
            カテゴリ<strong>「ことば」</strong>の
            <code className="bg-green-300 px-1 ml-1">値を取得する</code>
            ブロックは、「DBから値を1つ受け取ってくる箱」のようなものです。
            このブロック単体ではまだ画面には何も表示されず、「受け取った値」をほかのブロックに渡して使います。
          </p>
          <p>
            受け取った値を実際に表示するには、
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックの中に
            <code className="bg-green-300 px-1 ml-1">値を取得する</code>
            ブロックを入れてあげます。こうすることで、
            「DBから取ってきた値をそのまま表示する」という流れになります。
          </p>
          <p>
            ポイントは、出力される文字が
            <code className="bg-gray-200 px-1 ml-1">こんにちはこどみる</code>
            と<strong>完全に同じ内容</strong>になっていることです。
            余分なスペースや改行を入れたり、何度も表示したりしないように注意しましょう。
          </p>
        </div>
      }
    />
  );
}