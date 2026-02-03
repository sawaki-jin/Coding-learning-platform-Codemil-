import DrillLayout from "@/components/DrillLayout";

export default function Drill6(){
  return (
    <DrillLayout
      drillId={6}
      titleFallback="演算子と真偽"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">演算子と真偽について理解しよう</h2>
          <p className="mt-2">
            <code className="bg-gray-200 px-1">=</code>と
            <code className="bg-gray-200 px-1">＜</code>と
            <code className="bg-gray-200 px-1">≠</code>
          </p>
          <p className="mt-2">
            の演算子をそれぞれ用いて、上から
            <code className="bg-gray-200 px-1">true</code>,
            <code className="bg-gray-200 px-1">true</code>,
            <code className="bg-gray-200 px-1">false</code>
            になるように表示してみよう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">演算子は「めいれい」のブロックを使います。</p>
          <p className="mt-2">
            両端が尖っているブロックも
            <code className="bg-gray-200 px-1">を表示</code>
            ブロックに入れることが出来ます。
          </p>
        </>
      }
      hint2={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">=は両端の値が等しいとtrueを返します。</p>
          <p className="mt-2">＜は左側の値が右側の値より小さいとtrueを返します。</p>
          <p className="mt-2">≠は両端の値が等しくないとtrueを返します。</p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill6.png"
          alt="Drill6 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、比較演算子
            <code className="bg-red-300 px-1 ml-1">=</code>
            /
            <code className="bg-red-300 px-1 ml-1">＜</code>
            /
            <code className="bg-red-300 px-1 ml-1">≠</code>
            が、それぞれどのような条件で
            <code className="bg-red-300 px-1 ml-1">true</code>
            や
            <code className="bg-red-300 px-1 ml-1">false</code>
            を返すのかを理解できているかを確認しています。
          </p>
          <p>
            これらの演算子は「両端の値をくらべて、条件を満たすかどうか」を判定するブロックです。
            判定の結果は「真（
            <code className="bg-red-300 px-1 ml-1">true</code>
            ）」か「偽（
            <code className="bg-red-300 px-1 ml-1">false</code>
            ）」のどちらかになります。
          </p>
          <p>
            例えば、1 行目では
            <code className="bg-red-300 px-1 ml-1">=</code>
            を使って
            <strong>必ず
            <code className="bg-red-300 px-1 ml-1">true</code>
            になるような組み合わせ</strong>
            を作ります。たとえば
            <code className="bg-red-300 px-1 ml-1">3 = 3</code>
            のように、両側を同じ値にすれば
            判定結果は
            <code className="bg-red-300 px-1 ml-1">true</code>
            になります。
          </p>
          <p>
            2 行目では
            <code className="bg-red-300 px-1 ml-1">＜</code>
            を使って、
            左の値が右の値より小さくなるようにします。
            例えば
            <code className="bg-red-300 px-1 ml-1">2 ＜ 5</code>
            のようにすると、
            条件を満たすので
            <code className="bg-red-300 px-1 ml-1">true</code>
            が返ります。
          </p>
          <p>
            3 行目では
            <code className="bg-red-300 px-1 ml-1">≠</code>
            を使って
            <strong>結果が
            <code className="bg-red-300 px-1 ml-1">false</code>
            になる</strong>
            ようにする必要があります。
            <code className="bg-red-300 px-1 ml-1">≠</code>
            は「値が等しくないとき true」なので、
            あえて
            <code className="bg-red-300 px-1 ml-1">4 ≠ 4</code>
            のように両側を同じ値にしてあげると、
            「等しくない」という条件を満たさず、
            結果は
            <code className="bg-red-300 px-1 ml-1">false</code>
            になります。
          </p>
          <p>
            両端が尖っている「条件のブロック」は、
            「ことば」の
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックの中にそのまま入れることができます。
            これによって、「条件の判定結果そのもの」を画面に表示できることも
            合わせて覚えておきましょう。
          </p>
        </div>
      }
    />
  );
}
