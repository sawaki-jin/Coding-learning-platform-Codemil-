import { useEffect, useState, useCallback } from 'react';
import {
  getAuth,
  onAuthStateChanged,
  User,
  GoogleAuthProvider,
  linkWithPopup,
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { useNavigate, Link } from 'react-router-dom';
import EditableField from '../components/EditableField';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff } from 'lucide-react';
import './Profile.css';

interface ApiProfile {
  displayName: string | null;
  username: string | null;
  email: string | null;
  phone: string | null;
  birthDate: string | null;
  authority: string;
  googleLinked: boolean;
  avatarImageId?: number | null;
  avatarFilename?: string | null;
  backgroundId?: number | null;
  backgroundFilename?: string | null;
}

type ImageItem = { imageId: number; name: string; filename: string };
type BgItem = { backgroundId: number; name: string; filename: string };

type ShopProduct = {
  productId: number;
  productName: string;
  productType: string; // "icon" | "background" | ...
  coinRequire: number;
  imageId: number | null;
  backgroundId: number | null;
  imageFilename: string | null;
  backgroundFilename: string | null;
  owned: boolean;
};
type ShopResponse = { coin: number; products: ShopProduct[] };

/* ───────── 電話番号ユーティリティ ───────── */

// 数字だけ取り出す
function onlyDigits(value: string | null | undefined): string {
  if (!value) return '';
  const half = toHalfWidth(value);
  return half.replace(/\D/g, '');
}

// 表示用：ハイフン付与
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
    // その他 10 桁（シンプルに 3-3-4）
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  return digits;
}

// 妥当性チェック + 正規化（DB には digits だけ）
function validateAndNormalizePhone(inputDigits: string): {
  ok: boolean;
  message: string;
  normalized?: string;
} {
  const half = toHalfWidth(inputDigits);
  const digits = onlyDigits(half);

  if (!digits) {
    // 空はOK（削除扱い）
    return { ok: true, message: '', normalized: '' };
  }

  if (digits.length !== 10 && digits.length !== 11) {
    return {
      ok: false,
      message: '電話番号は10桁または11桁で入力してください。',
    };
  }

  // 11桁: 携帯(070/080/090)、050、0800
  if (digits.length === 11) {
    if (/^(070|080|090|050|0800)/.test(digits)) {
      return { ok: true, message: '', normalized: digits };
    }
    return {
      ok: false,
      message:
        '11桁の番号は 070 / 080 / 090 / 050 / 0800 で始まる場合のみ登録できます。',
    };
  }

  // 10桁
  if (digits.length === 10) {
    if (/^0120/.test(digits)) {
      // 0120 フリーダイヤル
      return { ok: true, message: '', normalized: digits };
    }
    if (/^(070|080|090|050|0800)/.test(digits)) {
      return {
        ok: false,
        message:
          '携帯番号・050番号および0800番号は11桁で入力してください。',
      };
    }
    if (/^0/.test(digits)) {
      return { ok: true, message: '', normalized: digits };
    }

    return {
      ok: false,
      message: '10桁の電話番号は 0120 または市外局番で始まる番号のみ登録できます。',
    };
  }

  return { ok: false, message: '不正な電話番号です。' };
}

// 入力中の整形：プレフィックスで最大桁数を決める
function sanitizePhoneDraft(raw: string, _prev: string): string {
  const half = toHalfWidth(raw);
  let digits = half.replace(/\D/g, '');

  let maxLen = 11;
  if (/^(070|080|090|050|0800)/.test(digits)) {
    maxLen = 11;
  } else if (/^0120/.test(digits)) {
    maxLen = 10;
  } else if (/^0/.test(digits)) {
    maxLen = 10;
  }

  if (digits.length > maxLen) {
    digits = digits.slice(0, maxLen);
  }

  const formatted = formatPhone(digits);
  return formatted || digits;
}

function toHalfWidth(value: string): string {
  return value
    // 全角英数・記号（FF01〜FF5E） → charCode - 0xFEE0
    .replace(/[\uFF01-\uFF5E]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)
    )
    // 全角スペース → 半角スペース
    .replace(/\u3000/g, ' ');
}

