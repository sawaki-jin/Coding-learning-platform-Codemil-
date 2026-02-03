/* ----------------------------  ChangePassword.tsx  ----------------------------- */
import { useState } from 'react';
import {
    getAuth,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword,
} from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff } from 'lucide-react';

export default function ChangePassword() {
    const [currentPwd, setCurrentPwd] = useState('');
    const [newPwd, setNewPwd] = useState('');
    const [showCur, setShowCur] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [curError, setCurError] = useState('');
    const [newError, setNewError] = useState('');
    const navigate = useNavigate();
    const auth = getAuth();

    /* --- 許可文字 --- */
    const allowed = /^[A-Za-z0-9!$%&'()*+,.\\\-_|/;:<=>?@\[\]^{}~]+$/;

    const removeZenkaku = (v: string): string =>
        v.replace(/[^\x00-\x7F]/g, '');

    const validate = (v: string) =>
        allowed.test(v) && v.length >= 8 && v.length <= 64;

    const handleCur = (raw: string) => {
        const v = removeZenkaku(raw);
        setCurrentPwd(v);
        setCurError(validate(v) ? '' : 'パスワードの形式が不正です');
    };
    const handleNew = (raw: string) => {
        const v = removeZenkaku(raw);
        setNewPwd(v);
        setNewError(validate(v) ? '' : 'パスワードの形式が不正です');
    };

    const submit = async () => {
        if (!auth.currentUser) return;
        if (curError || newError) return alert('パスワードを修正してください');
        try {
        const cred = EmailAuthProvider.credential(
            auth.currentUser.email!,
            currentPwd
        );
        await reauthenticateWithCredential(auth.currentUser, cred);
        await updatePassword(auth.currentUser, newPwd);

        const token = await auth.currentUser.getIdToken();
        await fetch('/api/profile/password', {
            method: 'PUT',
            headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ passwordHash: newPwd }),
        });
        alert('パスワードを変更しました');
        navigate('/profile');
        } catch (e: any) {
        alert('変更失敗: ' + e.message);
        }
    };

    const disabled = !!curError || !!newError || !currentPwd || !newPwd;

    return (
        <div className="max-w-sm mx-auto p-6 space-y-4 min-h-screen">
        <h2 className="text-xl font-bold">パスワード変更</h2>

        {/* 現在パスワード */}
        <div className="password-wrapper">
            <Input
            type={showCur ? 'text' : 'password'}
            placeholder="現在のパスワード"
            value={currentPwd}
            onChange={(e) => handleCur(e.target.value)}
            />
            <button
            type="button"
            className="toggle-password"
            onClick={() => setShowCur((v) => !v)}
            >
            {showCur ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
        {curError && <p className="text-red-600 text-sm">{curError}</p>}

        {/* 新パスワード */}
        <div className="password-wrapper">
            <Input
            type={showNew ? 'text' : 'password'}
            placeholder="新しいパスワード"
            value={newPwd}
            onChange={(e) => handleNew(e.target.value)}
            />
            <button
            type="button"
            className="toggle-password"
            onClick={() => setShowNew((v) => !v)}
            >
            {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
        <p>8文字以上64文字以下、英数字+特殊のみ使用可能</p>
        {newError && <p className="text-red-600 text-sm">{newError}</p>}

        <Button onClick={submit} disabled={disabled}>
            変更
        </Button>
        </div>
    );
}