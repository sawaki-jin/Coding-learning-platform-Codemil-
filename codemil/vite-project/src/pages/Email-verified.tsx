import './Email-verified.css';

export default function EmailVerified() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl px-10 py-8 relative overflow-hidden">

        {/* タイトル */}
        <h2 className="mt-10 email-verified-title font-black text-blue-500 text-center whitespace-nowrap mb-8">
          📬 メール更新完了
        </h2>
        {/* メッセージ本文（1行表示・スクロール可能） */}
        <p className="text-gray-700 text-sm text-center mb-10">
          メールアドレスが更新されました。新しいメールアドレスで再ログインしてください。
        </p>
        <p className="text-gray-500 text-xs text-center mb-10">
          （再ログイン時のみユーザーネームではログインできません）
        </p>

        {/* ログインボタン */}
        <div className="text-center mb-10">
          <a
            href="/login"
            className="inline-block px-4 py-2 border-2 border-blue-500 text-blue-500 font-bold text-lg rounded-xl transition hover:bg-blue-50"
          >
            ログインへ
          </a>
        </div>
        {/* 内側の紙の影 */}
        <div className="absolute inset-0 shadow-inner rounded-2xl pointer-events-none"></div>
      </div>
    </div>
  );
}
