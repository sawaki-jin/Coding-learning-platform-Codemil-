import TextbookLayout, { Lesson } from "../../components/TextbookLayout";

export default function Textbook0() {
  const lesson: Lesson = {
    id: 0,
    title: "第0章-0 アルゴリズムとは何か（やさしく理解）",
    intro: (
      <ul className="list-disc pl-5 space-y-1">
        <li>アルゴリズムとプログラミングの違いを理解する</li>
        <li><b>順番・分かれ道・くり返し</b>の3つを理解する</li>
      </ul>
    ),
    sections: [
      {
        h: "0-1 アルゴリズムは「やり方のレシピ」",
        body: (
          <>
            <p>問題を解決するための<strong>計算や処理手順</strong>のことです。料理のレシピや、学校までの道順と同じです。</p>
            <div className="mt-3 rounded-xl border p-3 bg-slate-50">
              <p className="font-semibold mb-1">例：なくし物を見つける手順</p>
              <ol className="list-decimal pl-5 space-y-1 text-sm">
                <li>机の上を見る（<b>順番</b>）</li>
                <li>なければカバンの中を見る（<b>分かれ道</b>）</li>
                <li>まだなければ部屋をぐるっと見て、見つかるまで続ける（<b>くり返し</b>）</li>
              </ol>
            </div>
            <p className="mt-2 text-sm">また、プログラムはそのアルゴリズムを「コンピュータが理解できる具体的な形にした指示書」といえます。</p>
            <p className="mt-2 text-sm">当サイトでは教科書カテゴリーではビジュアルプログラミングのやり方とブロックの説明。ドリルカテゴリーではその実践を行います。アルゴリズムの理解を深めるには教科書/ドリルで覚えたビジュアルプログラミング手法で問題カテゴリーでの演習が重要です。</p>
          </>
        ),
      },
      {
        h: "0-2 3つの基本のかたち",
        body: (
          <ul className="list-disc pl-5 space-y-1">
            <li><b>順番：</b>上から下へ、決めた順に行う</li>
            <li><b>分かれ道：</b>「もし〜なら…」で道を分ける</li>
            <li><b>くり返し：</b>同じことを必要な回数くり返す</li>
          </ul>
        ),
      },
    ],
  };

  return (
    <TextbookLayout
      lesson={lesson}
      showPrev={false}
      nextMode="next"  // 0は「次へ」
    />
  );
}