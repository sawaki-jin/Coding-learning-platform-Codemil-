import React, { useEffect, useState } from 'react';
import { getAuth } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

type Student = {
    user_id: number;
    name: string;
    username: string | null;
    phone: string | null;
    birthdate: string | null;
    created_day: string;
};

/* ───────── 電話番号表示用ユーティリティ ───────── */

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

    return digits;
}

/* ──────────────────────────────────────── */

    export default function TeacherHome() {
    const auth = getAuth();
    const nav = useNavigate();

    const [students, setStudents] = useState<Student[]>([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<Student | null>(null);
    const [editName, setEditName] = useState('');
    const [editBirth, setEditBirth] = useState('');
    const [toast, setToast] = useState('');

    const getToken = async () => {
        const u = auth.currentUser;
        if (!u) throw new Error('not-authenticated');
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
            await loadStudents();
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

    const loadStudents = async () => {
        const token = await getToken();
        const res = await fetch('/api/teachers/students', {
        headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(await res.text());
        const rows: Student[] = await res.json();
        setStudents(rows);
        if (rows[0]) {
        setSelected(rows[0]);
        setEditName(rows[0].name || '');
        setEditBirth((rows[0].birthdate || '').slice(0, 10));
        }
    };

    const save = async () => {
        if (!selected) return;
        try {
        const token = await getToken();
        const res = await fetch(
            `/api/teachers/students/${selected.user_id}`,
            {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ name: editName, birthdate: editBirth }),
            }
        );
        if (!res.ok) throw new Error(await res.text());
        setToast('保存しました');
        setStudents((students) =>
            students.map((s) =>
            s.user_id === selected.user_id
                ? { ...s, name: editName, birthdate: editBirth }
                : s
            )
        );
        setSelected({ ...selected, name: editName, birthdate: editBirth });
        } catch (e) {
        console.error(e);
        setToast('保存に失敗しました');
        }
    };

    if (loading) return <div className="p-4">読み込み中…</div>;

    const selectedPhoneDisplay =
        selected && selected.phone
        ? formatPhone(onlyDigits(selected.phone))
        : '';

    return (
        <div className="min-h-screen bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <h1 className="text-2xl font-semibold text-slate-800">
                生徒一覧・プロフィール編集（教員ハブ）
            </h1>
            <div className="flex flex-wrap gap-2">
                <button
                className="px-5 py-3 rounded-md border border-slate-200 bg-white text-[calc(var(--base-font-size)*1.2)] shadow-sm hover:bg-slate-50 transition"
                onClick={() => nav('/teacher/questions')}
                >
                問題管理へ
                </button>

                <button
                className="px-3 py-2 rounded-md border border-slate-200 bg-white text-sm hover:bg-slate-50"
                onClick={() => nav('/teacher/students/create')}
                >
                生徒一括作成へ
                </button>
                <button
                className="px-3 py-2 rounded-md border border-slate-200 bg-white text-sm hover:bg-slate-50"
                onClick={() => nav('/teacher/progress')}
                >
                進捗一覧へ
                </button>
            </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto px-4">
            {/* 左：生徒一覧 */}
            <aside className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b">
                <h2 className="font-medium text-slate-700">生徒一覧</h2>
            </div>
            <div className="max-h-[70vh] overflow-auto">
                <table className="w-full text-sm">
                <tbody>
                    {students.map((s) => (
                    <tr
                        key={s.user_id}
                        onClick={() => {
                        setSelected(s);
                        setEditName(s.name || '');
                        setEditBirth((s.birthdate || '').slice(0, 10));
                        }}
                        className={`border-b cursor-pointer hover:bg-blue-50 ${
                        selected?.user_id === s.user_id ? 'bg-blue-50' : ''
                        }`}
                    >
                        <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                            {s.name}
                        </div>
                        <div className="text-slate-500">
                            @{s.username || '-'}
                        </div>
                        </td>
                    </tr>
                    ))}
                    {!students.length && (
                    <tr>
                        <td className="px-4 py-6 text-slate-500">
                        生徒はいません
                        </td>
                    </tr>
                    )}
                </tbody>
                </table>
            </div>
            </aside>

            {/* 右：プロフィール編集 */}
            <div className="rounded-2xl border bg-white shadow-sm lg:col-span-2">
            <div className="px-4 py-3 border-b">
                <h2 className="font-bold text-slate-800">プロフィール</h2>
            </div>
            {!selected ? (
                <div className="p-6 text-slate-500">
                左の一覧から生徒を選択してください
                </div>
            ) : (
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs text-slate-500 mb-3">
                    表示名（編集可）
                    </label>
                    <input
                    className="w-full border border-slate-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-100"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-xs text-slate-500 mb-3">
                    ユーザーネーム
                    </label>
                    <input
                    className="w-full border border-slate-100 rounded-md px-3 py-2 bg-slate-50"
                    value={selected.username || ''}
                    readOnly
                    />
                </div>
                <div>
                    <label className="block text-xs text-slate-500 mb-3">
                    電話番号
                    </label>
                    <input
                    className="w-full border border-slate-100 rounded-md px-3 py-2 bg-slate-50"
                    value={selectedPhoneDisplay}
                    readOnly
                    />
                </div>
                <div>
                    <label className="block text-xs text-slate-500 mb-3">
                    誕生日（編集可）
                    </label>
                    <input
                    type="date"
                    className="w-full border border-slate-200 rounded-md px-3 py-2 bg-white text-sm focus:outline-none"
                    value={editBirth}
                    onChange={(e) => setEditBirth(e.target.value)}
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
                <div className="md:col-span-2 mt-2 flex justify-end">
                    <button
                    className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                    onClick={save}
                    >
                    保存
                    </button>
                </div>
                </div>
            )}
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
    );
}