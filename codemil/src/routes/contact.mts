import { Router, type Request, type Response } from 'express';
import pool from '../db.mjs';
import { z } from 'zod';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { requireAuth } from '../middleware/requireAuth.mjs';

const router = Router();

/* バリデーション */
const schema = z.object({
    name:        z.string().max(100),
    nameKana:    z.string().max(100).optional().default(''),
    email:       z.string().email(),
    contactType: z.enum(['bug','feature','question','account','feedback','teacher_account','other']),
    message:     z.string().max(5000).optional().default(''),
    // 教員申請用（teacher_account時は必須）
    real_name:   z.string().max(100).optional().default(''),
    phone:       z.string().max(20).regex(/^[0-9+\-() #]*$/).optional().default(''),
    org_name:    z.string().max(255).optional().default(''),
}).superRefine((data, ctx) => {
    if (data.contactType === 'teacher_account') {
        if (!data.real_name) ctx.addIssue({ code: 'custom', message: 'real_name is required', path: ['real_name'] });
        if (!data.phone)     ctx.addIssue({ code: 'custom', message: 'phone is required',     path: ['phone'] });
        if (!data.org_name)  ctx.addIssue({ code: 'custom', message: 'org_name is required',  path: ['org_name'] });
    } else {
        // 通常問い合わせではmessage必須
        if (!data.message) {
        ctx.addIssue({ code: 'custom', message: 'message is required', path: ['message'] });
        }
    }
});

interface AuthRequest extends Request {
    uid?: string;
}
interface UserIdRow extends RowDataPacket {
    user_id: number;
}

router.post('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid payload', issues: parsed.error.issues });
        return;
    }
    const uid = req.uid;
    if (!uid) {
        res.status(401).json({ error: 'Unauthenticated' });
        return;
    }

    const [rows] = await pool.execute<UserIdRow[]>(
        'SELECT user_id FROM users WHERE uid = ?',
        [uid]
    );
    if (rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
    }
    const { user_id } = rows[0];

    const {
        email,
        contactType,
        message,
        real_name,
        phone,
        org_name,
    } = parsed.data;

    // contactにINSERT（real_name/phone/org_nameも保存）
    const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO contact
        (user_id, email, contact_type, real_name, phone, org_name, message, is_resolved, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, FALSE, NOW())`,
        [user_id, email, contactType, real_name, phone, org_name, message]
    );

    res.status(201).json({ contactId: result.insertId });
    return;
});

// --- 問い合わせを処理済みにするエンドポイント追加 ---
router.post('/:id/resolve', requireAuth, async (req: AuthRequest, res: Response) => {
    const uid = req.uid;
    if (!uid) {
        res.status(401).json({ error: 'Unauthenticated' });
        return;
    }
    const contactId = Number(req.params.id);
    // 管理者のみ許可（必要なら追加）
    // const [userRows] = await pool.execute<UserIdRow[]>('SELECT authority FROM users WHERE uid = ?', [uid]);
    // if (!userRows.length || userRows[0].authority !== 'admin') {
    //     res.status(403).json({ error: 'Forbidden' });
    //     return;
    // }
    // is_resolvedを1に更新
    const [result] = await pool.execute<ResultSetHeader>(
        'UPDATE contact SET is_resolved = 1 WHERE contact_id = ?',
        [contactId]
    );
    res.json({ ok: true, affectedRows: result.affectedRows });
});

export default router;