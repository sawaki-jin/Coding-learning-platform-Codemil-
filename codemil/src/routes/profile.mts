import {
    Router,
    type Request,
    type Response,
} from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth } from '../middleware/requireAuth.mjs';
import pool from '../db.mjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import admin from '../firebaseAdmin.mjs';

const router = Router();

/*------------------------------------------------
    型定義：SELECT 結果用
------------------------------------------------*/
interface ProfileRow extends RowDataPacket {
    display_name: string | null;
    username: string | null;
    email: string | null;
    phone: string | null;
    birthdate: string | null;        // YYYY-MM-DD
    authority: string;
    google_linked: 0 | 1;
    avatar_image_id?: number | null;
    avatar_filename?: string | null;
}

/*------------------------------------------------
    1. プロフィール取得
    GET /api/profile
------------------------------------------------*/
router.get('/', requireAuth, async (req, res) => {
    try {
        const { uid } = req as Request & { uid: string };

        const [rows] = await pool.execute<any[]>(
        `SELECT
            u.name AS display_name,
            u.username,
            u.email,
            u.phone,
            DATE_FORMAT(u.birthdate, '%Y-%m-%d') AS birthdate,
            u.authority,
            u.google_linked,
            i.image_id        AS avatar_image_id,
            i.filename        AS avatar_filename,
            u.background_id   AS background_id,
            b.filename        AS background_filename
        FROM users u
        LEFT JOIN images      i ON i.image_id      = u.image_id
        LEFT JOIN backgrounds b ON b.background_id = u.background_id
        WHERE u.uid = ?`,
        [uid],
        );

        if (rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
        }

        const u = rows[0];
        res.json({
        displayName: u.display_name,
        username: u.username,
        email: u.email,
        phone: u.phone,
        birthDate: u.birthdate,
        authority: u.authority,
        googleLinked: Boolean(u.google_linked),
        avatarImageId: u.avatar_image_id ?? null,
        avatarFilename: u.avatar_filename ?? 'default.png',
        backgroundId: u.background_id ?? null,
        backgroundFilename: u.background_filename ?? null,
        });
    } catch (err) {
        console.error('Profile fetch error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/*------------------------------------------------
    1.5 画像一覧
    GET /api/profile/images
------------------------------------------------*/
router.get('/images', requireAuth, async (_req: Request, res: Response) => {
    try {
        const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT image_id, name, filename FROM images ORDER BY image_id ASC'
        );
        const list = rows.map((r) => ({
        imageId: Number(r.image_id),
        name: String(r.name),
        filename: String(r.filename),
        }));
        res.json(list);
    } catch (err) {
        console.error('Profile images fetch error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

// GET /api/profile/backgrounds
router.get('/backgrounds', requireAuth, async (_req: Request, res: Response) => {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT background_id, name, filename FROM backgrounds ORDER BY background_id ASC'
        );
        const list = rows.map(r => ({
        backgroundId: Number(r.background_id),
        name: String(r.name),
        filename: String(r.filename),
        }));
        res.json(list);
    } catch (err) {
        console.error('Profile backgrounds fetch error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/*------------------------------------------------
    2. 基本項目更新
    PATCH /api/profile
------------------------------------------------*/
router.patch('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
    const { uid } = req as Request & { uid: string };

    const allowed: Record<string, string> = {
        displayName: 'name',
        username:    'username',
        phone:       'phone',
        birthDate:   'birthdate',
        imageId:     'image_id',
        backgroundId:'background_id',
    };

    const entries = Object.entries(req.body).filter(([k]) => k in allowed);
    if (entries.length === 0) { res.status(400).json({ error: 'No valid fields' }); return; }

    const setClause = entries.map(([k]) => `${allowed[k]} = ?`).join(', ');

    const values = await Promise.all(entries.map(async ([k, v]) => {
        if (k === 'birthDate') {
        return typeof v === 'string' ? v.slice(0, 10) : null;
        }
        if (k === 'imageId') {
        const id = Number(v);
        if (!Number.isInteger(id) || id <= 0) return 1;
        const [chk] = await pool.execute<RowDataPacket[]>('SELECT 1 FROM images WHERE image_id = ? LIMIT 1', [id]);
        return (Array.isArray(chk) && chk.length > 0) ? id : 1;
        }
        if (k === 'backgroundId') {
        if (v === null) return null;
        const id = Number(v);
        if (!Number.isInteger(id) || id <= 0) return null;
        const [chk] = await pool.execute<RowDataPacket[]>('SELECT 1 FROM backgrounds WHERE background_id = ? LIMIT 1', [id]);
        return (Array.isArray(chk) && chk.length > 0) ? id : null;
        }
        return (typeof v === 'string' && v.trim() === '') ? null : v;
    }));

    await pool.execute<ResultSetHeader>(`UPDATE users SET ${setClause} WHERE uid = ?`, [...values, uid]);
    res.sendStatus(204);
});

/*------------------------------------------------
    3. メールアドレス変更
    PATCH /api/profile/email
------------------------------------------------*/
router.patch(
    '/email',
    requireAuth,
    body('newEmail').isEmail(),
    async (req: Request, res: Response): Promise<void> => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
        }

        try {
        const { uid } = req as Request & { uid: string };
        const { newEmail } = req.body;

        await pool.execute<ResultSetHeader>(
            'UPDATE users SET email = ? WHERE uid = ?',
            [newEmail, uid],
        );
        res.sendStatus(204);
        } catch (err) {
        console.error('Email update error:', err);
        res.status(500).json({ error: 'Database error' });
        }
    },
);

/*------------------------------------------------
    4. パスワード変更
    PUT /api/profile/:uid/password
------------------------------------------------*/
router.put(
    '/:uid/password',
    requireAuth,
    body('passwordHash').isLength({ min: 60, max: 60 }),
    async (req: Request, res: Response): Promise<void> => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
        }

        try {
        const { uid } = req.params;
        const { passwordHash } = req.body;

        await pool.execute<ResultSetHeader>(
            'UPDATE users SET password = ? WHERE uid = ?',
            [passwordHash, uid],
        );

        res.sendStatus(204);
        } catch (err) {
        console.error('Password update error:', err);
        res.status(500).json({ error: 'Database error' });
        }
    },
);

/* 本登録後に authority を student→user へ昇格する */
router.patch('/upgrade', async (req: Request, res: Response): Promise<void> => {
    const { uid } = req.body;
    if (!uid) {
        res.status(400).json({ error: 'uid 必須' });
        return;
    }

    try {
        /* ---------- DB 更新 ---------- */
        await pool.execute('UPDATE users SET authority = ? WHERE uid = ?', ['user', uid]);

        /* ---------- Firebase CustomClaims 更新 ---------- */
        await admin.auth().setCustomUserClaims(uid, { role: 'user' });

        res.json({ message: 'アップグレード成功' });
    } catch (err) {
        console.error('upgrade-error:', err);
        res.status(500).json({ error: 'サーバー内部エラー' });
    }
});

export default router;