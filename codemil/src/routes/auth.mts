import { Router } from 'express';
import type { Request, Response } from 'express';
import admin from '../firebaseAdmin.mts';
import pool from '../db.mts';
import type { RowDataPacket } from 'mysql2';

const router = Router();

router.post('/firebase-register', async (req: Request, res: Response): Promise<void> => {
    const {
        uid,name,username,email,phone,gender,birthdate,token,
    } = req.body;

    try {
        // Firebaseトークンの検証
        const decoded = await admin.auth().verifyIdToken(token);
        if (decoded.uid !== uid) {
        res.status(401).json({ error: 'UIDとトークンが一致しません' });
        return;
        }

        // 既に登録されていないか確認（uid重複回避）
        const [exists] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM users WHERE uid = ?',
        [uid]
        );

        if (exists.length > 0) {
        res.status(409).json({ error: '既に登録済みです' });
        return;
        }

        // ユーザー情報を登録
        await pool.query(
        `INSERT INTO users
            (uid, name, username, email, phone, gender, birthdate, created_day, authority, user_rank)
        VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?)`,
        [
            uid,
            name,
            username || null,
            email,
            phone || null,
            gender || null,
            birthdate || null,
            'user',
            'newbie',
        ]
        );

        res.json({ message: 'ユーザー登録成功' });
    } catch (err) {
        console.error('登録エラー:', err);
        res.status(500).json({ error: 'サーバー内部エラー' });
    }
});

router.post('/firebase-login', async (req: Request, res: Response): Promise<void> => {
    const { uid, email, token } = req.body;

    try {
        // Firebase IDトークンを検証
        const decoded = await admin.auth().verifyIdToken(token);

        if (decoded.uid !== uid) {
            res.status(401).json({ error: '不正なトークンです' });
            return;
        }

        const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM users WHERE uid = ?',
        [uid]
        );
        if (rows.length === 0) {
        res.status(403).json({ error: '未登録ユーザーです' });
        return;
        }
        if (
        rows[0].authority === 'student' &&        // まだ student
        decoded.email_verified === true &&        // メール認証済み
        !rows[0].email.endsWith('@students.local') // ダミーでない
        ) {
        /* DB を user に */
        await pool.execute(
            'UPDATE users SET authority = ? WHERE uid = ?',
            ['user', uid]
        );
        /* CustomClaims も更新 */
        await admin.auth().setCustomUserClaims(uid, { role: 'user' });
        }

        /* --------- email が変わっていたら DB を同期 --------- */
        if (rows[0].email !== email) {
        // UNIQUE 制約がある場合は二重登録を防ぐチェックを追加
        const [dup] = await pool.query<RowDataPacket[]>(
            'SELECT 1 FROM users WHERE email = ? AND uid <> ? LIMIT 1',
            [email, uid]
        );
        if (dup.length > 0) {
            res.status(409).json({ error: 'このメールアドレスは既に使われています' });
            return;
        }

        await pool.execute(
            'UPDATE users SET email = ? WHERE uid = ?',
            [email, uid]
        );
    }

        res.json({ message: 'ログイン成功' });
    } catch (err) {
        console.error('ログイン処理エラー:', err);
        res.status(500).json({ error: 'サーバー内部エラー' });
    }
});

router.post('/resolve-email', async (req: Request, res: Response): Promise<void> => {
    const { identifier } = req.body;

    if (!identifier) {
        res.status(400).json({ error: 'ユーザー名またはメールアドレスが必要です' });
        return;
    }

    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT email FROM users WHERE email = ? OR username = ? LIMIT 1',
        [identifier, identifier]
        );

        if (rows.length === 0) {
        res.status(404).json({ error: '該当ユーザーが存在しません' });
        return;
        }

        res.json({ email: rows[0].email });
    } catch (err) {
        console.error("resolve-emailエラー:", err);
        res.status(500).json({ error: 'サーバー内部エラー' });
    }
});

router.post('/firebase-link', async (req: Request, res: Response): Promise<void> => {
    const { uid, email, token } = req.body;

    try {
        const decoded = await admin.auth().verifyIdToken(token);
        if (decoded.uid !== uid) {
            res.status(401).json({ error: 'トークンのUIDと一致しません' });
            return;
        }

        // 該当ユーザーが存在するか確認
        const [rows] = await pool.query<RowDataPacket[]>(
            'SELECT * FROM users WHERE uid = ? AND email = ?',
            [uid, email]
        );

        if (rows.length === 0) {
            res.status(404).json({ error: '該当ユーザーが存在しません' });
            return;
        }

        // Google連携フラグを更新
        await pool.query(
            'UPDATE users SET google_linked = TRUE WHERE uid = ?',
            [uid]
        );

        res.json({ message: 'Googleアカウントと正常に紐付けされました' });
    } catch (err) {
        console.error('Google連携エラー:', err);
        res.status(500).json({ error: 'サーバー内部エラー' });
    }
});

router.post(
    '/admin-create-student',
    async (req: Request, res: Response): Promise<void> => {
        const { name, username, password } = req.body;

        if (!name || !username || !password) {
        res.status(400).json({ error: 'name, username, password 必須' });
        return;
        }

        // 管理者トークンで実行しているかは別途ミドルウェアで検証している想定

        const pseudoEmail = `${username}@students.local`;

        try {
        /* ---------- Firebase 側にユーザー作成 ---------- */
        const fbUser = await admin.auth().createUser({
            email: pseudoEmail,
            password,
            displayName: name,
        });

        // カスタムクレームで role=student を付与
        await admin.auth().setCustomUserClaims(fbUser.uid, { role: 'student' });

        /* ---------- DB に登録 ---------- */
        await pool.execute(
            `INSERT INTO users
            (uid, name, username, email, authority, user_rank, created_day)
            VALUES (?, ?, ?, ?, 'student', 'novice', CURDATE())`,
            [fbUser.uid, name, username, pseudoEmail]
        );

        res.json({ message: '生徒アカウント作成成功' });
        } catch (err: any) {
        console.error('admin-create-student エラー:', err);
        // 既にメールが使われていると Firebase 側が 'auth/email-already-exists'
        if (err.code === 'auth/email-already-exists') {
            res.status(409).json({ error: 'そのユーザー名は既に存在します' });
        } else {
            res.status(500).json({ error: 'サーバー内部エラー' });
        }
        }
    }
);

export default router;