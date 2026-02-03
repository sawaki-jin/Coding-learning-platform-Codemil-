import React, { useEffect, useRef, useState } from 'react';
import { getAuth } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

type Row = {
  name: string;
  username: string;
  password: string;
  phone: string;
  birthdate: string;
  usernameError: string;
  passwordError: string;
  phoneError: string;
  isDuplicate: boolean;
  showPassword: boolean;
};

const allowed = /^[A-Za-z0-9!$%&'()*+,.\\\-_|/;:<=>?@\[\\\]^{}~]+$/;

const removeZenkaku = (value: string): string =>
  value.replace(/[^\x00-\x7F]/g, '');

/* ───────── 電話番号ユーティリティ ───────── */

// 数字だけ取り出す
function onlyDigits(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/\D/g, '');
}

function formatPhone(digits: string): string {
  if (!digits) return '';

  // 11桁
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

  // 10桁
  if (digits.length === 10) {
    if (/^0120/.test(digits)) {
      // 0120: 4-3-3
      return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
    }
    // その他 10 桁（3-3-4）
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  // それ以外はそのまま
  return digits;
}

// 入力中の最大桁数決定
function getPhoneMaxLen(digits: string): number {
  let maxLen = 11;
  if (/^(070|080|090|050|0800)/.test(digits)) {
    maxLen = 11;
  } else if (/^0120/.test(digits)) {
    maxLen = 10;
  } else if (/^0/.test(digits)) {
    maxLen = 10;
  }
  return maxLen;
}

// 妥当性チェック（エラー文言を返す。OKなら ''）
function validatePhoneDigits(digits: string): string {
  if (!digits) {
    // 任意項目なので未入力はOK
    return '';
  }

  if (digits.length !== 10 && digits.length !== 11) {
    return '電話番号は10桁または11桁で入力してください。';
  }

  // 11桁: 携帯(070/080/090)、050、0800
  if (digits.length === 11) {
    if (/^(070|080|090|050|0800)/.test(digits)) {
      return '';
    }
    return '11桁の番号は 070 / 080 / 090 / 050 / 0800 で始まる場合のみ登録できます。';
  }

  // 10桁
  if (digits.length === 10) {
    if (/^0120/.test(digits)) {
      // 0120 フリーダイヤル
      return '';
    }
    if (/^(070|080|090|050|0800)/.test(digits)) {
      // 携帯・050・0800 の 10 桁は NG（例: 080-xxx-xxxx）
      return '携帯番号・050番号および0800番号は11桁で入力してください。';
    }
    if (/^0/.test(digits)) {
      // その他 0 始まり → 固定電話として許可
      return '';
    }
    return '10桁の番号は 0120 または市外局番で始まる番号のみ登録できます。';
  }

  return '不正な電話番号です。';
}

export default function StudentCreate() {
  const auth = getAuth();
  const nav = useNavigate();

  function blankRow(): Row {
    return {
      name: '',
      username: '',
      password: '',
      phone: '',
      birthdate: '',
      usernameError: '',
      passwordError: '',
      phoneError: '',
      isDuplicate: false,
      showPassword: false,
    };
  }

  const [rows, setRows] = useState<Row[]>([blankRow()]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const debounceRef = useRef<Record<number, any>>({});

  const getToken = async () => {
    const u = auth.currentUser;
    if (!u) throw new Error('not-auth');
    return u.getIdToken();
  };

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch('/api/teachers/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('not-teacher');
      } catch {
        nav('/', { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // トースト自動消去
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (i: number, k: keyof Row, v: string | boolean) => {
    setRows((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [k]: v } as Row;
      return next;
    });
  };

  const onUsernameChange = (i: number, raw: string) => {
    const value = removeZenkaku(raw);
    update(i, 'username', value);
    if (!allowed.test(value) || value.length < 3 || value.length > 30) {
      update(i, 'usernameError', '使用できない文字、または長さが不正です');
      update(i, 'isDuplicate', false);
      return;
    } else {
      update(i, 'usernameError', '');
    }
    if (debounceRef.current[i]) clearTimeout(debounceRef.current[i]);
    debounceRef.current[i] = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/users/exists?username=${encodeURIComponent(value)}`
        );
        const { exists } = await res.json();
        update(i, 'isDuplicate', !!exists);
      } catch {
        update(i, 'isDuplicate', false);
      }
    }, 400);
  };

  const onPasswordChange = (i: number, raw: string) => {
    const value = removeZenkaku(raw);
    update(i, 'password', value);
    if (!allowed.test(value) || value.length < 8 || value.length > 64) {
      update(i, 'passwordError', 'パスワードの形式が不正です');
    } else {
      update(i, 'passwordError', '');
    }
  };

  const togglePasswordVisible = (i: number) => {
    setRows((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], showPassword: !next[i].showPassword };
      return next;
    });
  };

  // 電話番号入力
  const onPhoneChange = (i: number, raw: string) => {
    let digits = onlyDigits(raw);
    const maxLen = getPhoneMaxLen(digits);
    if (digits.length > maxLen) {
      digits = digits.slice(0, maxLen);
    }
    const err = validatePhoneDigits(digits);
    update(i, 'phone', digits);
    update(i, 'phoneError', err);
  };

  const addRow = () => setRows((prev) => [...prev, blankRow()]);
  const delRow = (i: number) =>
    setRows((prev) => prev.filter((_, idx) => idx !== i));

  const submit = async () => {
    for (const r of rows) {
      if (!r.name || !r.username || !r.password || !r.birthdate) {
        setToast('未入力または誕生日形式エラーがあります');
        return;
      }
      if (
        r.usernameError ||
        r.passwordError ||
        r.isDuplicate ||
        r.phoneError
      ) {
        setToast('ユーザー名・パスワードまたは電話番号にエラーがあります');
        return;
      }
    }
    try {
      setSubmitting(true);
      const token = await getToken();
      const payload = {
        students: rows.map((r) => ({
          name: r.name,
          username: r.username,
          password: r.password,
          birthdate: r.birthdate,
          phone: r.phone ?? '',
        })),
      };
      const res = await fetch('/api/teachers/students/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || '作成に失敗しました');
      setToast(`作成完了 (${data.created?.length ?? 0}件)`);
      setRows([blankRow()]);
    } catch (e: any) {
      console.error(e);
      setToast(`エラー: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-4">読み込み中…</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* ヘッダー */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => nav(-1)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-white border border-slate-200 text-sm shadow-sm hover:bg-slate-50 transition"
            >
              ← 戻る
            </button>
            <h1 className="text-2xl font-semibold text-slate-800">
              生徒アカウント一括作成
            </h1>
          </div>
        </div>

        {/* 行リスト */}
        <div className="space-y-4">
          {rows.map((r, i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-lg p-4 grid gap-4 md:grid-cols-12 items-start"
            >
              {/* 氏名 */}
              <div className="md:col-span-4">
                <label className="block text-xs text-slate-500 mb-3">氏名</label>
                <input
                  className="w-full border border-slate-200 rounded-md px-3 py-2 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-100"
                  placeholder="山田太郎"
                  value={r.name}
                  onChange={(e) => update(i, 'name', e.target.value)}
                />
              </div>

              {/* ユーザー名 */}
              <div className="md:col-span-4">
                <label className="block text-xs text-slate-500 mb-3">
                  ユーザー名
                </label>
                <input
                  className="w-full border border-slate-200 rounded-md px-3 py-2 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-100"
                  placeholder="username"
                  value={r.username}
                  onChange={(e) => onUsernameChange(i, e.target.value)}
                />
              </div>

              {/* パスワード */}
              <div className="md:col-span-4">
                <label className="block text-xs text-slate-500 mb-3">
                  パスワード（8〜64）
                </label>
                <div className="relative">
                  <input
                    className="w-full border border-slate-200 rounded-md px-3 py-2 pr-10 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-100"
                    type={r.showPassword ? 'text' : 'password'}
                    placeholder="パスワード入力欄"
                    value={r.password}
                    onChange={(e) => onPasswordChange(i, e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => togglePasswordVisible(i)}
                    className="
                      absolute right-2 top-1/2 -translate-y-1/2
                      bg-transparent border-none p-0
                      text-slate-400 hover:text-slate-600
                    "
                    tabIndex={-1}
                  >
                    {r.showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* 電話（任意） */}
              <div className="md:col-span-5">
                <label className="block text-xs text-slate-500 mb-3">
                  電話（任意）
                </label>
                <input
                  className="w-full border border-slate-200 rounded-md px-3 py-2 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-100"
                  type="tel"
                  inputMode="numeric"
                  placeholder="090-1234-5678"
                  value={formatPhone(r.phone)}
                  onChange={(e) => onPhoneChange(i, e.target.value)}
                />
              </div>

              {/* 誕生日：カレンダーのみ */}
              <div className="md:col-span-6">
                <label className="block text-xs text-slate-500 mb-3">
                  誕生日
                </label>
                <input
                  type="date"
                  className="w-full border border-slate-200 rounded-md px-3 py-2 bg-white text-sm focus:outline-none"
                  value={r.birthdate}
                  onChange={(e) => update(i, 'birthdate', e.target.value)}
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

              {/* 削除ボタン */}
              <div className="md:col-span-1 flex items-end justify-end">
                <button
                  className="px-3 py-2 rounded-md border border-slate-200 text-sm bg-white hover:bg-slate-50"
                  onClick={() => delRow(i)}
                >
                  －
                </button>
              </div>

              {/* エラー表示 */}
              {(r.usernameError ||
                (r.isDuplicate && !r.usernameError) ||
                r.passwordError ||
                r.phoneError) && (
                <div className="md:col-span-12 col-span-1 pt-3 border-t border-slate-100">
                  <div className="mt-3 text-sm space-y-1 text-rose-700">
                    {r.usernameError && <div>{r.usernameError}</div>}
                    {r.isDuplicate && !r.usernameError && (
                      <div>※ このユーザー名は既に使われています</div>
                    )}
                    {r.passwordError && <div>{r.passwordError}</div>}
                    {r.phoneError && <div>{r.phoneError}</div>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 操作ボタン */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <div>
            <button
              className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 bg-white text-sm shadow-sm hover:bg-slate-50 transition"
              onClick={addRow}
            >
              ＋ 追加
            </button>
          </div>
          <div>
            <button
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm disabled:opacity-60"
              disabled={submitting}
              onClick={submit}
            >
              {submitting ? '作成中…' : 'まとめて作成'}
            </button>
          </div>
        </div>

        {/* トースト */}
        {toast && (
          <div
            className="fixed bottom-4 right-4 bg-black/80 text-white text-sm px-4 py-2 rounded shadow"
            role="status"
            aria-live="polite"
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}