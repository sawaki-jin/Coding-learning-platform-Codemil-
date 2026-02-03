import React, { useEffect, useState } from "react";
const Drill1: React.FC = () => {
  const [hintOpen, setHintOpen] = useState(false);
  const [canOpenHint, setCanOpenHint] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setCanOpenHint(true), 5 * 60 * 1000); // 5分後
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-row p-8 bg-green-50">
      {/* メインコンテンツ 3/4 */}
      <div className="flex-1 mr-8 text-3xl font-bold bg-green-50 text-green-900 border-4 border-green-700 rounded-3xl shadow-xl relative flex flex-col justify-center items-center">
        やさしいドリル1のページ
        <button
          className="fixed left-8 bottom-8 bg-green-500 text-white text-xl font-bold rounded-full px-8 py-4 shadow-lg border-4 border-green-700 hover:bg-green-600 transition-colors"
          onClick={() => window.location.href = '/drills'}
        >
          ドリル一覧へ戻る
        </button>
        {/* 採点ボタン（MemoFabの左隣に固定配置） */}
        <button
          className="fixed right-[120px] bottom-8 bg-green-500 text-white text-xl font-bold rounded-full px-8 py-4 shadow-lg border-4 border-green-700 hover:bg-green-600 transition-colors z-[9998]"
          onClick={() => alert('採点します')}
          style={{ minWidth: 100 }}
        >
          採点
        </button>
      </div>
      {/* ヒントゾーン 1/4（枠・背景は常に表示、幅を広げる） */}
      <div className="w-[420px] min-w-[320px] max-w-lg h-[80vh] bg-green-100 border-4 border-green-400 rounded-3xl shadow-xl flex flex-col items-center p-6">
        {!hintOpen ? (
          <button
            className={`mt-8 text-xl font-bold rounded-xl px-6 py-3 border-4 transition-colors duration-150 shadow-lg w-full ${canOpenHint ? 'bg-green-500 text-white border-green-700 hover:bg-green-600' : 'bg-gray-300 text-gray-400 border-gray-400 cursor-not-allowed'}`}
            onClick={() => setHintOpen(true)}
            disabled={!canOpenHint}
            style={{ whiteSpace: 'nowrap' }}
          >
            {canOpenHint ? 'ヒントを見る' : '5分後にヒントが見られます'}
          </button>
        ) : (
          <>
            <div className="text-2xl font-extrabold text-green-700 mb-4">ヒント</div>
            <div className="text-lg text-green-800">ここにヒントやアドバイスを表示できます。</div>
          </>
        )}
      </div>
    </div>
  );
};
export default Drill1;
