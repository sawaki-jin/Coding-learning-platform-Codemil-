import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    createUserWithEmailAndPassword,
    updateProfile,
    sendEmailVerification,
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import './CreateAccount.css';

type TeacherLocationState = {
    name: string;
    realName: string;
    orgName: string;
    username: string;
    password: string;
    email: string;
    phone: string;
    gender: string;
    birthdate: string;
};

export default function CreateTeacherAccountConfirm() {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state as TeacherLocationState | undefined;

    const [submitting, setSubmitting] = useState(false);

    // 直接URL叩かれたときは入力画面に戻す
    useEffect(() => {
        if (!state) {
        navigate('/create-teacher-account', { replace: true });
        }
    }, [state, navigate]);

    if (!state) return null;

    const {
        name,
        realName,
        orgName,
        username,
        password,
        email,
        phone,
        gender,
        birthdate,
    } = state;

    const handleRegister = async () => {
        if (submitting) return;
        setSubmitting(true);

        try {
        // 1) Firebase Authでアカウント作成
        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );
        const user = userCredential.user;

        await updateProfile(user, { displayName: name || realName });
        await sendEmailVerification(user);

        const token = await user.getIdToken();

        // 2) 既存バックエンドの登録処理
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

        // 3) 教員アカウントも同時発行 (/api/teachers)
        {
            const resTeacher = await fetch('/api/teachers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ org_name: orgName }),
            });
            if (!resTeacher.ok) {
            const txt = await resTeacher.text();
            throw new Error(`教員アカウント作成に失敗しました: ${txt}`);
            }
        }

        // 4) contactにも自動送信（teacher_account）
        {
            const resContact = await fetch('/api/contact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                name: name || realName,
                nameKana: '',
                email,
                contactType: 'teacher_account',
                message:
                '対象はアカウント登録されていないユーザーからの申請者です。',
                real_name: realName,
                phone,
                org_name: orgName,
            }),
            });
            if (!resContact.ok) {
            const txt = await resContact.text();
            throw new Error(`問い合わせ送信に失敗しました: ${txt}`);
            }
        }

        // 5) メール確認画面へ
        navigate('/verify-email');
        } catch (error: any) {
        console.error('登録エラー:', error);
        alert('登録に失敗しました：' + error.message);
        } finally {
        setSubmitting(false);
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
        教員アカウント登録内容の確認
      </h1>

      {/* 確認項目 */}
      <div className="space-y-4">
        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">氏名（表示名）</span>
          <span className="text-gray-900">{name || '（未入力）'}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">本名</span>
          <span className="text-gray-900">{realName}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="font-semibold text-gray-700">所属先名</span>
          <span className="text-gray-900">{orgName}</span>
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
          <span className="text-gray-900">{phone}</span>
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
            navigate('/create-teacher-account', {
              state: { name, realName, orgName, username, password, email, phone, gender, birthdate },
            })
          }
        >
          戻って修正する
        </button>

        <button
          type="button"
          className="w-1/2 bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition"
          onClick={handleRegister}
          disabled={submitting}
        >
          {submitting ? '登録中…' : 'この内容で登録する'}
        </button>
      </div>
    </div>
  </div>
);

}