/* ──────────────────────────────────────── */

export default function Profile() {
  const [profile, setProfile] = useState<ApiProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // 本登録モーダル関連
  const [showWarn, setShowWarn] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showRegisterPwd, setShowRegisterPwd] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  // 画像変更モーダル関連
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  const [showBgModal, setShowBgModal] = useState(false);
  const [backgrounds, setBackgrounds] = useState<BgItem[]>([]);
  const [selectedBgId, setSelectedBgId] = useState<number | null>(null);
  const [savingBg, setSavingBg] = useState(false);

  const [modalNotice, setModalNotice] = useState<string>('');
  const flashNotice = useCallback((msg: string) => {
    setModalNotice(msg);
    window.setTimeout(() => setModalNotice(''), 1800);
  }, []);

  const [productByImageId, setProductByImageId] = useState<Map<number, ShopProduct>>(new Map());
  const [productByBackgroundId, setProductByBackgroundId] = useState<Map<number, ShopProduct>>(new Map());

  const auth = getAuth();
  const navigate = useNavigate();

  /* --- 許可文字（ユーザーネーム・パスワード） --- */
  const allowed = /^[A-Za-z0-9!$%&'()*+,.\\\-_|/;:<=>?@\[\]^{}~]+$/;

  const removeZenkaku = (v: string): string =>
    toHalfWidth(v).replace(/[^\x00-\x7F]/g, '');

  const validatePassword = (v: string) =>
    allowed.test(v) && v.length >= 8 && v.length <= 64;

  const sanitizeUsernameDraft = (raw: string, _prev: string): string => {
    const half = toHalfWidth(raw);
    return half.replace(
      /[^A-Za-z0-9!$%&'()*+,.\\\-_|/;:<=>?@\[\]^{}~]/g,
      ''
    );
  };

  /* 共通fetch */
  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const token = await auth.currentUser!.getIdToken();
      const headers: HeadersInit = {
        ...(init.headers || {}),
        Authorization: `Bearer ${token}`,
      };
      if ((init as any).body && !(headers as any)['Content-Type']) {
        (headers as any)['Content-Type'] = 'application/json';
      }
      return fetch(url, { ...init, headers });
    },
    [auth]
  );

  const loadShopMaps = useCallback(async () => {
    const res = await authFetch('/api/shop');
    if (!res.ok) throw new Error(await res.text());
    const data: ShopResponse = await res.json();

    const imgMap = new Map<number, ShopProduct>();
    const bgMap = new Map<number, ShopProduct>();

    for (const p of data.products ?? []) {
      if (p.imageId != null) imgMap.set(Number(p.imageId), p);
      if (p.backgroundId != null) bgMap.set(Number(p.backgroundId), p);
    }

    setProductByImageId(imgMap);
    setProductByBackgroundId(bgMap);
  }, [authFetch]);

  /* プロフィール取得 */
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
    const data: ApiProfile = await res.json();
    setProfile(data);
    setLoading(false);
  }, []);

  /* Auth 監視 */
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) void fetchProfile(user);
      else setLoading(false);
    });
    return unsub;
  }, [auth, fetchProfile]);

  /* 汎用 PATCH */
  const updateField = async (field: string, value: string | number) => {
    const res = await authFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ [field]: value }),
    });
    if (res.ok) {
      window.location.reload();
    }
    return res.ok;
  };

  /* ユーザーネーム保存（全角除去＋バリデーション） */
  const saveUsername = async (v: string) => {
    const clean = removeZenkaku(v);

    if (!allowed.test(clean) || clean.length < 3 || clean.length > 30) {
      return '使用できない文字、または長さが不正です';
    }
    try {
      const dup = await fetch(
        `/api/users/exists?username=${encodeURIComponent(clean)}`
      ).then((r) => r.json());
      if (dup.exists) return '※ このユーザーネームは既に使われています';
    } catch {
      return '重複チェックに失敗しました';
    }
    const ok = await updateField('username', clean);
    if (ok) {
      setProfile((p) => (p ? { ...p, username: clean } : p));
      window.location.reload();
    }
    return '';
  };

  /* Google 連携 */
  const handleLinkGoogle = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return alert('再ログインしてください');
      const provider = new GoogleAuthProvider();
      const { user } = await linkWithPopup(currentUser, provider);

      const token = await user.getIdToken();
      await fetch('/api/auth/firebase-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, email: user.email, token }),
      });
      await fetchProfile(user);
    } catch (e: any) {
      alert('紐付け失敗: ' + e.message);
    }
  };

  /* 本登録: メール送信処理 */
  const handleEmailRegister = async () => {
    const email = removeZenkaku(newEmail.trim());
    const pwd = removeZenkaku(newPw);

    setNewEmail(email);
    setNewPw(pwd);
    setFormMsg('');

    if (!email.match(/^[\w.\-+]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/)) {
      setFormMsg('メールアドレスの形式が不正です');
      return;
    }
    if (!validatePassword(pwd)) {
      setFormMsg('パスワードの形式が不正です');
      return;
    }

    const isValidDateString = (value: string) => {
      const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return false;

      const year = Number(m[1]);
      const month = Number(m[2]);
      const day = Number(m[3]);

      const d = new Date(year, month - 1, day);
      return (
        d.getFullYear() === year &&
        d.getMonth() === month - 1 &&
        d.getDate() === day
      );
    };

    try {
      const user = auth.currentUser;
      if (!user) throw new Error('再ログインしてください');

      const cred = EmailAuthProvider.credential(user.email!, pwd);
      await reauthenticateWithCredential(user, cred);
      await verifyBeforeUpdateEmail(user, email);

      setFormMsg(
        '✅ 認証メールを送信しました。リンクをクリックして本登録を完了してください。'
      );
    } catch (e: any) {
      setFormMsg('送信失敗: ' + e.message);
    }
  };

  /* 画像候補の取得（モーダルを開く直前にロード） */
  const openAvatarModal = async () => {
    try {
      setModalNotice('');
      await loadShopMaps();

      const res = await authFetch('/api/profile/images');
      if (!res.ok) throw new Error(await res.text());
      const list: ImageItem[] = await res.json();
      setImages(list);
      setSelectedImageId(profile?.avatarImageId ?? null);
      setShowAvatarModal(true);
    } catch (e) {
      alert('画像一覧の取得に失敗しました');
    }
  };

  /* 画像保存 */
  const saveAvatar = async () => {
    if (selectedImageId == null) {
      setShowAvatarModal(false);
      return;
    }
    try {
      setSavingAvatar(true);

      const prod = productByImageId.get(selectedImageId);
      if (prod && !prod.owned) {
        flashNotice('購入されていません。');
        return;
      }

      const ok = await updateField('imageId', selectedImageId);
      if (!ok) throw new Error('更新失敗');

      const picked = images.find((it) => it.imageId === selectedImageId);
      setProfile((p) =>
        p
          ? {
              ...p,
              avatarImageId: selectedImageId,
              avatarFilename: picked ? picked.filename : p.avatarFilename,
            }
          : p
      );
      setShowAvatarModal(false);
      window.location.reload();
    } catch (e: any) {
      alert('更新に失敗しました: ' + e.message);
    } finally {
      setSavingAvatar(false);
    }
  };

  /* 画面描画 */
  if (loading) return <p>読み込み中…</p>;
  if (!profile) return <p>ユーザ情報を取得できませんでした。</p>;

  const avatarSrc = `/${profile.avatarFilename || 'default.png'}`;

  const openBgModal = async () => {
    try {
      setModalNotice('');
      await loadShopMaps();

      const res = await authFetch('/api/profile/backgrounds');
      if (!res.ok) throw new Error(await res.text());
      const list: BgItem[] = await res.json();
      const withNone = [{ backgroundId: -1, name: 'なし', filename: '' }, ...list];
      setBackgrounds(withNone);
      setSelectedBgId(profile?.backgroundId ?? -1);
      setShowBgModal(true);
    } catch {
      alert('背景一覧の取得に失敗しました');
    }
  };

  const saveBg = async () => {
    try {
      setSavingBg(true);

      // -1 は「なし」なので購入判定不要
      if (selectedBgId != null && selectedBgId !== -1) {
        const prod = productByBackgroundId.get(selectedBgId);
        if (prod && !prod.owned) {
          flashNotice('購入されていません。');
          return;
        }
      }

      const toSave: number | null = selectedBgId === -1 ? null : selectedBgId!;
      const ok = await updateField('backgroundId', toSave as any);
      if (!ok) throw new Error('更新失敗');

      const picked = backgrounds.find((b) => b.backgroundId === selectedBgId);
      setProfile((p) =>
        p
          ? {
              ...p,
              backgroundId: toSave,
              backgroundFilename: toSave ? picked?.filename ?? p.backgroundFilename : null,
            }
          : p
      );
      setShowBgModal(false);
    } catch (e: any) {
      alert('背景の保存に失敗しました: ' + e.message);
    } finally {
      setSavingBg(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8">
      <div className="max-w-xl mx-auto px-6 bg-white rounded-xl shadow-lg p-8 relative">
        <div className="absolute left-4 top-16 w-3 h-3 bg-white rounded-full shadow-inner border border-gray-300"></div>
        <div className="absolute left-4 top-32 w-3 h-3 bg-white rounded-full shadow-inner border border-gray-300"></div>
        <div className="absolute top-0 left-12 w-px h-full bg-red-200 opacity-40"></div>

        <h1 className="text-xl font-semibold text-center mb-6">プロフィール</h1>
        <div className="pt-4 border-t border-gray-200 ml-8 mb-4" />

        {/* ====== プロフィール画像 + 背景プレビュー（中央重ね） ====== */}
        <div className="pl-8 ml-8 mb-6">
          <div className="relative w-full h-28 rounded-lg border border-gray-200 overflow-hidden bg-gray-50">
            {/* 背景 */}
            {profile?.backgroundFilename ? (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `url(/${profile.backgroundFilename})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400">
                （背景なし）
              </div>
            )}

            {/* アバター：中央に重ねる */}
            <img
              src={avatarSrc}
              alt="avatar"
              className="
                absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
                w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover
                border border-gray-200 ring-2 ring-white bg-white shadow-md
              "
              onError={(e) => {
                const el = e.currentTarget as HTMLImageElement;
                el.src = '/default.png';
              }}
            />
          </div>

          {/* 操作ボタン */}
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={openAvatarModal}>
              画像を変更
            </Button>
            <Button size="sm" variant="secondary" onClick={openBgModal}>
              背景を変更
            </Button>
          </div>
        </div>

        {/* 既存コンテンツ */}
        <div className="space-y-4 pl-8 ml-8">
          {profile.authority !== 'student' ? (
            <EditableField
              label="表示名"
              value={profile.displayName}
              onSave={async (v) => {
                const ok = await updateField('displayName', v);
                if (ok) setProfile((p) => (p ? { ...p, displayName: v } : p));
                return '';
              }}
            />
          ) : (
            <div className="flex items-center">
              <span className="w-24 text-gray-700">表示名</span>
              <span className="ml-10">{profile.displayName || '未設定'}</span>
            </div>
          )}

          <EditableField
            label="ユーザーネーム"
            value={profile.username}
            onSave={saveUsername}
            sanitizeDraft={sanitizeUsernameDraft}
          />

          {/* ==== 電話番号==== */}
          <EditableField
            label="電話番号"
            type="tel"
            value={profile.phone}
            inputMode="numeric"
            formatDisplay={(v) => {
              const d = onlyDigits(v);
              return d ? formatPhone(d) : '（未設定）';
            }}
            getDraftFromValue={(v) => {
              const d = onlyDigits(v);
              return d ? formatPhone(d) : '';
            }}
            sanitizeDraft={sanitizePhoneDraft}
            // 保存時チェック
            onSave={async (draft) => {
              const { ok, message, normalized } = validateAndNormalizePhone(draft);
              if (!ok) return message;

              const toSave = normalized ?? '';
              const success = await updateField('phone', toSave);
              if (success) {
                setProfile((p) => (p ? { ...p, phone: toSave === '' ? null : toSave } : p));
              }
              return success ? '' : '電話番号の更新に失敗しました。';
            }}
          />

          {profile.authority !== 'student' ? (
            <EditableField
              label="生年月日"
              type="date"
              value={profile.birthDate ?? ''}
              preventTyping
              onSave={async (v) => {
                const ok = await updateField('birthDate', v);
                if (ok) {
                  setProfile((p) => (p ? { ...p, birthDate: v === '' ? null : v } : p));
                }
                return '';
              }}
            />
          ) : (
            <div className="flex items-center">
              <span className="w-24 text-gray-700">生年月日</span>
              <span className="ml-10">{profile.birthDate || '未設定'}</span>
            </div>
          )}

          {/* メール表示用のスペーサー（元コード踏襲） */}
          <div className="text-sm space-y-3 pl-6"></div>
        </div>

        <div className="text-sm space-y-3">
          <div className="flex justify-between items-center pl-8 ml-8">
            <span className="text-gray-700">メール</span>
            {profile.authority !== 'student' ? (
              <>
                <span>{profile.email ?? '未設定'}</span>
                <Link to="/change-email" className="text-blue-500 underline">
                  変更
                </Link>
              </>
            ) : (
              <>
                <span className="text-red-500">未登録</span>
                {!showWarn && !showForm && (
                  <Button size="sm" className="text-white" onClick={() => setShowWarn(true)}>
                    本登録へ進む
                  </Button>
                )}
              </>
            )}
          </div>

          <div className="flex justify-end">
            <Link to="/change-password" className="text-blue-500 underline">
              パスワード変更
            </Link>
          </div>
        </div>

        {profile.authority !== 'student' &&
          (profile.googleLinked ? (
            <p className="text-green-600 text-sm pl-6 ml-8">✅ Google と紐付け済み</p>
          ) : (
            <Button
              className="w-full bg-[#4285f4] hover:bg-[#357ae8] text-white py-2 rounded-md text-sm"
              onClick={handleLinkGoogle}
            >
              Google と紐付ける
            </Button>
          ))}
      </div>

      {/* ========= モーダル 1: 注意書き ========= */}
      {showWarn && (
        <div
          className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          aria-modal="true"
          role="dialog"
        >
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="font-bold mb-2">本登録について</h2>
            <p className="mb-4 text-sm">
              本登録を行うとメールアドレス認証が必要になります。また、生徒用アカウントから通常アカウントに移行することになります。よろしいですか？
            </p>
            <p className="mb-4 text-sm text-red-500">この操作は必ず教員の許可を得て行ってください。</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowWarn(false)}>
                キャンセル
              </Button>
              <Button
                onClick={() => {
                  setShowWarn(false);
                  setShowForm(true);
                }}
              >
                続ける
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========= モーダル 2: メール入力 ========= */}
      {showForm && (
        <div
          className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          aria-modal="true"
          role="dialog"
        >
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="font-bold mb-2">メールアドレス登録</h2>
            <input
              className="border w-full p-2 mb-2"
              placeholder="you@example.com"
              value={newEmail}
              type="email"
              onChange={(e) => setNewEmail(removeZenkaku(e.target.value))}
            />
            <div className="password-wrapper mb-2">
              <input
                type={showRegisterPwd ? 'text' : 'password'}
                className="border w-full p-2 pr-10"
                placeholder="現在のパスワード"
                value={newPw}
                onChange={(e) => setNewPw(removeZenkaku(e.target.value))}
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowRegisterPwd((v) => !v)}
              >
                {showRegisterPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {formMsg && <p className="text-sm text-red-600">{formMsg}</p>}
            <div className="flex justify-end gap-2 mt-2">
              <Button variant="secondary" onClick={() => setShowForm(false)}>
                閉じる
              </Button>
              <Button onClick={handleEmailRegister}>送信</Button>
            </div>
          </div>
        </div>
      )}

      {/* ========= モーダル 3: アバター選択 ========= */}
      {showAvatarModal && (
        <div
          className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          aria-modal="true"
          role="dialog"
        >
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b flex items-center justify-between">
              <h2 className="font-bold text-lg">プロフィール画像を選択</h2>
              <button
                className="rounded-md p-1 hover:bg-gray-100"
                onClick={() => setShowAvatarModal(false)}
                aria-label="閉じる"
                title="閉じる"
              >
                ×
              </button>
            </div>

            {/* 未購入メッセージ */}
            {modalNotice && (
              <div className="mx-5 mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {modalNotice}
              </div>
            )}

            <div className="px-5 py-4">
              {/* スクロール領域 */}
              <div className="border rounded-md p-3 max-h-[60vh] overflow-y-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {images.map((img) => {
                    const src = `/${img.filename}`;
                    const selected = selectedImageId === img.imageId;

                    const prod = productByImageId.get(img.imageId);
                    const locked = !!prod && !prod.owned;

                    return (
                      <button
                        type="button"
                        key={img.imageId}
                        onClick={() => {
                          if (locked) {
                            flashNotice('購入されていません。');
                            return;
                          }
                          setSelectedImageId(img.imageId);
                        }}
                        className={`relative p-2 pb-3 rounded-md border transition flex flex-col items-center
                          ${
                            selected
                              ? 'border-blue-500 ring-2 ring-blue-300'
                              : 'border-gray-200 hover:border-gray-300'
                          }
                          ${locked ? 'opacity-50 cursor-not-allowed hover:border-gray-200' : ''}
                        `}
                      >
                        <img src={src} alt={img.name} className="w-24 h-24 object-cover rounded-md" />
                        <div className="text-sm mt-2 leading-5 text-center whitespace-pre-line">{img.name}</div>

                        {locked && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="rounded-full bg-black/60 text-white text-xs px-3 py-1">
                              未購入
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t flex justify-end gap-2">
              <button
                className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-50"
                onClick={() => setShowAvatarModal(false)}
              >
                キャンセル
              </button>
              <button
                className="px-4 py-2 rounded-md bg-black text-white hover:opacity-90 disabled:opacity-50"
                onClick={saveAvatar}
                disabled={savingAvatar}
              >
                {savingAvatar ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========= モーダル 4: 背景選択 ========= */}
      {showBgModal && (
        <div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4" aria-modal="true" role="dialog">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b flex items-center justify-between">
              <h2 className="font-bold text-lg">背景を選択</h2>
              <button className="rounded-md p-1 hover:bg-gray-100" onClick={() => setShowBgModal(false)} aria-label="閉じる">
                ×
              </button>
            </div>

            {/* 未購入メッセージ */}
            {modalNotice && (
              <div className="mx-5 mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {modalNotice}
              </div>
            )}

            <div className="px-5 py-4">
              <div className="border rounded-md p-3 max-h-[60vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
                  {backgrounds.map((bg) => {
                    const selected = selectedBgId === bg.backgroundId;
                    const isNone = bg.backgroundId === -1;

                    const prod = !isNone ? productByBackgroundId.get(bg.backgroundId) : undefined;
                    const locked = !isNone && !!prod && !prod.owned;

                    return (
                      <button
                        key={bg.backgroundId}
                        type="button"
                        onClick={() => {
                          if (locked) {
                            flashNotice('購入されていません。');
                            return;
                          }
                          setSelectedBgId(bg.backgroundId);
                        }}
                        className={`relative p-2 rounded-md border transition flex flex-col gap-2
                          ${
                            selected
                              ? 'border-blue-500 ring-2 ring-blue-300'
                              : 'border-gray-200 hover:border-gray-300'
                          }
                          ${locked ? 'opacity-50 cursor-not-allowed hover:border-gray-200' : ''}
                        `}
                      >
                        <div
                          className="w-full h-24 rounded-md bg-gray-50 border border-gray-100"
                          style={
                            !isNone && bg.filename
                              ? {
                                  backgroundImage: `url(/${bg.filename})`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                }
                              : {}
                          }
                        />
                        <div className="text-sm text-center whitespace-pre-line leading-5">{bg.name}</div>

                        {locked && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="rounded-full bg-black/60 text-white text-xs px-3 py-1">
                              未購入
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t flex justify-end gap-2">
              <button className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-50" onClick={() => setShowBgModal(false)}>
                キャンセル
              </button>
              <button className="px-4 py-2 rounded-md bg-black text-white hover:opacity-90 disabled:opacity-50" onClick={saveBg} disabled={savingBg}>
                {savingBg ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}