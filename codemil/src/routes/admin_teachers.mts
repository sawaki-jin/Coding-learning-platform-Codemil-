import { Router, type Request, type Response } from 'express';
import pool from '../db.mjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { requireAdmin } from '../middleware/requireAdmin.mts';

const router = Router();

interface ContactRow extends RowDataPacket {
    contact_id: number;
    user_id: number;
    email: string;
    contact_type: string;
    real_name: string|null;
    phone: string|null;
    org_name: string|null;
    message: string;
    is_resolved: number;
    created_at: string;
    username: string|null;
    name: string|null;
}

router.get('/teacher-applications', requireAdmin, async (_req: Request, res: Response) => {
    const [rows] = await pool.query<ContactRow[]>(
        `SELECT c.*, u.username, u.name
        FROM contact c
        LEFT JOIN users u ON u.user_id = c.user_id
        WHERE c.contact_type = 'teacher_account'
        ORDER BY c.created_at DESC, c.contact_id DESC`
    );
    res.json(rows);
});

router.get('/contacts', requireAdmin, async (req: Request, res: Response) => {
    const type = (req.query.type as string) || 'all';
    const where =
        type === 'normal'
        ? `WHERE c.contact_type <> 'teacher_account'`
        : type === 'teacher'
        ? `WHERE c.contact_type = 'teacher_account'`
        : '';
    const [rows] = await pool.query<ContactRow[]>(
        `SELECT c.*, u.username, u.name
        FROM contact c
        LEFT JOIN users u ON u.user_id = c.user_id
        ${where}
        ORDER BY c.created_at DESC, c.contact_id DESC`
    );
    res.json(rows);
});

router.post('/teacher-applications/:id/approve', requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid id' });
        return;
    }

    // 申請の取得
    const [rows] = await pool.query<ContactRow[]>(
        `SELECT c.*, u.user_id AS u_user_id
        FROM contact c
        JOIN users u ON u.user_id = c.user_id
        WHERE c.contact_id = ? AND c.contact_type = 'teacher_account'
        LIMIT 1`,
        [id]
    );
    if (!rows.length) {
        res.status(404).json({ error: 'Application not found' });
        return;
    }
    const app = rows[0];

    // 既に処理済みなら早期リターン（冪等）
    if (app.is_resolved === 1) {
        res.status(200).json({ ok: true, alreadyResolved: true });
        return;
    }

    // users.authority=teacher に更新
    await pool.query<ResultSetHeader>(
        `UPDATE users SET authority = 'teacher' WHERE user_id = ?`,
        [app.user_id]
    );

    // contact を処理済みに
    await pool.query<ResultSetHeader>(
        `UPDATE contact SET is_resolved = 1 WHERE contact_id = ?`,
        [id]
    );

    res.status(200).json({ ok: true });
});

export default router;