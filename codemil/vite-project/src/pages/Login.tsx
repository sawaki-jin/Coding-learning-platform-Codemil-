import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Login.css';
import { Eye, EyeOff } from 'lucide-react';
import { auth } from '../firebaseConfig';
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import Cookies from 'js-cookie';

export default function Login() {
  const [identifier, setIdentifier] = useState(''); // username or email
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const togglePasswordVisibility = () => setShowPassword((v) => !v);

  const removeZenkaku = (value: string): string =>
    value.replace(/[^\x00-\x7F]/g, '');

  /* ------- ユーザー名 → メール解決 ------- */
  const resolveEmail = async (value: string) => {
    // 簡易判定：@ があればメールとみなす
    if (value.includes('@')) return value;

    const res = await fetch('/api/auth/resolve-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: value }),
    });
    if (!res.ok) throw new Error('ログインに失敗しました');
    const { email } = await res.json();
    return email;
  };

  /* =======================================
      メール / パスワード ログイン
     ======================================= */
  const handleLogin = async () => {
    setError('');
    try {
      /* 1. username ならメールアドレスへ解決 */
      const email = await resolveEmail(identifier);

      /* 2. Firebase サインイン */
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = cred.user;

      /* 3. CustomClaims 取得 */
      let idTokRes = await user.getIdTokenResult();
      const role = (idTokRes.claims.role as string) ?? 'user';

      /* 4-a. student → メール未認証なら許可（注意のみ） */
      if (role === 'student' && !user.emailVerified) {
        // 何もせず続行（本登録を促す UI は Profile 側に任せる）
      }

      /* 4-b. student だがメール認証済み → 昇格 API 呼び出し */
      const isDummy = user.email?.endsWith('@students.local');
      if (role === 'student' && user.emailVerified && !isDummy) {
        await fetch('/api/profile/upgrade', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: user.uid }),
        });
        // トークンの CustomClaims が書き換わるので強制更新
        await user.getIdToken(true);
        idTokRes = await user.getIdTokenResult();
      }

      /* 4-c. admin / user ロールで未認証なら弾く */
      if (role !== 'student' && !user.emailVerified) {
        setError('メールアドレスの認証が完了していません。認証メールを確認してください。');
        await auth.signOut();
        return;
      }

      /* 5. 自サーバーにログイン通知 */
      const token = await user.getIdToken();
      await fetch('/api/auth/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, email: user.email, token }),
      });

      /* 6. Cookie 保存 */
      Cookies.set(
        'user',
        JSON.stringify({
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
        }),
        { expires: 1 }
      );

      navigate('/');
    } catch (err: any) {
      console.error('ログイン失敗:', err);
      setError('ログインに失敗しました');
    }
  };

  /* =======================================
      Google ログイン
     ======================================= */
  const handleGoogleLogin = async () => {
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const { user } = await signInWithPopup(auth, provider);
      const token = await user.getIdToken();

      const res = await fetch('/api/auth/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, email: user.email, token }),
      });
      if (!res.ok) throw new Error('ログインに失敗しました');

      // google_linked を同期
      await fetch('/api/auth/firebase-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, email: user.email, token }),
      });

      Cookies.set(
        'user',
        JSON.stringify({
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
        }),
        { expires: 1 }
      );

      navigate('/');
    } catch (err: any) {
      console.error('Googleログイン失敗:', err);
      setError(err.message || 'Googleログインに失敗しました');
    }
  };

  /* =======================================
      JSX
     ======================================= */
  return (
    <div className="login-wrapper">
      <div className="logo-space"></div>
      <h1 className="login-title"></h1>

      <div className="form-group">
        <label>ユーザー名又はメールアドレス</label>
        <input
          type="text"
          placeholder="ユーザーネーム又はメールアドレス入力欄"
          value={identifier}
          onChange={(e) => setIdentifier(removeZenkaku(e.target.value))}
        />
      </div>

      <div className="form-group password-group">
        <label>パスワード</label>
        <div className="password-wrapper">
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="パスワード入力欄"
            value={password}
            onChange={(e) => setPassword(removeZenkaku(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleLogin();
              }
            }}
          />
          <button
            type="button"
            className="toggle-password"
            onClick={togglePasswordVisibility}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="links">
        <Link to="/forgot-password">パスワードをお忘れの方はこちら</Link>
        <Link to="../create-account">新規登録はこちら</Link>
      </div>

      <button className="login-button" onClick={handleLogin}>ログイン</button>
      <br />
      <button className="login-button google" onClick={handleGoogleLogin}>
        <img
          src="/Google__G__logo.svg.png"
          alt="Google"
        />
        Googleでログイン
      </button>

      <Link to="../create-account" className="create-account-link">
        新規登録はこちら
      </Link>
      <Link to="../create-teacher-account" className="create-account-link">
        教員アカウント作成はこちら
      </Link>
    </div>
  );
}