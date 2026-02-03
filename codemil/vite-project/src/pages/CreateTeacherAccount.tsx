import React, { useState, useRef, useEffect } from 'react';
import './CreateAccount.css';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import './CreateTeacherAccount.css';

export default function CreateTeacherAccount() {
    /* ------------------ ルーター state 型 ------------------ */
    type TeacherLocationState = {
        name?: string;
        realName?: string;
        orgName?: string;
        username?: string;
        password?: string;
        email?: string;
        phone?: string;
        gender?: string;
        birthdate?: string;
    };

    /* ------------------ 通常処理ステート ------------------ */
    const [name, setName] = useState('');
    const [realName, setRealName] = useState('');
    const [orgName, setOrgName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [gender, setGender] = useState('');
    const [birthdate, setBirthdate] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    /* ------ バリデーション・エラーステート ------ */
    const [usernameError, setUsernameError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [isDuplicate, setIsDuplicate] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);

    const nameRef = useRef<HTMLInputElement | null>(null);
    const realNameRef = useRef<HTMLInputElement | null>(null);
    const orgNameRef = useRef<HTMLInputElement | null>(null);
    const usernameRef = useRef<HTMLInputElement | null>(null);
    const passwordRef = useRef<HTMLInputElement | null>(null);
    const confirmPasswordRef = useRef<HTMLInputElement | null>(null);
    const emailRef = useRef<HTMLInputElement | null>(null);
    const phoneRef = useRef<HTMLInputElement | null>(null);

    const scrollToAndFocus = (el?: HTMLInputElement | null) => {
        if (!el) return;
        try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => el.focus(), 250);
        } catch {
        }
    };

    /* ------------- 許可文字の正規表現 ------------- */
    const allowed = /^[A-Za-z0-9!$%&'()*+,.\\\-_|/;:<=>?@\[\\\]^{}~]+$/;

    const removeZenkaku = (value: string): string =>
        value.replace(/[^\x00-\x7F]/g, '');

    /* ───────── 電話番号ユーティリティ ───────── */

    const onlyDigits = (value: string | null | undefined): string => {
        if (!value) return '';
        return value.replace(/\D/g, '');
    };

    const formatPhone = (digits: string): string => {
        if (!digits) return '';

        if (digits.length === 11) {
        if (/^(070|080|090|050)/.test(digits)) {
            // 携帯 & 050: 3-4-4
            return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
        }
        if (/^0800/.test(digits)) {
            // 0800: 4-3-4
            return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
        }
        // その他 11 桁
        return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
        }

        if (digits.length === 10) {
        if (/^0120/.test(digits)) {
            // 0120: 4-3-3
            return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
        }
        // その他 10 桁（3-3-4）
        return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
        }

        return digits;
    };

    const getPhoneMaxLen = (digits: string): number => {
        let maxLen = 11;
        if (/^(070|080|090|050|0800)/.test(digits)) {
        maxLen = 11;
        } else if (/^0120/.test(digits)) {
        maxLen = 10;
        } else if (/^0/.test(digits)) {
        maxLen = 10;
        }
        return maxLen;
    };

    const validatePhoneDigits = (digits: string): string => {
        if (!digits) {
        return '電話番号は必須です';
        }

        if (digits.length !== 10 && digits.length !== 11) {
        return '電話番号は10桁または11桁で入力してください。';
        }

        if (digits.length === 11) {
        if (/^(070|080|090|050|0800)/.test(digits)) {
            return '';
        }
        return '11桁の番号は 070 / 080 / 090 / 050 / 0800 で始まる場合のみ登録できます。';
        }

        if (digits.length === 10) {
        if (/^0120/.test(digits)) {
            return '';
        }
        if (/^(070|080|090|050|0800)/.test(digits)) {
            return '携帯番号・050番号および0800番号は11桁で入力してください。';
        }
        if (/^0/.test(digits)) {
            return '';
        }
        return '10桁の番号は 0120 または市外局番で始まる番号のみ登録できます。';
        }

        return '不正な電話番号です。';
    };

    /* ------------------ 戻り時の値復元 ------------------ */
    useEffect(() => {
        const s = location.state as TeacherLocationState | null;
        if (!s) return;

        if (s.name !== undefined) setName(s.name);
        if (s.realName !== undefined) setRealName(s.realName);
        if (s.orgName !== undefined) setOrgName(s.orgName);
        if (s.username !== undefined) setUsername(s.username);
        if (s.password !== undefined) {
        setPassword(s.password);
        setConfirmPassword(s.password);
        }
        if (s.email !== undefined) setEmail(s.email);
        if (s.phone !== undefined) {
        const d = onlyDigits(s.phone);
        setPhone(d);
        setPhoneError(validatePhoneDigits(d));
        }
        if (s.gender !== undefined) setGender(s.gender);
        if (s.birthdate !== undefined) setBirthdate(s.birthdate);
    }, [location.state]);

    /* ------------------ ハンドラ ------------------ */
    const togglePasswordVisibility = () => setShowPassword((v) => !v);

    const handleUsernameChange = (raw: string) => {
        const value = removeZenkaku(raw);
        setUsername(value);
        if (!allowed.test(value) || value.length < 3 || value.length > 30) {
        setUsernameError('使用できない文字、または長さが不正です');
        setIsDuplicate(false);
        return;
        }
        setUsernameError('');

        if (debounceTimer.current) clearTimeout(debounceTimer.current);
        debounceTimer.current = setTimeout(async () => {
        try {
            const res = await fetch(
            `/api/users/exists?username=${encodeURIComponent(value)}`
            );
            const { exists } = await res.json();
            setIsDuplicate(exists);
        } catch {
            setIsDuplicate(false);
        }
        }, 400);
    };

    const handlePasswordChange = (raw: string) => {
        const value = removeZenkaku(raw);
        setPassword(value);
        if (!allowed.test(value) || value.length < 8 || value.length > 64) {
        setPasswordError('パスワードの形式が不正です');
        } else {
        setPasswordError('');
        }
    };

    const handleEmailChange = (raw: string) => {
        const value = removeZenkaku(raw);
        setEmail(value);
    };

    const handlePhoneChange = (raw: string) => {
        let digits = onlyDigits(raw);
        const maxLen = getPhoneMaxLen(digits);
        if (digits.length > maxLen) {
        digits = digits.slice(0, maxLen);
        }
        setPhone(digits);
        setPhoneError(validatePhoneDigits(digits));
    };

    /* ---------------- フォームの妥当性 ---------------- */
    const isFormValid =
        !usernameError &&
        !passwordError &&
        !isDuplicate &&
        !phoneError &&
        username !== '' &&
        password !== '' &&
        password === confirmPassword &&
        name.trim().length > 0 &&
        realName.trim().length > 0 &&
        orgName.trim().length > 0 &&
        email.trim().length > 0 &&
        phone.trim().length > 0;

    /* ------- ここでは登録しない：確認画面へ遷移するだけ ------- */
    const handleGoConfirm = () => {
        if (!isFormValid) {
        if (!name.trim()) {
            scrollToAndFocus(nameRef.current);
            return;
        }
        if (!realName.trim()) {
            scrollToAndFocus(realNameRef.current);
            return;
        }
        if (!orgName.trim()) {
            scrollToAndFocus(orgNameRef.current);
            return;
        }
        if (!username || usernameError || isDuplicate) {
            scrollToAndFocus(usernameRef.current);
            return;
        }
        if (!email.trim()) {
            scrollToAndFocus(emailRef.current);
            return;
        }
        if (!password || passwordError) {
            scrollToAndFocus(passwordRef.current);
            return;
        }
        if (confirmPassword !== password) {
            scrollToAndFocus(confirmPasswordRef.current);
            return;
        }
        if (!phone.trim() || phoneError) {
            scrollToAndFocus(phoneRef.current);
            return;
        }
        return;
        }

        navigate('/create-teacher-account-confirm', {
        state: {
            name,
            realName,
            orgName,
            username,
            email,
            password,
            phone,
            gender,
            birthdate,
        },
        });
    };

    /* ------------------ JSX ------------------ */
    return (
        <div className="login-wrapper">
        <div className="logo-space"></div>
        <h1 className="login-title">教員アカウント新規登録</h1>

        {/* 氏名（表示名） */}
        <div className="form-group">
            <label>（必須）氏名/表示名</label>
            <input
            type="text"
            placeholder="氏名（表示名）"
            value={name}
            onChange={(e) => setName(e.target.value)}
            ref={nameRef}
            />
            {!name.trim() && <p className="error-text">氏名は必須です</p>}
        </div>

        {/* 本名（必須） */}
        <div className="form-group">
            <label>（必須）本名</label>
            <input
            type="text"
            placeholder="申請者の本名"
            value={realName}
            onChange={(e) => setRealName(e.target.value)}
            ref={realNameRef}
            />
            {!realName.trim() && <p className="error-text">本名は必須です</p>}
        </div>

        {/* 所属先名（必須） */}
        <div className="form-group">
            <label>（必須）所属先名</label>
            <input
            type="text"
            placeholder="学校名/組織名（例: ○○中学校）"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            ref={orgNameRef}
            />
            {!orgName.trim() && <p className="error-text">所属先名は必須です</p>}
        </div>

        {/* ユーザー名 */}
        <div className="form-group">
            <label>（必須）ユーザー名</label>
            <input
            type="text"
            placeholder="ユーザーネーム入力欄"
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            ref={usernameRef}
            />
            <p>3文字以上30文字以下、英数字+特殊のみ使用可能</p>
            {usernameError && <p className="error-text">{usernameError}</p>}
            {isDuplicate && (
            <p className="error-text">※ このユーザー名は既に使われています</p>
            )}
        </div>

        {/* メールアドレス（必須） */}
        <div className="form-group">
            <label>（必須）メールアドレス</label>
            <input
            type="email"
            placeholder="メールアドレス入力欄"
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            ref={emailRef}
            />
            {!email.trim() && (
            <p className="error-text">メールアドレスは必須です</p>
            )}
        </div>

        {/* パスワード */}
        <div className="form-group password-group">
            <label>（必須）パスワード</label>
            <div className="password-wrapper">
            <input
                type={showPassword ? 'text' : 'password'}
                placeholder="パスワード入力欄"
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                ref={passwordRef}
            />
            <button
                type="button"
                className="toggle-password"
                onClick={togglePasswordVisibility}
            >
                {showPassword ? <EyeOff /> : <Eye />}
            </button>
            </div>
            <p>8文字以上64文字以下、英数字+特殊のみ使用可能</p>
            {passwordError && <p className="error-text">{passwordError}</p>}
        </div>

        {/* パスワード確認 */}
        <div className="form-group">
            <label>（必須）パスワードの確認</label>
            <input
            type="password"
            placeholder="確認用パスワード"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            ref={confirmPasswordRef}
            />
            {confirmPassword && password !== confirmPassword && (
            <p className="error-text">パスワードが一致しません</p>
            )}
        </div>

        {/* 電話番号（必須） */}
        <div className="form-group">
            <label>（必須）電話番号</label>
            <input
            type="tel"
            placeholder="電話番号入力欄（例: 090-1234-5678）"
            value={formatPhone(phone)}
            onChange={(e) => handlePhoneChange(e.target.value)}
            ref={phoneRef}
            inputMode="numeric"
            />
            {phoneError && <p className="error-text">{phoneError}</p>}
        </div>

        {/* 性別（任意） */}
        <div className="form-group">
            <label>（任意）性別</label>
            <div className="radio-wrapper">
            {['男性', '女性', 'その他,', '回答しない'].map((g) => (
                <label key={g}>
                <input
                    type="radio"
                    value={g}
                    checked={gender === g}
                    onChange={(e) => setGender(e.target.value)}
                />
                {g}
                </label>
            ))}
            </div>
        </div>

        {/* 生年月日（任意）: カレンダー入力 */}
        <div className="form-group">
            <label>（任意）生年月日</label>
            <div className="birthdate-wrapper">
            <input
                type="date"
                value={birthdate}
                onChange={(e) => setBirthdate(e.target.value)}
                onKeyDown={(e) => {
                if (e.key !== 'Tab') {
                    e.preventDefault();
                }
                }}
                onPaste={(e) => e.preventDefault()}
                onDrop={(e) => e.preventDefault()}
                inputMode="none"
            />
            </div>
        </div>

        {/* 登録ボタン → 確認画面へ */}
        <button
            className="login-button"
            onClick={handleGoConfirm}
        >
            登録ボタン
        </button>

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
    );
}