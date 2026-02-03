import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../firebaseConfig';
import { sendPasswordResetEmail } from 'firebase/auth';

export default function ForgotPassword() {
    const [identifier, setIdentifier] = useState('');
    const [sending, setSending] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');

    // username or email → email解決
    const resolveEmail = async (value: string): Promise<string> => {
        if (value.includes('@')) return value.trim();
        const res = await fetch('/api/auth/resolve-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: value.trim() }),
        });
        if (!res.ok) throw new Error('該当ユーザーが見つかりません');
        const { email } = await res.json();
        return email as string;
    };

    const ACTION_CODE_SETTINGS = {
        url: `${window.location.origin}/login`, // 再設定完了後に戻す先
        handleCodeInApp: false,
    };

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSending(true);
        try {
        const email = await resolveEmail(identifier);
        await sendPasswordResetEmail(auth, email, ACTION_CODE_SETTINGS);
        // セキュリティ上、存在/非存在は明示せずに同一の完了表示にする
        setDone(true);
        } catch (err: any) {
        // user-not-found等でも同じ完了画面へ
        console.error('reset error:', err);
        if (err?.code === 'auth/invalid-email') {
            setError('メールアドレスの形式が正しくありません。');
            setSending(false);
            return;
        }
        setDone(true);
        } finally {
        setSending(false);
        }
    };

    return (
        <div className="login-wrapper">
        <div className="logo-space"></div>
        <h1 className="login-title">パスワード再設定</h1>

        {done ? (
            <>
            <p className="info">
                入力いただいたメールアドレス宛に、パスワード再設定用のリンクを送信しました。<br/>
                数分待っても届かない場合は、迷惑メールフォルダの確認、または入力内容をご確認ください。
            </p>
            <div className="links">
                <Link to="/login">ログインへ戻る</Link>
                <Link to="/create-account">新規登録はこちら</Link>
            </div>
            </>
        ) : (
            <form onSubmit={onSubmit}>
            <div className="form-group">
                <label>ユーザー名またはメールアドレス</label>
                <input
                type="text"
                placeholder="ユーザー名 もしくは メールアドレス"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                required
                />
            </div>

            {error && <p className="error">{error}</p>}

            <button className="login-button" type="submit" disabled={sending}>
                {sending ? '送信中...' : '再設定メールを送信'}
            </button>

            <div className="links" style={{ marginTop: '12px' }}>
                <Link to="/login">ログインへ戻る</Link>
            </div>
            </form>
        )}
        </div>
    );
}