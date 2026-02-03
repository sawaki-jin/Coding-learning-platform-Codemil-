// src/pages/Admin.tsx
import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, getAuth, onAuthStateChanged } from 'firebase/auth';
import './Admin.css';

type ApiProfile = { authority: string };

type Contact = {
  contact_id: number;
  user_id: number;
  username: string | null;
  name: string | null;
  email: string;
  contact_type: string;
  real_name: string | null;
  phone: string | null;
  org_name: string | null;
  message: string;
  is_resolved: 0 | 1;
  created_at: string;
};

type AppUser = {
  user_id: number;
  name: string;
  username: string | null;
  authority: string;
  user_rank: string | null;
  created_day: string;
};

type AppQuestion = {
  question_id: number;
  title: string;
  category: string | null;
  difficulty: string | null;
  creatorName?: string | null;
};

export default function Admin() {
  const auth = getAuth();
  const nav = useNavigate();

  // 検索・フィルタ
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');

  // アカウント管理用の検索・フィルタ
  const [userSearchKeyword, setUserSearchKeyword] = useState('');
  const [filterAuthority, setFilterAuthority] = useState('');

  // 教員アカウント申請用の検索
  const [teacherSearchKeyword, setTeacherSearchKeyword] = useState('');

  // 通常問い合わせ用の検索・フィルタ
  const [contactKeyword, setContactKeyword] = useState('');
  const [contactTypeFilter, setContactTypeFilter] = useState('');

  // 認可
  const [profile, setProfile] = useState<ApiProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // 問い合わせ
  const [normalContacts, setNormalContacts] = useState<Contact[]>([]);
  const [teacherApps, setTeacherApps] = useState<Contact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);

  // モーダル
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Contact | null>(null);
  const [approving, setApproving] = useState(false);
  const [toast, setToast] = useState<string>('');

  // 通常問い合わせモーダル
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [resolving, setResolving] = useState(false);

  // ユーザー/問題 管理
  const [users, setUsers] = useState<AppUser[]>([]);
  const [questions, setQuestions] = useState<AppQuestion[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // 削除確認モーダル
  const [confirmUser, setConfirmUser] = useState<AppUser | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [confirmQuestion, setConfirmQuestion] = useState<AppQuestion | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState(false);

  // 状態フィルタ用ステート（他の useState と並べる）
  const [contactStatusFilter, setContactStatusFilter] = useState<'unresolved' | 'resolved'>('unresolved');
// 教員申請の状態フィルタ
const [teacherStatusFilter, setTeacherStatusFilter] = useState<'unresolved' | 'resolved'>('unresolved');


  /* --- 認可・プロフィール取得 --- */
  const fetchProfile = useCallback(async (user: User) => {
    const token = await user.getIdToken();
    const res = await fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      console.error('プロフィール取得失敗', await res.text());
      setLoading(false);
      return;
    }
    setProfile(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) void fetchProfile(user);
      else setLoading(false);
    });
    return unsub;
  }, [auth, fetchProfile]);

  // トースト自動消去
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const getToken = async () => {
    const u = auth.currentUser;
    if (!u) throw new Error('not-authenticated');
    return u.getIdToken();
  };

  /* --- 問い合わせ一覧取得 --- */
  const fetchContacts = useCallback(async () => {
    try {
      setLoadingContacts(true);
      const token = await getToken();
      const [resNormal, resTeacher] = await Promise.all([
        fetch('/api/admin/contacts?type=normal', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/teacher-applications', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (!resNormal.ok) throw new Error(await resNormal.text());
      if (!resTeacher.ok) throw new Error(await resTeacher.text());
      const normal = await resNormal.json() as Contact[];
      const teacher = await resTeacher.json() as Contact[];
      setNormalContacts(normal);
      setTeacherApps(teacher);
    } catch (e) {
      console.error(e);
      setToast('問い合わせ一覧の取得に失敗しました');
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  /* --- ユーザー一覧取得 --- */
  const fetchUsers = useCallback(async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error(await res.text());
      const rows = (await res.json()) as any[];
      setUsers(rows.map(r => ({
        user_id: r.user_id,
        name: r.name,
        username: r.username,
        authority: r.authority,
        user_rank: r.user_rank ?? null,
        created_day: r.created_day,
      })));
    } catch (e) {
      console.error(e);
      setToast('ユーザー一覧の取得に失敗しました');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  /* --- 問題一覧取得 --- */
  const fetchQuestions = useCallback(async () => {
    try {
      setLoadingQuestions(true);
      const res = await fetch('/api/questions');
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      const rows = (data?.rows ?? []) as any[];
      setQuestions(rows.map(q => ({
        question_id: q.question_id,
        title: q.title,
        category: q.category ?? null,
        difficulty: q.difficulty ?? null,
        creatorName: q.creatorName ?? null,
      })));
    } catch (e) {
      console.error(e);
      setToast('問題一覧の取得に失敗しました');
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    if (profile && profile.authority === 'admin') {
      void fetchContacts();
      void fetchUsers();
      void fetchQuestions();
    }
  }, [profile, fetchContacts, fetchUsers, fetchQuestions]);

  /* --- 教員申請モーダル --- */
  const openAppModal = (app: Contact) => {
    setSelectedApp(app);
    setModalOpen(true);
  };

  const approveTeacher = async (contactId: number) => {
    try {
      setApproving(true);
      const token = await getToken();
      const res = await fetch(`/api/admin/teacher-applications/${contactId}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) throw new Error(await res.text());
      setToast('承認しました（user_rank=teacherに更新）');
      setModalOpen(false);
      setSelectedApp(null);
      void fetchContacts();
    } catch (e: any) {
      console.error(e);
      setToast('承認に失敗しました: ' + (e?.message ?? e));
    } finally {
      setApproving(false);
    }
  };

  /* --- 通常問い合わせの解決 --- */
  const resolveContact = async (contactId: number) => {
    try {
      setResolving(true);
      const token = await getToken();
      const res = await fetch(`/api/contact/${contactId}/resolve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) throw new Error(await res.text());
      setToast('問い合わせを処理済みにしました');
      setContactModalOpen(false);
      setSelectedContact(null);
      void fetchContacts();
    } catch (e: any) {
      setToast('処理に失敗しました: ' + (e?.message ?? e));
    } finally {
      setResolving(false);
    }
  };

  /* --- ユーザー削除 --- */
  const deleteUser = async (user: AppUser) => {
    try {
      setDeletingUser(true);
      const res = await fetch(`/api/users/${user.user_id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      setToast(`ユーザー「${user.name}」を削除しました`);
      setConfirmUser(null);
      void fetchUsers();
    } catch (e: any) {
      console.error(e);
      setToast('ユーザー削除に失敗しました: ' + (e?.message ?? e));
    } finally {
      setDeletingUser(false);
    }
  };

  /* --- 問題削除 --- */
  const deleteQuestion = async (q: AppQuestion) => {
    try {
      setDeletingQuestion(true);
      const token = await getToken();
      const res = await fetch(`/api/questions/${q.question_id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      setToast(`問題「${q.title}」を削除しました`);
      setConfirmQuestion(null);
      void fetchQuestions();
    } catch (e: any) {
      console.error(e);
      setToast('問題削除に失敗しました: ' + (e?.message ?? e));
    } finally {
      setDeletingQuestion(false);
    }
  };

  // 権限チェック
  if (loading) return <p className="p-6">読み込み中…</p>;
  if (profile && profile.authority !== 'admin') {
    nav('/');
    return null;
  }
//アカウント管理
  const filteredUsers = users.filter(u => {
  const keyword = userSearchKeyword.toLowerCase();
  const matchName = u.name.toLowerCase().includes(keyword);
  const matchUsername = u.username?.toLowerCase().includes(keyword) ?? false;
  const matchAuthority = filterAuthority ? u.authority === filterAuthority : true;
  return (matchName || matchUsername) && matchAuthority;
});

//問題管理
const filteredQuestions = questions.filter(q => {
  const keyword = searchKeyword.toLowerCase();
  const matchTitle = q.title.toLowerCase().includes(keyword);
  const matchCategory = q.category?.toLowerCase().includes(keyword) ?? false;
  const matchDifficulty = filterDifficulty ? q.difficulty === filterDifficulty : true;
  return (matchTitle || matchCategory) && matchDifficulty;
});
// 教員申請管理
const filteredTeacherApps = teacherApps.filter(app => {
  const keyword = teacherSearchKeyword.toLowerCase();
  const matchApplicant =
    (app.username?.toLowerCase().includes(keyword) ?? false) ||
    (app.name?.toLowerCase().includes(keyword) ?? false);
  const matchOrg = app.org_name?.toLowerCase().includes(keyword) ?? false;

  // 状態フィルタ適用
  const matchStatus =
    teacherStatusFilter === 'unresolved'
      ? app.is_resolved === 0
      : app.is_resolved === 1;

  return (matchApplicant || matchOrg) && matchStatus;
});


// 通常問い合わせ管理（既存の filteredContacts を置き換える）
const filteredContacts = normalContacts.filter(c => {
  const keyword = contactKeyword.toLowerCase();
  const matchKeyword = c.username?.toLowerCase().includes(keyword) ?? false;
  const matchType = contactTypeFilter ? c.contact_type === contactTypeFilter : true;

  // 状態フィルタ適用
  const matchStatus =
    contactStatusFilter === 'unresolved'
      ? c.is_resolved === 0
      : c.is_resolved === 1;

  return matchKeyword && matchType && matchStatus;
});

// 文字列を省略する関数
const ellipsize = (s: string, max = 20): string => {
  if (!s) return '-';
  const chars = Array.from(s);
  return chars.length > max ? chars.slice(0, max).join('') + '...' : s;
};


  // メイン表示
  return (
    <div className="min-h-screen p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">管理者ダッシュボード</h1>
          <div className="flex items-center gap-2">
            <Link to="/ranking" className="px-3 py-2 rounded-lg border bg-white hover:bg-gray-50" title="期間限定ランキングを見る">
              期間限定ランキング
            </Link>
          </div>
        </div>

        {/* クイックリンク */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/question/create" className="rounded-2xl border p-4 bg-white hover:bg-gray-50 shadow-sm">
            <div className="text-lg font-semibold">通常問題の作成</div>
            <p className="text-sm text-slate-600 mt-1">新しい通常問題を登録します</p>
          </Link>
          <Link to="/question" className="rounded-2xl border p-4 bg-white hover:bg-gray-50 shadow-sm">
            <div className="text-lg font-semibold">通常問題の一覧</div>
            <p className="text-sm text-slate-600 mt-1">編集・削除・確認</p>
          </Link>
          <Link to="/limited/create" className="rounded-2xl border p-4 bg-white hover:bg-gray-50 shadow-sm">
            <div className="text-lg font-semibold">期間限定問題の作成</div>
            <p className="text-sm text-slate-600 mt-1">新規または既存問題で開催</p>
          </Link>
          <Link to="/limited-questions" className="rounded-2xl border p-4 bg-white hover:bg-gray-50 shadow-sm">
            <div className="text-lg font-semibold">期間限定問題の一覧</div>
            <p className="text-sm text-slate-600 mt-1">開催期間の管理・編集</p>
          </Link>
        </section>

        {/* 問い合わせ管理 */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左：問い合わせ */}
          <div className="rounded-2xl border bg-white shadow-sm">
            <div className="rounded-2xl border bg-white shadow-sm">
            <div className="px-4 py-3 border-b">
              <h2 className="font-bold">お問い合わせ</h2>
            </div>
            <div className="mt-0 flex gap-2 items-center p-2 rounded">
              {/* ユーザー名検索 */}
              <input
                type="text"
                placeholder="ユーザー名検索"
                value={contactKeyword}
                onChange={(e) => setContactKeyword(e.target.value)}
                className="px-2 py-1 border rounded w-48"
              />

              {/* 種別セレクト */}
              <select
                value={contactTypeFilter}
                onChange={(e) => setContactTypeFilter(e.target.value)}
                className="px-2 py-1 border rounded w-32"
              >
                <option value="">すべて</option>
                <option value="bug">バグ報告</option>
                <option value="feature">機能要望/改善要望</option>
                <option value="question">使用方法についての質問</option>
                <option value="account">アカウント/ログインの質問</option>
                <option value="feedback">フィードバック</option>
                <option value="other">その他</option>
              </select>

            <div className="flex gap-2 flex-nowrap">
              <button
                className={`px-3 py-1 rounded ${contactStatusFilter === 'unresolved' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 text-gray-700'}`}
                onClick={() => setContactStatusFilter('unresolved')}
              >
                未処理
              </button>
              <button
                className={`px-3 py-1 rounded ${contactStatusFilter === 'resolved' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 text-gray-700'}`}
                onClick={() => setContactStatusFilter('resolved')}
              >
                処理済
              </button>
              </div>
            </div>

            <div className="p-4 admin-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-2">ユーザー</th>
                    <th className="py-2">種別</th>
                    <th className="py-2">日時</th>
                    <th className="py-2">状態</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.map(c => (
                    <tr key={c.contact_id} className="border-t">
                      <td className="py-2">
                        <button
                          className="text-blue-600 underline"
                          onClick={() => { setSelectedContact(c); setContactModalOpen(true); }}
                          title="問い合わせ詳細を開く"
                        >
                          {c.username || c.name || `user#${c.user_id}`}
                        </button>
                      </td>
                      <td className="py-2 leading-relaxed">{c.contact_type}</td>
                      <td className="py-2 leading-relaxed">{new Date(c.created_at).toLocaleString()}</td>
                      <td className="py-2 leading-relaxed">{c.is_resolved ? '処理済' : '未処理'}</td>
                    </tr>
                  ))}
                  {filteredContacts.length === 0 && (
                    <tr>
                      <td className="py-6 text-slate-500" colSpan={5}>
                        {normalContacts.length === 0 ? '問い合わせはありません' : '検索条件に一致する問い合わせはありません'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </div>


          {/* 右：教員申請 */}
          <div className="rounded-2xl border bg-white shadow-sm">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <h2 className="font-bold">教員アカウント申請</h2>
              </div>
              <div className="mt-0 flex gap-2 items-center p-2 rounded">
                <input
                  type="text"
                  placeholder="申請者・所属検索"
                  value={teacherSearchKeyword}
                  onChange={(e) => setTeacherSearchKeyword(e.target.value)}
                  className="px-2 py-1 border rounded"
                />
                {/* 状態フィルタボタン */}
              <div className="flex gap-2">
                <button
                  className={`px-3 py-1 rounded ${teacherStatusFilter === 'unresolved' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                  onClick={() => setTeacherStatusFilter('unresolved')}
                >
                  未処理
                </button>
                <button
                  className={`px-3 py-1 rounded ${teacherStatusFilter === 'resolved' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                  onClick={() => setTeacherStatusFilter('resolved')}
                >
                  処理済
                </button>
              </div>

                {loadingContacts && <span className="text-sm text-slate-500">読み込み中…</span>}
              </div>
            
            <div className="p-4 admin-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-2">申請者</th>
                    <th className="py-2">所属</th>
                    <th className="py-2">申請日時</th>
                    <th className="py-2">状態</th>
                  </tr>
                </thead>
              <tbody>
                  {filteredTeacherApps.map(app => (
                    <tr key={app.contact_id} className="border-t">
                      <td className="py-2 min-w-[100px] leading-relaxed">
                        <button
                          className="text-blue-600 underline"
                          onClick={() => openAppModal(app)}
                          title="申請詳細を開く"
                        >
                          {app.username || app.name || `user#${app.user_id}`}
                        </button>
                      </td>
                      <td className="py-2 min-w-[100px] leading-relaxed">
                        <span className="block truncate max-w-full" title={app.org_name || '-'}>
                          {app.org_name
                            ? app.org_name.length < 5
                              ? app.org_name
                              : ellipsize(app.org_name, 30)
                            : '-'}
                        </span>
                      </td>
                      <td className="py-2 min-w-[100px] leading-relaxed">
                        {new Date(app.created_at).toLocaleString()}
                      </td>
                      <td className="py-2 min-w-[100px] leading-relaxed">
                        {app.is_resolved ? '処理済' : '未処理'}
                      </td>
                    </tr>
                  ))}
                  {filteredTeacherApps.length === 0 && (
                    <tr>
                      <td className="py-6 text-slate-500" colSpan={5}>
                        {teacherApps.length === 0 ? '申請はありません' : '検索条件に一致する申請はありません'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* アカウント管理／問題管理 */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左：アカウント管理 */}
          <div className="rounded-2xl border bg-white shadow-sm">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <h2 className="font-bold">アカウント管理</h2>     
            </div>
              <div className="mt-0 flex gap-2 items-center p-2 rounded">
                {/* ユーザー名・ユーザーID検索 */}
                <input
                  type="text"
                  placeholder="ユーザー名・ID検索"
                  value={userSearchKeyword}
                  onChange={(e) => setUserSearchKeyword(e.target.value)}
                  className="px-2 py-1 border rounded"
                />
                {/* 権限ドロップダウン */}
                <select
                  value={filterAuthority}
                  onChange={(e) => setFilterAuthority(e.target.value)}
                  className="px-2 py-1 border rounded"
                >
                  <option value="">権限「全て」</option>
                  <option value="admin">admin</option>
                  <option value="user">user</option>
                  <option value="teacher">teacher</option>
                  <option value="student">student</option>
                </select>
              </div>
              
            <div className="p-4 admin-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-2">ユーザー名</th>
                    <th className="py-2">ユーザーID</th>
                    <th className="py-2">権限</th>
                    <th className="py-2">作成日</th>
                    <th className="py-2">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.user_id} className="border-t">
                      <td className="py-2 min-w-[100px] leading-relaxed">{u.name}</td>
                      <td className="py-2 min-w-[100px] leading-relaxed">{u.username}</td>
                      <td className="py-2 min-w-[100px] leading-relaxed">{u.authority}</td>
                      <td className="py-2 min-w-[100px] leading-relaxed">{new Date(u.created_day).toLocaleDateString()}</td>
                      <td className="py-2 min-w-[100px] leading-relaxed">
                        <button
                          className="px-2 py-1 rounded border text-red-600 hover:bg-red-50"
                          onClick={() => setConfirmUser(u)}
                          title="ユーザー削除"
                        >
                          削除
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr><td className="py-6 text-slate-500" colSpan={5}>
                      {users.length === 0 ? 'ユーザーはいません' : '検索条件に一致するユーザーはいません'}
                    </td></tr>
                  )}
                </tbody>
              </table>
              
              
            </div>
          </div>

          {/* 右：問題管理 */}
          <div className="rounded-2xl border bg-white shadow-sm">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <h2 className="font-bold">問題管理</h2>
              </div>
              <div className="mt-0 flex gap-2 items-center p-2 rounded">
                {/* タイトル＋カテゴリ検索 */}
                <input
                  type="text"
                  placeholder="タイトル・カテゴリ検索"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="px-2 py-1 border rounded"
                />
                {/* 難易度ドロップダウン */}
                <select
                  value={filterDifficulty}
                  onChange={(e) => setFilterDifficulty(e.target.value)}
                  className="px-2 py-1 border rounded"
                >
                  <option value="">難易度「全て」</option>
                  <option value="やさしい">やさしい</option>
                  <option value="ふつう">ふつう</option>
                  <option value="むずかしい">むずかしい</option>
                </select>
              </div>
            

            <div className="p-4 admin-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-2">タイトル</th>
                    <th className="py-2">カテゴリ</th>
                    <th className="py-2">難易度</th>
                    <th className="py-2">作成者</th>
                    <th className="py-2">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions.map(q => (
                    <tr key={q.question_id} className="border-t">
                      <td className="py-2 min-w-[100px] leading-relaxed">{q.title}</td>
                      <td className="py-2 min-w-[120px] text-center leading-relaxed">{q.category ?? '-'}</td>
                      <td className="py-2 min-w-[80px] leading-relaxed">{q.difficulty ?? '-'}</td>
                      <td className="py-2 min-w-[100px] leading-relaxed">{q.creatorName ?? '-'}</td>
                      <td className="py-2 flex gap-2">
                        <Link
                          to={`/question/edit/${q.question_id}`}
                          className="px-2 py-1 rounded border hover:bg-gray-50"
                          title="編集"
                        >
                          編集
                        </Link>
                        <button
                          className="px-2 py-1 rounded border text-red-600 hover:bg-red-50"
                          onClick={() => setConfirmQuestion(q)}
                          title="削除"
                        >
                          削除
                        </button>

                      </td>
                    </tr>
                  ))}
                  {filteredQuestions.length === 0 && (
                    <tr><td className="py-6 text-slate-500" colSpan={5}>該当する問題はありません</td></tr>
                  )}
                </tbody>      
              </table>
            </div>
          </div>
        </section>
        {/* トースト */}
        {toast && (
          <div className="fixed bottom-4 right-4 bg-black/80 text-white text-sm px-4 py-2 rounded shadow" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        {/* 教員申請モーダル */}
        {modalOpen && selectedApp && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-xl">
              <div className="px-5 py-4 border-b">
                <h3 className="font-bold">教員アカウント申請の詳細</h3>
              </div>
              <div className="p-5 space-y-3 text-sm">
                <div><span className="text-slate-500">申請者:</span> {selectedApp.username || selectedApp.name || `user#${selectedApp.user_id}`}</div>
                <div><span className="text-slate-500">本名:</span> {selectedApp.real_name || '-'}</div>
                <div><span className="text-slate-500">所属先:</span> {selectedApp.org_name || '-'}</div>
                <div><span className="text-slate-500">電話番号:</span> {selectedApp.phone || '-'}</div>
                <div><span className="text-slate-500">メール:</span> {selectedApp.email}</div>
                <div><span className="text-slate-500">申請日時:</span> {new Date(selectedApp.created_at).toLocaleString()}</div>
                <div className="mt-2"><span className="text-slate-500">備考:</span><div className="mt-1 whitespace-pre-wrap">{selectedApp.message || '(なし)'}</div></div>
              </div>
              <div className="px-5 py-4 border-t flex items-center justify-end gap-2">
                <button className="px-3 py-2 rounded border" onClick={() => setModalOpen(false)}>閉じる</button>
                <button
                  className="px-3 py-2 rounded bg-emerald-600 text-white disabled:opacity-60"
                  onClick={() => approveTeacher(selectedApp.contact_id)}
                  disabled={approving || selectedApp.is_resolved === 1}
                  title={selectedApp.is_resolved ? '処理済み' : '承認してteacher権限を付与'}
                >
                  {approving ? '承認中…' : (selectedApp.is_resolved ? '処理済み' : '承認')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 問い合わせモーダル */}
        {contactModalOpen && selectedContact && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-xl">
              <div className="px-5 py-4 border-b">
                <h3 className="font-bold">お問い合わせ詳細</h3>
              </div>
              <div className="p-5 space-y-3 text-sm">
                <div><span className="text-slate-500">ユーザー:</span> {selectedContact.username || selectedContact.name || `user#${selectedContact.user_id}`}</div>
                <div><span className="text-slate-500">種別:</span> {selectedContact.contact_type}</div>
                <div><span className="text-slate-500">メール:</span> {selectedContact.email}</div>
                <div><span className="text-slate-500">電話番号:</span> {selectedContact.phone || '-'}</div>
                <div><span className="text-slate-500">日時:</span> {new Date(selectedContact.created_at).toLocaleString()}</div>
                <div className="mt-2"><span className="text-slate-500">内容:</span><div className="mt-1 whitespace-pre-wrap">{selectedContact.message || '(なし)'}</div></div>
              </div>
              <div className="px-5 py-4 border-t flex items-center justify-end gap-2">
                <button className="px-3 py-2 rounded border" onClick={() => setContactModalOpen(false)}>閉じる</button>
                <button
                  className="px-3 py-2 rounded bg-emerald-600 text-white disabled:opacity-60"
                  onClick={() => resolveContact(selectedContact.contact_id)}
                  disabled={resolving || selectedContact.is_resolved === 1}
                  title={selectedContact.is_resolved ? '処理済み' : '処理済みにする'}
                >
                  {resolving ? '処理中…' : (selectedContact.is_resolved ? '処理済み' : '処理済みにする')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ユーザー削除確認モーダル */}
        {confirmUser && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
              <div className="px-5 py-4 border-b">
                <h3 className="font-bold">ユーザー削除の確認</h3>
              </div>
              <div className="p-5 text-sm space-y-3">
                <p>ユーザー「{confirmUser.name}」を<strong className="text-red-600">完全に削除</strong>します。Firebaseアカウントも削除されます。元に戻せません。よろしいですか？</p>
              </div>
              <div className="px-5 py-4 border-t flex items-center justify-end gap-2">
                <button className="px-3 py-2 rounded border" onClick={() => setConfirmUser(null)}>キャンセル</button>
                <button
                  className="px-3 py-2 rounded bg-red-600 text-white disabled:opacity-60"
                  onClick={() => deleteUser(confirmUser)}
                  disabled={deletingUser}
                >
                  {deletingUser ? '削除中…' : '削除する'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 問題削除確認モーダル */}
        {confirmQuestion && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
              <div className="px-5 py-4 border-b">
                <h3 className="font-bold">問題削除の確認</h3>
              </div>
              <div className="p-5 text-sm space-y-3">
                <p>問題「{confirmQuestion.title}」を<strong className="text-red-600">削除</strong>します。関連データがある場合は設計により失敗することがあります。よろしいですか？</p>
              </div>
              <div className="px-5 py-4 border-t flex items-center justify-end gap-2">
                <button className="px-3 py-2 rounded border" onClick={() => setConfirmQuestion(null)}>キャンセル</button>
                <button
                  className="px-3 py-2 rounded bg-red-600 text-white disabled:opacity-60"
                  onClick={() => deleteQuestion(confirmQuestion)}
                  disabled={deletingQuestion}
                >
                  {deletingQuestion ? '削除中…' : '削除する'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}