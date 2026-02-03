/* ------------------------------  ChangeEmail.tsx  ------------------------------ */
import { useState,useCallback,useEffect } from 'react';
import {
    getAuth,
    EmailAuthProvider,
    reauthenticateWithCredential,
    verifyBeforeUpdateEmail,
    User,
    onAuthStateChanged
} from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff } from 'lucide-react';

interface ApiProfile {    // YYYY-MM-DD
    authority: string;
}

export default function ChangeEmail() {
    const [profile, setProfile] = useState<ApiProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentPwd, setCurrentPwd]   = useState('');
    const [newEmail,   setNewEmail]     = useState('');
    const [showPwd,    setShowPwd]      = useState(false);
    const [pwdError,   setPwdError]     = useState('');
    const navigate = useNavigate();
    const auth = getAuth();

    /* --- プロフィール取得 --- */
    const fetchProfile = useCallback(async (user: User) => {
        const token = await user.getIdToken();
        const res = await fetch('/api/profile', {
        headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
        console.error('プロフィール取得失敗', await res.text());
        setLoading(false);
        return;
        }
        setProfile(await res.json());
        setLoading(false);
    }, []);

    /* --- Auth 監視 --- */
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, user => {
        if (user) void fetchProfile(user);
        else setLoading(false);
        });
        return unsub;
    }, [auth, fetchProfile]);

    /* --- 許可文字 --- */
    const allowed = /^[A-Za-z0-9!$%&'()*+,.\\\-_|/;:<=>?@\[\]^{}~]+$/;

    const removeZenkaku = (v: string): string =>
        v.replace(/[^\x00-\x7F]/g, '');

    const handlePwdChange = (raw: string) => {
        const v = removeZenkaku(raw);
        setCurrentPwd(v);
        if (!allowed.test(v) || v.length < 8 || v.length > 64) {
        setPwdError('パスワードの形式が不正です');
        } else {
        setPwdError('');
        }
    };

    const submit = async () => {
        if (!auth.currentUser) return;
        if (pwdError) return alert('パスワードを修正してください');
        try {
        const cred = EmailAuthProvider.credential(auth.currentUser.email!, currentPwd);
        await reauthenticateWithCredential(auth.currentUser, cred);
        await verifyBeforeUpdateEmail(auth.currentUser, newEmail, {
            url: `${window.location.origin}/email-verified?new=${encodeURIComponent(newEmail)}`,
        });
        alert('確認メールを送信しました。リンクを開いて完了してください');
        navigate('/profile');
        } catch (e: any) {
            const msg = e.code === 'auth/email-already-in-use'
            ? 'このメールアドレスは既に使用されています'
            : e.code === 'auth/invalid-email'
            ? 'メールアドレスの形式が不正です'
            : e.message;
            alert('変更失敗: ' + msg);
        }
    };

    if (loading) return <p>読み込み中…</p>;
    if (profile?.authority === 'student') {
        return (
            <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-[9999]">
                <div className="bg-white rounded-lg p-8 shadow-lg text-center">
                    <h2 className="text-xl font-bold mb-4">権限がありません</h2>
                    <p>このアカウントはメールアドレスの変更操作はできません。</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-sm mx-auto p-6 space-y-4 min-h-screen">
            <h2 className="text-xl font-bold">メールアドレス変更</h2>

            {/* 現在パスワード */}
            <div className="password-wrapper">
                <Input
                    type={showPwd ? 'text' : 'password'}
                    placeholder="現在のパスワード"
                    value={currentPwd}
                    onChange={e => handlePwdChange(e.target.value)}
                />
                <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPwd(v => !v)}
                >
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
            {pwdError && <p className="text-red-600 text-sm">{pwdError}</p>}

            <Input
                type="email"
                placeholder="新しいメールアドレス"
                value={newEmail}
                onChange={e => setNewEmail(removeZenkaku(e.target.value))}
            />

            <Button
                onClick={submit}
                disabled={!!pwdError || !newEmail || profile?.authority === 'student'}
            >
                変更
            </Button>
        </div>
    );
}