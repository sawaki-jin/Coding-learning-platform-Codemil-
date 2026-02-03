import DrillLayout from "@/components/DrillLayout";

export default function Drill8(){
  return (
    <DrillLayout
      drillId={8}
      titleFallback="if文 - 応用➀"
      titlePrefer="prop"
      hintMinutes={3}
      problem={
        <>
          <h2 className="text-xl font-semibold">if文の分岐について理解しよう</h2>
          <p className="mt-2">
            DBから取ってきた値と
            <code className="bg-gray-200 px-1">こんにちは</code>
            が等ければ
            <code className="bg-gray-200 px-1">等しいです</code>
            という文字を表示する。それ以外なら
            <code className="bg-gray-200 px-1">等しくないです</code>
            という文字を表示するif文を作成。
          </p>
          <br />
          <p className="mt-2">
            また、DBから取ってきた値と
            <code className="bg-gray-200 px-1">こんにちは</code>
            が等ければ
            <code className="bg-gray-200 px-1">こんにちは</code>
            という文字を表示する。それ以外に
            <code className="bg-gray-200 px-1">こんばんは</code>
            と等しければ
            <code className="bg-gray-200 px-1">こんばんは</code>
            という文字を表示するif文を作成。
          </p>
          <br />
          <p className="mt-2">上記2つのif文を作成してみよう。</p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            ifの改造は
            <code className="bg-gray-200 px-1">もし</code>
            の左側の歯車マークから行えます。
          </p>
        </>
      }
      hint2={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            単純にifで定義したもの以外ならという処理を行いたいなら
            <code className="bg-gray-200 px-1">そうでなければ</code>
            ブロックを使います。
          </p>
          <p className="mt-2">
            ifで定義したもの以外にまたifを定義したい場合なら
            <code className="bg-gray-200 px-1">そうでなくてもし</code>
            ブロックを使います。
          </p>
        </>
      }
      hint3={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">
            2つ目のif文はDBからの取得値を一旦変数に入れてみよう。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill8.png"
          alt="Drill8 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、if文を「1つの条件だけ」ではなく、
            <strong>条件によって結果を分ける分岐</strong>として
            使えるかどうかを確認しています。
          </p>

          <p>
            1つ目のif文では、
            DBから取ってきた値が
            <code className="bg-gray-200 px-1 ml-1">こんにちは</code>
            と等しいときは
            <code className="bg-gray-200 px-1 ml-1">等しいです</code>
            を表示し、
            それ以外のときは
            <code className="bg-gray-200 px-1 ml-1">等しくないです</code>
            を表示します。
          </p>
          <p>
            ここでは、「もし ~ 実行」の if に加えて、
            歯車マークから
            <code className="bg-red-300 px-1 ml-1">そうでなければ</code>
            を追加します。
            条件（DBの値 = こんにちはこどみる）が
            <code className="bg-red-300 px-1 ml-1">true</code>
            のときは if の中が実行され、
            条件が
            <code className="bg-red-300 px-1 ml-1">false</code>
            のときは
            <code className="bg-red-300 px-1 ml-1">そうでなければ</code>
            の中が実行される、という 2 択の分岐になります。
          </p>

          <p>
            2つ目のif文では、分岐がさらに増えます。
            まず、DBから取ってきた値を変数に入れておくと、
            同じ値を何度も使い回せるので便利です。
          </p>
          <p>
            その上で、
            <code className="bg-gray-200 px-1 ml-1">こんにちは</code>
            と等しいときは
            <code className="bg-gray-200 px-1 ml-1">こんにちは</code>
            を表示し、
            そうでない場合にさらに
            <code className="bg-gray-200 px-1 ml-1">こんばんは</code>
            と等しいかどうかをチェックします。
          </p>
          <p>
            この「そうでない場合はもう一度 if する」は、
            歯車から追加する
            <code className="bg-red-300 px-1 ml-1">そうでなくもし</code>
            ブロックを使います。
            こうすることで、
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>1番目の条件が成り立てば「こんにちは」</li>
            <li>1番目はダメだが2番目ならOK → 「こんばんは」</li>
            <li>どちらにも当てはまらなければ何も表示しない（または別の処理）</li>
          </ul>

          <p>
            まとめると、
            <code className="bg-red-300 px-1 ml-1">そうでなければ</code>
            は「それ以外は全部まとめてこの処理」、
            <code className="bg-red-300 px-1 ml-1">そうでなくもし</code>
            は「それ以外の中でも、さらに条件ごとに分けたいときに使う」
            という違いがあります。
            条件分岐が増えてきたときに、この2つを使い分けられるようにしましょう。
          </p>
        </div>
      }
    />
  );
}
