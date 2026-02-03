import DrillLayout from "@/components/DrillLayout";

export default function Drill4(){
  return (
    <DrillLayout
      drillId={4}
      titleFallback="変数の利用"
      titlePrefer="prop"
      hintMinutes={2}
      problem={
        <>
          <h2 className="text-xl font-semibold">変数の仕組みについて理解しよう</h2>
          <p className="mt-2">以下の２つの処理を実行し、２つの文字を表示してみよう。</p>
          <p className="mt-2">①DBから取ってきた値を変数に入れて表示。</p>
          <p className="mt-2">
            ②その変数に文字型の
            <code className="bg-gray-200 px-1">こどみる</code>
            を後ろに付け加えて表示。
          </p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
          <p className="mt-2">変数は「いれもの」のブロックを使います。</p>
          <p className="mt-2">
            表示が２回求められているので、２つの
            <code className="bg-gray-200 px-1">を表示</code>
            ブロックを使いましょう。
          </p>
        </>
      }

      explanationImage={
        <img
          src="/kaisetsu/Drill4.png"
          alt="Drill4 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }
      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、まず DB から取ってきた値を
            <code className="bg-orange-200 px-1">変数</code>
            に入れて使えるようにすることがポイントです。
            変数は「一度入れておけば、あとから何度でも取り出して使える名前付きの箱」
            のようなものです。
          </p>
          <p>
            カテゴリ「ことば」から
            <code className="bg-green-300 px-1 ml-1">値を取得する</code>
            ブロックを用意し、その結果を「いれもの」のブロックで作った
            変数に入れましょう。これで「DB からの値」が変数として保存されます。
          </p>
          <p>
            1 回目の表示では、その変数の中身を
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックでそのまま出力します。
            変数が正しくセットできていれば、DB から取ってきた値だけが表示されます。
          </p>
          <p>
            2 回目の表示では、同じ変数に
            文字の<code className="bg-gray-200 px-1 ml-1">こどみる</code>
            を<strong>後ろにくっつけて</strong>から表示します。
            「ことば」の
            <code className="bg-blue-200 px-1 ml-1">テキストを結合して作成</code>
            ブロックを使って
            「変数」＋「こどみる」という
            文字のつなぎ合わせ（連結）を行う形になります。
          </p>
          <p>
            ポイントは、DB からの値を毎回直接取ってくるのではなく、
            <strong>一度変数に入れてから使っている</strong>ことと、
            2 回目の表示では
            「変数の値」と「こどみる」を文字として結合していることです。
          </p>
        </div>
      }
    />
  );
}
