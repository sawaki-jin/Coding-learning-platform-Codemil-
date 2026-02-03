import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebaseConfig';
import { sendEmailVerification } from 'firebase/auth';
import './VerifyEmail.css';

export default function VerifyEmail() {
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleResendEmail = async () => {
        if (!auth.currentUser) {
        setMessage('ログイン中のユーザーが見つかりません。');
        return;
        }

        try {
        setLoading(true);
        await sendEmailVerification(auth.currentUser);
        setMessage('認証メールを再送信しました。メールをご確認ください。');
        } catch (error) {
        console.error("認証メール再送信エラー:", error);
        setMessage('メールの再送信に失敗しました。時間をおいてお試しください。');
        } finally {
        setLoading(false);
        }
    };

    return (
        <div className="login-wrapper">
        <div className="logo-space"></div>
        <div className="email-verify-card">
            <h1 className="login-title">確認メールを送信しました</h1>
            <p className="description">
            登録されたメールアドレス宛に認証メールを送信しました。<br />
            メール内のリンクをクリックして認証を完了してください。
            </p>

            <button
            className="resend-button"
            onClick={handleResendEmail}
            disabled={loading}
            >
            {loading ? '送信中...' : '認証メールを再送信'}
            </button>

            {message && <p className="message">{message}</p>}
            <br />
            {/* ログイン画面に戻るボタン */}
            <button
                type="button"
                className="back-login-button"
                onClick={() => navigate('/login')}
                style={{
                background: 'none',
                border: 'none',
                color: '#3366cc',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: '14px',
                marginTop: '16px',
                }}
            >
                ログイン画面に戻る
            </button>
        </div>
        </div>
    );
}