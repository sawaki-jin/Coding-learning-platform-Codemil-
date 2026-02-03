import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../db.mjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { requireAuth } from '../middleware/requireAuth.mjs';

const router = Router();

/* ───────── ヘルパ ───────── */
function toMySQLDateTime(input: string | Date | null | undefined): string | null {
    if (!input) return null;

    if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(input)) {
        return input;
    }

    const d = new Date(input as any);
    if (Number.isNaN(d.getTime())) return null;

    const pad = (n: number) => String(n).padStart(2, '0');
    const y = d.getUTCFullYear();
    const m = pad(d.getUTCMonth() + 1);
    const day = pad(d.getUTCDate());
    const hh = pad(d.getUTCHours());
    const mm = pad(d.getUTCMinutes());
    const ss = pad(d.getUTCSeconds());
    return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
}

function isValidPeriod(start: string | Date | null | undefined, end: string | Date | null | undefined) {
    const s = new Date(start as any).getTime();
    const e = new Date(end as any).getTime();
    return Number.isFinite(s) && Number.isFinite(e) && s < e;
}

/** uid → users.user_id */
async function getMyUserId(uid: string): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT user_id FROM users WHERE uid = ? LIMIT 1',
        [uid],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0].user_id as number;
}

/* ─────────────────────────────────────────
    GET: 現在有効な限定イベント
    /api/limited-questions/active-by-question/:question_id
────────────────────────────────────────── */
router.get('/active-by-question/:question_id', requireAuth, async (req: Request, res: Response): Promise<void> => {
    const qid = Number(req.params.question_id);
    if (!Number.isFinite(qid) || qid <= 0) {
        res.status(400).json({ error: 'invalid question_id' });
        return;
    }

    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        `
        SELECT
            lq.limited_question_id,
            lq.question_id,
            lq.title,
            lq.event_start_at,
            lq.event_end_at
        FROM limited_question AS lq
        WHERE lq.question_id = ?
            AND lq.event_start_at IS NOT NULL
            AND lq.event_end_at   IS NOT NULL
            AND UTC_TIMESTAMP() >= lq.event_start_at
            AND UTC_TIMESTAMP() <  lq.event_end_at
        ORDER BY lq.event_start_at DESC, lq.limited_question_id DESC
        LIMIT 1
        `,
        [qid],
        );

        if (!rows.length) {
        res.status(404).json({ error: 'no active limited event for this question' });
        return;
        }

        const row = rows[0];
        res.json({
        limited_question_id: Number(row.limited_question_id),
        question_id: Number(row.question_id),
        title: row.title,
        event_start_at: row.event_start_at,
        event_end_at: row.event_end_at,
        });
    } catch (e) {
        console.error('limited active-by-question error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    GET: 最新の限定イベント
    /api/limited-questions/latest-by-question/:question_id
────────────────────────────────────────── */
router.get('/latest-by-question/:question_id', requireAuth, async (req: Request, res: Response): Promise<void> => {
    const qid = Number(req.params.question_id);
    if (!Number.isFinite(qid) || qid <= 0) {
        res.status(400).json({ error: 'invalid question_id' });
        return;
    }

    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        `
        SELECT
            lq.limited_question_id,
            lq.question_id,
            lq.title,
            lq.event_start_at,
            lq.event_end_at
        FROM limited_question AS lq
        WHERE lq.question_id = ?
        ORDER BY lq.event_start_at DESC, lq.limited_question_id DESC
        LIMIT 1
        `,
        [qid],
        );

        if (!rows.length) {
        res.status(404).json({ error: 'no limited event for this question' });
        return;
        }

        const row = rows[0];
        res.json({
        limited_question_id: Number(row.limited_question_id),
        question_id: Number(row.question_id),
        title: row.title,
        event_start_at: row.event_start_at,
        event_end_at: row.event_end_at,
        });
    } catch (e) {
        console.error('limited latest-by-question error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    GET: 期間限定問題 1件取得
    /api/limited-questions/:limited_question_id
────────────────────────────────────────── */
router.get('/:limited_question_id', requireAuth, async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.limited_question_id);
    if (!Number.isFinite(id) || id <= 0) {
        res.status(400).json({ error: 'invalid id' });
        return;
    }

    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        `
        SELECT
            lq.limited_question_id,
            lq.question_id,
            lq.title,
            lq.event_start_at,
            lq.event_end_at,
            lq.created_at,
            lq.updated_at,
            q.title        AS question_title,
            q.public_flag  AS public_flag          -- ← question 由来に修正
        FROM limited_question AS lq
        LEFT JOIN question AS q ON q.question_id = lq.question_id
        WHERE lq.limited_question_id = ?
        LIMIT 1
        `,
        [id],
        );

        if (!rows.length) {
        res.status(404).json({ error: 'not found' });
        return;
        }

        const r = rows[0];
        res.json({
        limited_question_id: Number(r.limited_question_id),
        question_id: Number(r.question_id),
        title: r.title,
        event_start_at: r.event_start_at,
        event_end_at: r.event_end_at,
        created_at: r.created_at,
        updated_at: r.updated_at,
        question_title: r.question_title ?? null,
        public_flag: (r.public_flag ? 1 : 0),
        });
    } catch (e) {
        console.error('limited get one error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    POST: 期間限定問題 作成
────────────────────────────────────────── */
router.post('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
    try {
        const {
        question_id,
        title,
        event_title,
        event_start_at,
        event_end_at,
        public_flag,
        } = req.body ?? {};

        const startDT = toMySQLDateTime(event_start_at);
        const endDT   = toMySQLDateTime(event_end_at);
        if (!startDT || !endDT || !isValidPeriod(event_start_at, event_end_at)) {
        res.status(400).json({ error: 'Invalid event period' });
        return;
        }

        const normPublic: 0 | 1 =
        (public_flag === 1 || public_flag === '1' || public_flag === true || public_flag === 'true') ? 1 : 0;

        let qid = Number(question_id);

        if (!Number.isFinite(qid)) {
        if (!title?.trim()) {
            res.status(400).json({ error: 'Missing title for new question' });
            return;
        }

        const { uid } = req as Request & { uid: string };
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        const placeholderQuestionText = '（限定イベント用の新規問題。後で編集してください）';
        const placeholderCorrectAns1  = '（後で設定してください）';

      // 新規 question を限定＆公開フラグ付きで作成
        const [qres] = await pool.execute<ResultSetHeader>(
            `INSERT INTO question (
                title, creator_id, category, difficulty,
                question, constraints, input_format, input_desc, output_format, output_desc, hint,
                sample_input1, sample_input2, sample_input3,
                sample_answer1, sample_answer2, sample_answer3,
                correct_input1,  correct_input2,  correct_input3,  correct_input4,  correct_input5,
                correct_answer1, correct_answer2, correct_answer3, correct_answer4, correct_answer5,
                limited_question, public_flag
            ) VALUES (?,?,?,?,?,
                    ?,?,?,?,?,?,
                    ?,?,?, ?,?,?,
                    ?,?,?,?,?,
                    ?,?,?,?,?,
                    1, ?)`,
            [
            title.trim(), myUserId, 'その他', 'ふつう',
            placeholderQuestionText, null, null, null, null, null, null,
            null, null, null,
            null, null, null,
            null, null, null, null, null,
            placeholderCorrectAns1, null, null, null, null,
            normPublic,
            ],
        );
        qid = (qres as ResultSetHeader).insertId;
        } else {
        await pool.execute(
            'UPDATE question SET limited_question = 1 WHERE question_id = ?',
            [qid],
        );
        await pool.execute(
            'UPDATE question SET public_flag = ? WHERE question_id = ?',
            [normPublic, qid],
        );
        }

        const shownTitle = (event_title ?? title ?? '').toString().trim() || `Q#${qid}`;

        await pool.execute(
        `INSERT INTO limited_question
            (question_id, title, event_start_at, event_end_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [qid, shownTitle, startDT, endDT],
        );

        res.status(201).json({ ok: true, question_id: qid });
    } catch (e) {
        console.error('limited create error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    PATCH: 期間限定問題 更新
────────────────────────────────────────── */
router.patch('/:limited_question_id', requireAuth, async (req: Request, res: Response): Promise<void> => {
    try {
        const id = Number(req.params.limited_question_id);
        if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'invalid id' });
        return;
        }

        const { title, event_start_at, event_end_at } = req.body ?? {};
        const set: string[] = [];
        const vals: any[] = [];

        if (typeof title === 'string') {
        set.push('title = ?');
        vals.push(title.trim());
        }
        if (event_start_at != null) {
        const s = toMySQLDateTime(event_start_at);
        if (!s) {
            res.status(400).json({ error: 'invalid event_start_at' });
            return;
        }
        set.push('event_start_at = ?');
        vals.push(s);
        }
        if (event_end_at != null) {
        const e = toMySQLDateTime(event_end_at);
        if (!e) {
            res.status(400).json({ error: 'invalid event_end_at' });
            return;
        }
        set.push('event_end_at = ?');
        vals.push(e);
        }
        if (set.length === 0) {
        res.status(400).json({ error: 'no editable fields' });
        return;
        }
        set.push('updated_at = NOW()');

        await pool.execute(
        `UPDATE limited_question SET ${set.join(', ')} WHERE limited_question_id = ?`,
        [...vals, id],
        );
        res.sendStatus(204);
    } catch (e) {
        console.error('limited update error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    GET: 期間限定問題 一覧（公開）
    - /api/limited-questions/
    - /api/limited-questions/list
    返却: { items: Array<{ id, question_id, title, event_start_at, event_end_at, question_title, public_flag }> }
   ───────────────────────────────────────── */

async function getLimitedList(): Promise<Array<{
    id: number;
    question_id: number | null;
    title: string;
    event_start_at: string | null;
    event_end_at: string | null;
    question_title: string | null;
    public_flag: 0 | 1;
}>> {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        `
        SELECT
            lq.limited_question_id AS id,
            lq.question_id,
            lq.title,
            lq.event_start_at,
            lq.event_end_at,
            q.title       AS question_title,
            (CASE WHEN q.public_flag THEN 1 ELSE 0 END) AS public_flag
        FROM limited_question AS lq
        LEFT JOIN question AS q ON q.question_id = lq.question_id
        ORDER BY COALESCE(lq.event_start_at, '1970-01-01 00:00:00') DESC,
                lq.limited_question_id DESC
        `
        );
        if (Array.isArray(rows)) {
        return rows.map(r => ({
            id: Number(r.id),
            question_id: r.question_id != null ? Number(r.question_id) : null,
            title: (r as any).title ?? `限定問題 ${r.id}`,
            event_start_at: (r as any).event_start_at ?? null,
            event_end_at: (r as any).event_end_at ?? null,
            question_title: (r as any).question_title ?? null,
            public_flag: ((r as any).public_flag ? 1 : 0) as 0 | 1,
        }));
        }
    } catch (err: any) {
        if (err?.errno !== 1146 && err?.code !== 'ER_NO_SUCH_TABLE') {
        throw err;
        }
    }

    const [rows2] = await pool.query<RowDataPacket[]>(
        `
        SELECT DISTINCT p.limited_question_id AS id
        FROM user_limited_question_progress p
        WHERE p.limited_question_id IS NOT NULL
        ORDER BY id ASC
        `
    );
    return (rows2 ?? []).map(r => ({
        id: Number(r.id),
        question_id: null,
        title: `限定問題 ${Number(r.id)}`,
        event_start_at: null,
        event_end_at: null,
        question_title: null,
        public_flag: 1 as 0 | 1,
    }));
}

/** GET /api/limited-questions/ */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
    try {
        const items = await getLimitedList();
        res.json({ items });
    } catch (e) {
        console.error('limited list error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

/** GET /api/limited-questions/list */
router.get('/list', async (_req: Request, res: Response): Promise<void> => {
    try {
        const items = await getLimitedList();
        res.json({ items });
    } catch (e) {
        console.error('limited list error:', e);
        res.status(500).json({ error: 'Database error' });
    }
});

export default router;