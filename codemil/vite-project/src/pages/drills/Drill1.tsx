import DrillLayout from "@/components/DrillLayout";

export default function Drill1(){
  return (
    <DrillLayout
      drillId={1}
      titleFallback="文字出力"
      titlePrefer="prop"
      hintMinutes={0}
      problem={
        <>
          <h2 className="text-xl font-semibold">文字を表示しよう</h2>
          <p className="mt-2"><code className="bg-gray-200 px-1">こんにちはこどみる</code>と表示してみよう。</p>
        </>
      }
      hint={
        <>
          <h2 className="text-xl font-semibold"></h2>
            <p className="mt-2">カテゴリ<strong>「ことば」</strong>の <code className="bg-gray-200 px-1">” ”</code> ブロックが文字を入れるブロックです。</p>
            <p className="mt-2">カテゴリ<strong>「ことば」</strong>の <code className="bg-gray-200 px-1">を表示</code> ブロックが文字を表示するブロックです。</p>
        </>
      }
      expectedOverride="こんにちはこどみる"

      explanationImage={
        <img
          src="../../../public/kaisetsu/Drill1.png"
          alt="Drill1 の正解例"
          className="w-full h-auto rounded-lg border"
        />
      }

      explanationText={
        <div className="space-y-2 text-sm leading-relaxed">
          <p>
            このドリルでは、「ことば」カテゴリの
            <code className="bg-blue-200 px-1 ml-1">” ”</code>
            ブロックに
            <code className="bg-gray-200 px-1 ml-1">こんにちはこどみる</code>
            と入力し、それを
            <code className="bg-blue-200 px-1 ml-1">を表示</code>
            ブロックにつなげることで正解になります。
          </p>
          <p>
            画面に表示される文字は、ブロックの中に書いた文字と完全に同じである必要があります。
            ひらがな・カタカナ・スペースの有無などもチェックされるので注意しましょう。
          </p>
        </div>
      }
    />
  );
}