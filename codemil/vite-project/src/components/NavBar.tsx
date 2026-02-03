import React, { useState, useRef, useEffect, useCallback} from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
    Menu, X, Drill, ListTodo, NotebookPen, Settings, User as UserProfile, MoreVertical, HelpCircle, Mail, LogOut,
    BookOpenText, Home, GraduationCap, Crown, Palette, Store // ← 追加
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLogout } from "@/pages/Logout";
import { resolveAvatarUrl } from "@/lib/profile";
import { useSettings } from "@/pages/Setting";
import { useNavConfirm } from '../contexts/NavConfirmContext';

//プロフィール情報の取得関係
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';

import NotePad, { type MemoView } from "../components/NotePadComponent";

interface ApiProfile {
    displayName: string | null;
    username: string | null;
    email: string | null;
    phone: string | null;
    birthDate: string | null;      // YYYY-MM-DD
    authority: string;
    googleLinked: boolean;
    avatarImageId?: number | null;
    avatarFilename?: string | null;
}

// サイドバー幅（px）
const SIDEBAR_WIDTH = 260;

export default function NavbarSidebarLayout() {
    const [isOpen, setIsOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { bgColor, fontSize } = useSettings(); // ← 追加
    const { showNavConfirm, setShowNavConfirm, pendingNav, setPendingNav } = useNavConfirm();
    const profileRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const location = useLocation();
    // メモ帳の状態
    const [memoView, setMemoView] = useState<MemoView>('none');
    const isMemoOpen = memoView !== 'none';
    const toggleMemo = () => {
        setMemoView(v => v === 'none' ? 'text' : 'none'); // 開くときは 'text' でOK（中でタブ復元される）
    };
    // プロフィール情報の状態
    const [profile, setProfile] = useState<ApiProfile | null>(null);
    const [loading, setLoading] = useState(true);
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

    // クリック外判定でドロップダウンを閉じる
    useEffect(() => {
        function handleClick(e: MouseEvent) {
        if (
            profileRef.current &&
            !profileRef.current.contains(e.target as Node)
        ) {
            setIsProfileOpen(false);
        }
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
            setIsMenuOpen(false);
        }
        }
        window.addEventListener("click", handleClick);
        return () => window.removeEventListener("click", handleClick);
    }, []);

    // ログアウトフックを使用
    const logout = useLogout();

    // Framer Motion バリアント
    const sidebarVariants = {
        open: { x: 0, transition: { type: "spring", stiffness: 260, damping: 20 } },
        closed: {
        x: -SIDEBAR_WIDTH,
        transition: { type: "spring", stiffness: 260, damping: 20 },
        },
    };

    // showNavConfirmの状態を監視
    useEffect(() => {
        console.log('showNavConfirm:', showNavConfirm);
    }, [showNavConfirm]);

    // サイドバー遷移
    const handleSidebarNav = (to: string) => {
        console.log('handleSidebarNav: 現在地:', location.pathname, '遷移先:', to);
        navigate(to);
    };
    const handleNavConfirm = () => {
        if (pendingNav) navigate(pendingNav);
        setShowNavConfirm(false);
        setPendingNav(null);
    };
    const handleNavCancel = () => {
        setShowNavConfirm(false);
        setPendingNav(null);
    };

    // パンくず用ラベル辞書（表記変更：chapter→章、question(s)→問題）
    const breadcrumbLabelMap: Record<string, string> = {
        textbook: "きょうかしょ",
        drill: "ドリル",
        drills: "ドリル",
        question: "問題",
        questions: "問題",
        chapter: "章",
        chapters: "章",
        notepad: "じゆうちょう",
        setting: "せってい",
        profile: "プロフィール",
        help: "ヘルプ",
        contact: "問い合わせ",
        teacher: "先生",
        student: "生徒",
    };
    const formatSegmentLabel = (seg: string) =>
        breadcrumbLabelMap[seg] ?? (/^\d+$/.test(seg) ? `#${seg}` : decodeURIComponent(seg));

    // パンくず用アイコン
    const getBreadcrumbIcon = (seg: string) => {
        switch (seg) {
            case "textbook":
            case "chapter":
            case "chapters":
                return <BookOpenText size={16} className="text-gray-500" />;
            case "drill":
            case "drills":
                return <Drill size={16} className="text-gray-500" />;
            case "question":
            case "questions":
                return <ListTodo size={16} className="text-gray-500" />;
            case "notepad":
                return <Palette size={16} className="text-gray-500" />;
            case "setting":
                return <Settings size={16} className="text-gray-500" />;
            case "profile":
                return <UserProfile size={16} className="text-gray-500" />;
            case "help":
                return <HelpCircle size={16} className="text-gray-500" />;
            case "contact":
                return <Mail size={16} className="text-gray-500" />;
            case "teacher":
            case "student":
                return <GraduationCap size={16} className="text-gray-500" />;
            case "ranking":
                return <Crown size={16} className="text-gray-500" />;
            default:
                return null;
        }
    };

    const segments = location.pathname.split("/").filter(Boolean);

    return (
        <div className="min-h-screen select-none">
      {/* 上部ナビは独自の背景を固定（メイン背景の影響を受けない） */}
      <nav className="fixed inset-x-0 top-0 h-14 flex items-center px-4 bg-white shadow z-50 flex-nowrap app-navbar">
        {/* ハンバーガー＋ロゴ */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            aria-label="Toggle sidebar"
            onClick={() => setIsOpen((p) => !p)}
            className="p-1 rounded-full hover:bg-gray-100"
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link
            to="/"
            className="flex items-center gap-2 whitespace-nowrap ml-5"
          >
            <img src="../../public/site-icon.png" alt="Site Logo" className="h-12 w-auto" />
            {/* <span className="font-semibold text-lg tracking-tight">文字入れるならここ</span> */}
          </Link>
        </div>

        {/* パンくず（ナビバー内・中央、md以上で表示） */}
        <div
  className="mx-4 hidden md:flex items-center gap-1 text-sm text-gray-500 min-w-0 flex-1 navbar-breadcrumb"
>
  <Link to="/" className="shrink-0 hover:underline flex items-center gap-1">
    <Home size={16} className="text-gray-500" />
    <span>ホーム</span>
  </Link>
  {segments.length > 0 && <span className="mx-1 text-gray-300">/</span>}
  {segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/");
    const last = i === segments.length - 1;
    const label = formatSegmentLabel(seg);
    const Icon = getBreadcrumbIcon(seg);
    return (
      <React.Fragment key={href}>
        {!last ? (
          <>
            <Link to={href} className="shrink-0 hover:underline text-gray-600 flex items-center gap-1">
              {Icon}
              <span>{label}</span>
            </Link>
            {i < segments.length - 1 && (
              <span className="mx-1 text-gray-300">/</span>
            )}
          </>
        ) : (
          <span className="shrink min-w-0 max-w-[30ch] truncate font-semibold text-gray-800 flex items-center gap-1">
            {Icon}
            <span>{label}</span>
          </span>
        )}
      </React.Fragment>
    );
  })}
</div>

        {/* プロフィール＆メニューアイコン */}
        <div className="ml-auto flex items-center gap-4">
          {/* 先生/生徒ショートカット */}
          {profile?.authority === 'teacher' && (
            <Link
              to="/teacher/home"
              className="flex items-center space-x-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 hover:bg-blue-100 transition-colors text-blue-700 shadow-sm"
              title="教員ホーム"
            >
              <span className="font-semibold text-sm">教員ページ</span>
            </Link>
          )}
          {profile?.authority === 'student' && (
            <Link
              to="/student/teacher-questions"
              className="flex items-center space-x-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 hover:bg-emerald-100 transition-colors text-emerald-700 shadow-sm"
              title="先生の問題"
            >
              <span className="font-semibold text-sm">先生の問題</span>
            </Link>
          )}

          {/* ユーザープロフィール */}
          <div ref={profileRef} className="relative">
            <button
              className="flex items-center space-x-2 bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-100 transition-colors text-gray-700 shadow-sm"
              onClick={() => setIsProfileOpen((p) => !p)}
            >
              <img
                src={resolveAvatarUrl(profile ?? undefined, null)}
                alt="avatar"
                className="w-7 h-7 -my-[2px] rounded-full object-cover border border-gray-300"
                referrerPolicy="no-referrer"
              />
              <span className="text-sm font-bold">{profile?.displayName ?? ""}</span>
            </button>
            <AnimatePresence>
              {isProfileOpen && (
                <motion.ul
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-52 rounded-xl bg-white shadow-xl border-2 border-orange-200 divide-y divide-gray-100 overflow-hidden z-50"
                >
                  <li>
                    <Link
                      to="/profile"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-orange-50 text-sm font-medium text-gray-700 transition-colors"
                      onClick={() => setIsProfileOpen(false)}
                    >
                      <UserProfile size={18} className="text-orange-500" />プロフィール
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/question/mine"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-blue-50 text-sm font-medium text-gray-700 transition-colors"
                      >
                      <ListTodo size={18} className="text-blue-500" />自分の問題
                      </Link>
                  </li>
                  <li>
                    <Link
                      to="/shop"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-green-50 text-sm font-medium text-gray-700 transition-colors"
                      >
                      <Store size={18} className="text-green-500" />ショップ
                    </Link>
                  </li>
                  <li>
                    <button
                      className="flex w-full items-center gap-3 px-4 py-3 hover:bg-red-50 text-sm font-medium text-gray-700 transition-colors"
                      onClick={logout}
                    >
                      <LogOut size={18} className="text-red-500" />ログアウト
                    </button>
                  </li>
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          {/* メニューバー (縦三点) */}
          <div ref={menuRef} className="relative">
            <button
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-700 border border-gray-200"
              onClick={() => setIsMenuOpen((p) => !p)}
            >
              <MoreVertical size={20} className="-my-[-2px]" />
            </button>
            <AnimatePresence>
              {isMenuOpen && (
                <motion.ul
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-52 rounded-xl bg-white shadow-xl border-2 border-purple-200 divide-y divide-gray-100 overflow-hidden z-50"
                >
                  <li>
                    <Link
                      to="/setting"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-purple-50 text-sm font-medium text-gray-700 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <Settings size={18} className="text-purple-500" />設定
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/contact"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-blue-50 text-sm font-medium text-gray-700 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <Mail size={18} className="text-blue-500" />問い合わせ
                    </Link>
                  </li>
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>

      <div className="flex pt-14">
        {/* サイドバー/ミニバーも独自の背景を指定 */}
        {!isOpen && (
          <div className="fixed top-14 left-0 h-[calc(100vh-3.5rem)] w-16 bg-white border-r-2 border-gray-200 z-30 flex flex-col items-center py-4 gap-6 shadow">
            <SidebarMiniIcon to="/textbook" icon={<BookOpenText size={24} />} />
            <SidebarMiniIcon to="/drill" icon={<Drill size={24} />} />
            <SidebarMiniIcon to="/question" icon={<ListTodo size={24} />} />
            <SidebarMiniIcon to="/notepad" icon={<Palette size={24} />} />
            <SidebarMiniIcon to="/ranking" icon={<Crown size={24} />} />
            <SidebarMiniIcon to="/setting" icon={<Settings size={24} />} />

            <button
              type="button"
              onClick={toggleMemo}
              className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all bg-transparent
                ${
                  isMemoOpen
                    ? "border-2 border-amber-300 shadow text-orange-600"
                    : "text-gray-400 hover:text-amber-700 hover:border-amber-200 border border-transparent"
                }
              `}
            >
              <span className="flex items-center justify-center">
                <NotebookPen size={24} />
              </span>
            </button>
          </div>
        )}

        <AnimatePresence>
          {isOpen && (
            <motion.aside
              key="sidebar"
              initial="closed"
              animate="open"
              exit="closed"
              variants={sidebarVariants}
              data-sidebar
              className="fixed top-14 left-0 h-[calc(100vh-3.5rem)] w-[260px] bg-white shadow-2xl z-40 overflow-y-auto border-r-2 border-gray-200"
            >
              <nav className="flex flex-col gap-2 p-6">
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-gray-800 mb-2 text-center">がくしゅうメニュー</h3>
                  <div className="h-1 bg-gradient-to-r from-amber-300 to-amber-400 rounded-full"></div>
                </div>
                <SidebarItem to="/textbook" icon={<BookOpenText size={20} />} label="きょうかしょ"/>
                <SidebarItem to="/drill" icon={<Drill size={20} />} label="ドリル" />
                <SidebarItem to="/question" icon={<ListTodo size={20} />} label="もんだいしゅう"/>
                <SidebarItem to="/notepad" icon={<Palette size={20} />} label="じゆうちょう"/>

                <div className="mt-1 pt-4 border-t-2 border-orange-200"></div>
                <SidebarItem to="/ranking" icon={<Crown size={20} />} label="らんきんぐ"/>
                <SidebarItem to="/setting" icon={<Settings size={20} />} label="せってい"/>
                <button
                  type="button"
                  onClick={toggleMemo}
                  className={`flex w-full items-center gap-4 px-4 py-4 rounded-2xl transition-all text-left font-medium text-lg transform hover:scale-105 bg-transparent ${
                    isMemoOpen
                      ? "text-amber-800 border-2 border-amber-300 shadow-lg"
                      : "hover:bg-gray-50 text-gray-700 hover:text-amber-700 hover:shadow-md border border-transparent"
                  }`}
                >
                  <span className={`${isMemoOpen ? "text-orange-600" : "text-gray-600"} transition-colors`}>
                    <NotebookPen size={20} />
                  </span>
                  <span className="font-bold">メモ</span>
                </button>
              </nav>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* ここだけに背景色を適用する */}
        <main
          id="app-content"
          className="flex-1 min-h-[calc(100vh-3.5rem)] transition-[margin] duration-300"
          style={{
            backgroundColor: bgColor, // ← メイン領域のみに適用
            marginLeft: isOpen ? SIDEBAR_WIDTH : 64, // ミニバー/サイドバー分の余白
            // 可読性のためにフォントサイズ変数も同時設定（任意）
            // @ts-expect-error CSS var
            ["--content-font-size"]: `${fontSize}px`,
          }}
        >
          {/* パンくずやページ内容 */}
          {/* <Breadcrumbs /> がある場合はここに */}
          <Outlet />
        </main>
      </div>
      <NotePad view={memoView} setView={setMemoView} />
    </div>
    );
}

// ───────── Sidebar Item コンポーネント ─────────
interface SidebarItemProps {
  to: string
  icon: React.ReactNode
  label: string
  //emoji: string
}

function SidebarItem({ to, icon, label }: SidebarItemProps) {
  const location = useLocation()
  const isActive = location.pathname === to || location.pathname.startsWith(to + "/")

  return (
    <Link
      to={to}
      className={`flex w-full items-center gap-4 px-4 py-4 rounded-2xl transition-all text-left font-medium text-lg transform hover:scale-105 ${
        isActive
          ? "text-amber-800 border-2 border-amber-300 shadow-lg"
          : "hover:bg-gray-50 text-gray-700 hover:text-amber-700 hover:shadow-md border border-transparent"
      }`}
    >
      <span className={`${isActive ? "text-orange-600" : "text-gray-600"} transition-colors`}>{icon}</span>
      <span className="font-bold">{label}</span>
    </Link>
  )
}

// ───────── Sidebar Mini Icon コンポーネント ─────────
interface SidebarMiniIconProps {
  to?: string;
  icon: React.ReactNode;
  onClick?: () => void;
}
function SidebarMiniIcon({ to, icon, onClick }: SidebarMiniIconProps) {
  const location = useLocation();
  const isActive =
    to && (location.pathname === to || location.pathname.startsWith(to + "/"));

  const classes = `flex items-center justify-center w-10 h-10 rounded-xl transition-all
    ${
      isActive
        ? "border-2 border-amber-300 shadow text-orange-600"
        : "text-gray-400 hover:text-amber-700 hover:border-amber-200 border border-transparent"
    }`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {icon}
      </button>
    );
  }

  return (
    <Link to={to ?? "#"} className={classes}>
      {icon}
    </Link>
  );
}
