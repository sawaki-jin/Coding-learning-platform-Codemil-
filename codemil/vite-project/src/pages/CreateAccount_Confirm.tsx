import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    createUserWithEmailAndPassword,
    updateProfile,
    sendEmailVerification,
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import './CreateAccount.css';

type LocationState = {
    name: string;
    username: string;
    password: string;
    email: string;
    phone: string;
    gender: string;
    birthdate: string;
};

export default function CreateAccountConfirm() {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state as LocationState | undefined;

    // stateが無い場合は入力画面に戻す
    useEffect(() => {
        if (!state) {
        navigate('/create-account', { replace: true });
        }
    }, [state, navigate]);

    if (!state) {
        return null;
    }

    const {
        name,
        username,
        password,
        email,
        phone,
        gender,
        birthdate,
    } = state;

    const handleRegister = async () => {
        try {
        // Firebase 認証ユーザー作成
        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );
        const user = userCredential.user;

        // 表示名更新
        await updateProfile(user, { displayName: name });
        // メール認証送信
        await sendEmailVerification(user);

        // ID トークン取得
        const token = await user.getIdToken();

        // バックエンドにユーザー情報登録
        await fetch('/api/auth/firebase-register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
            uid: user.uid,
            name,
            username,
            email,
            phone,
            gender,
            birthdate,
            token,
            }),
        });

        navigate('/verify-email');
        } catch (error: any) {
        console.error('登録エラー:', error);
        alert('登録に失敗しました：' + error.message);
        }
    };

    const maskedPassword = '●'.repeat(Math.min(password.length, 10));

 return (
  <div className="min-h-screen flex flex-col items-center bg-gray-50 py-10">
    <div className="w-full max-w-md bg-white rounded-lg shadow-md p-8">

      {/* ロゴ */}
      <div className="flex justify-center mb-3">
        <div className="logo-and-space"></div>
      </div>

      {/* タイトル */}
      <h1 className="text-2xl font-bold text-center text-blue-600 mb-6">
        登録内容の確認
      </h1>

      {/* 確認項目 */}
      <div className="space-y-4">
        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">氏名（表示名）</span>
          <span className="text-gray-900">{name || '（未入力）'}</span>
        </div>

        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">ユーザー名</span>
          <span className="text-gray-900">{username}</span>
        </div>

        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">メールアドレス</span>
          <span className="text-gray-900">{email}</span>
        </div>

        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">パスワード</span>
          <span className="text-gray-900">{maskedPassword}</span>
        </div>

        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">電話番号</span>
          <span className="text-gray-900">{phone || '（未入力）'}</span>
        </div>

        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">性別</span>
          <span className="text-gray-900">{gender || '（未選択）'}</span>
        </div>

        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">生年月日</span>
          <span className="text-gray-900">{birthdate || '（未入力）'}</span>
        </div>
      </div>

      {/* ボタン */}
      <div className="flex justify-between mt-8 space-x-4">
        <button
          type="button"
          className="w-1/2 bg-gray-200 text-gray-700 py-2 rounded-md hover:bg-gray-300 transition"
          onClick={() =>
            navigate('/create-account', {
              state: { name, username, password, email, phone, gender, birthdate },
            })
          }
        >
          戻って修正する
        </button>

        <button
          type="button"
          className="w-1/2 bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition"
          onClick={handleRegister}
        >
          この内容で登録する
        </button>
      </div>
    </div>
  </div>
);


}