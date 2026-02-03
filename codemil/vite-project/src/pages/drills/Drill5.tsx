import DrillLayout from "@/components/DrillLayout";

export default function Drill5(){
  return (
    <DrillLayout
      drillId={5}
      titleFallback="四則演算と優先順位"
      titlePrefer="prop"
      hintMinutes={2}
      problem={
        <>
          <h2 className="text-xl font-semibold">四則の仕組みと優先順位について理解しよう</h2>
          <p className="mt-2">
            <code className="bg-gray-200 px-1">5</code>+
            <code className="bg-gray-200 px-1">4</code>-
            <code className="bg-gray-200 px-1">3</code>×
            <code className="bg-gray-200 px-1">○</code>÷
            <code className="bg-gray-200 px-1">□</code>
          </p>
          <p className="mt-2">
            の形を用いて答えが
            <code className="bg-gray-200 px-1">3</code>
            になるようにしましょう。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">+と-より×と÷の優先順位の方が高いです。</p>
          <p className="mt-2">同じ優先順位なら左から計算されます。</p>
        </>
      }
      hint2={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            ×÷の方が優先順位が高いですが、左の5+4は×÷の計算に直接的な関係はないので、
            9-3×○÷□=3と考えることが出来ます。
          </p>
          <p className="mt-2">
            つまり、3×○÷□=6となる組み合わせを考えましょう。
          </p>
        </>
      }
      expectedOverride="3"

      explanationImage={
        <img
          src="/kaisetsu/Drill5.png"
          alt="Drill5 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、
            <code className="bg-green-300 px-1 ml-1">5 + 4 - 3 × ○ ÷ □</code>
            という式の中で、四則演算（+,-,×,÷）の
            <strong>優先順位</strong>を正しく理解しているかを確認しています。
          </p>
          <p>
            まず、四則演算では
            <strong>×と÷が + と - より先に計算される</strong>
            というルールがあります。
            そのため、この式は
            「5 と 4 の部分」と「3×○÷□ の部分」に分けて考えることができます。
          </p>
          <p>
            <code className="bg-green-300 px-1 ml-1">5 + 4</code>は
            他の × や ÷ に直接関係していないので、先に
            <code className="bg-gray-200 px-1 ml-1">9</code>
            と計算してしまってかまいません。
            すると式は
            <code className="bg-green-300 px-1 ml-1">9 - 3 × ○ ÷ □</code>
            と考えられます。
          </p>
          <p>
            ここで答えを
            <code className="bg-gray-200 px-1 ml-1">3</code>
            にしたいので、
            <code className="bg-green-300 px-1 ml-1">9 - (3 × ○ ÷ □) = 3</code>
            となるように考えます。
            これは同じことを言い換えると、
            <code className="bg-green-300 px-1 ml-1">3 × ○ ÷ □ = 6</code>
            となるように
            <code className="bg-gray-200 px-1 ml-1">○</code>と
            <code className="bg-gray-200 px-1 ml-1">□</code>
            を選ぶ、ということです。
          </p>
          <p>
            さらに、
            <code className="bg-gray-200 px-1 ml-1">×</code>と
            <code className="bg-gray-200 px-1 ml-1">÷</code>
            は同じ優先順位なので、
            <strong>左から順番に</strong>
            計算されることにも注意が必要です。
            つまり、
            <code className="bg-green-300 px-1 ml-1">3 × ○ ÷ □</code>
            は
            「まず 3×○ を計算して、その結果を □ で割る」という流れになります。
          </p>
          <p>
            もし + や - も含めて左から順番にすべてを計算してしまうと、
            四則演算のルールと違う式になってしまいます。
            必ず「×と÷を先に」「同じ優先順位なら左から」という 2 つのルールを意識して、
            ブロックのつなぎ方を確認しましょう。
          </p>
        </div>
      }
    />
  );
}
