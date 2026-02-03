import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../db.mjs';
import type { RowDataPacket } from 'mysql2';
import { requireAuth } from '../middleware/requireAuth.mjs';

const router = Router();

/** uid -> user_id */
async function uidToUserId(uid: string): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT user_id FROM users WHERE uid = ? LIMIT 1',
        [uid],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0].user_id as number;
}

/* ─────────────────────────────────────────
    全体の上位10名（公開）
    GET /api/ranking/top
   ───────────────────────────────────────── */
router.get('/top', async (_req: Request, res: Response) => {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT r.user_id, u.name,
                r.total_score, r.total_time,
                i.filename AS avatar_filename
            FROM ranking r
            JOIN users u ON u.user_id = r.user_id
            LEFT JOIN images i ON i.image_id = u.image_id
            WHERE r.total_score > 0
            ORDER BY r.total_score DESC, r.total_time ASC, r.user_id ASC
            LIMIT 10`,
        );

        // 表示用に 1..N の連番 rank を付与（必要なら DENSE_RANK() に差し替え可）
        const top = (rows ?? []).map((r, i) => ({
        user_id: r.user_id as number,
        name: (r.name as string) ?? `User#${r.user_id}`,
        total_score: Number(r.total_score) || 0,
        total_time: Number(r.total_time) || 0,
        rank: i + 1,
        avatar_filename: (r as any).avatar_filename ?? 'default.png',
        }));

        res.json({ top });
    } catch (err) {
        console.error('ranking top error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    自分の順位（認証必須）
    GET /api/ranking/me
   ───────────────────────────────────────── */
router.get('/me', requireAuth, async (req: Request, res: Response) => {
    try {
        const { uid } = req as Request & { uid: string };
        const myUserId = await uidToUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: 'User not found' });
        return;
        }

        // 自分の累計がランキングに無ければ未参加扱い
        const [myRows] = await pool.query<RowDataPacket[]>(
        `SELECT r.user_id, u.name, r.total_score, r.total_time,
                i.filename AS avatar_filename
            FROM ranking r
            JOIN users u ON u.user_id = r.user_id
            LEFT JOIN images i ON i.image_id = u.image_id
            WHERE r.user_id = ? AND r.total_score > 0
            LIMIT 1`,
        [myUserId],
        );
        if (!Array.isArray(myRows) || myRows.length === 0) {
        res.json({ me: null });
        return;
        }
        const my = myRows[0];

        // ランク = 自分よりスコア高い or 同点で時間短い人数 + 1
        const [rankRows] = await pool.query<RowDataPacket[]>(
        `SELECT 1 + COUNT(*) AS my_rank
            FROM ranking r
            WHERE (r.total_score > ?)
            OR (r.total_score = ? AND r.total_time < ?)`,
        [my.total_score, my.total_score, my.total_time],
        );
        const myRank = Number(rankRows[0]?.my_rank ?? 1);

        res.json({
        me: {
            user_id: my.user_id as number,
            name: (my.name as string) ?? `User#${my.user_id}`,
            total_score: Number(my.total_score) || 0,
            total_time: Number(my.total_time) || 0,
            rank: myRank,
            avatar_filename: (my as any).avatar_filename ?? 'default.png',
        },
        });
    } catch (err) {
        console.error('ranking me error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    問題ごとの上位10名（公開）
    GET /api/ranking/question/:limitedQuestionId/top
   ───────────────────────────────────────── */
router.get('/question/:limitedQuestionId/top', async (req: Request, res: Response) => {
    try {
        const limitedQuestionId = Number(req.params.limitedQuestionId ?? '0');
        if (!Number.isInteger(limitedQuestionId) || limitedQuestionId <= 0) {
        res.status(400).json({ error: 'invalid limitedQuestionId' });
        return;
        }

        const [rows] = await pool.query<RowDataPacket[]>(
        `
        WITH best AS (
            SELECT
            p.user_id,
            p.limited_question_id,
            p.score,
            p.duration_us,
            p.completed_time,
            ROW_NUMBER() OVER (
                PARTITION BY p.limited_question_id, p.user_id
                ORDER BY p.score DESC,
                        p.duration_us ASC,
                        p.completed_time ASC
            ) AS rn
            FROM user_limited_question_progress p
            WHERE p.limited_question_id = ?
            AND p.score IS NOT NULL
            AND p.completed_time IS NOT NULL
        )
        SELECT
            b.user_id,
            u.name,
            b.score,
            b.duration_us,
            b.completed_time,
            i.filename AS avatar_filename
        FROM best b
        JOIN users u ON u.user_id = b.user_id
        LEFT JOIN images i ON i.image_id = u.image_id
        WHERE b.rn = 1
        ORDER BY b.score DESC, b.duration_us ASC, b.completed_time ASC, b.user_id ASC
        LIMIT 10
        `,
        [limitedQuestionId],
        );

        const top = (rows ?? []).map((r, i) => ({
        user_id: Number(r.user_id),
        name: (r.name as string) ?? `User#${r.user_id}`,
        score: Number(r.score) || 0,
        duration_us: Number(r.duration_us) || 0,
        completed_time: r.completed_time, // string or Date (mysql2設定次第)
        rank: i + 1,
        avatar_filename: (r as any).avatar_filename ?? 'default.png',
        }));

        res.json({ question_id: limitedQuestionId, top });
    } catch (err) {
        console.error('ranking question top error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ─────────────────────────────────────────
    問題ごとの自分の順位（認証必須）
    GET /api/ranking/question/:limitedQuestionId/me
   ───────────────────────────────────────── */
router.get('/question/:limitedQuestionId/me', requireAuth, async (req: Request, res: Response) => {
    try {
        const limitedQuestionId = Number(req.params.limitedQuestionId ?? '0');
        if (!Number.isInteger(limitedQuestionId) || limitedQuestionId <= 0) {
        res.status(400).json({ error: 'invalid limitedQuestionId' });
        return;
        }

        const { uid } = req as Request & { uid: string };
        const myUserId = await uidToUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: 'User not found' });
        return;
        }

        // 自分のベスト記録を取得
        const [myRows] = await pool.query<RowDataPacket[]>(
        `
        WITH best AS (
            SELECT
            p.user_id,
            p.score,
            p.duration_us,
            p.completed_time,
            ROW_NUMBER() OVER (
                PARTITION BY p.limited_question_id, p.user_id
                ORDER BY p.score DESC,
                        p.duration_us ASC,
                        p.completed_time ASC
            ) AS rn
            FROM user_limited_question_progress p
            WHERE p.limited_question_id = ?
            AND p.score IS NOT NULL
            AND p.completed_time IS NOT NULL
        )
        SELECT user_id, score, duration_us, completed_time
        FROM best
        WHERE rn = 1 AND user_id = ?
        LIMIT 1
        `,
        [limitedQuestionId, myUserId],
        );

        if (!Array.isArray(myRows) || myRows.length === 0) {
        // その問題で未達成
        res.json({ question_id: limitedQuestionId, me: null });
        return;
        }

        const my = myRows[0];

        // 自分より上位の人数を数える（スコア高い、または同点で時間が短い）
        const [rankRows] = await pool.query<RowDataPacket[]>(
        `
        WITH best AS (
            SELECT
            p.user_id,
            p.score,
            p.duration_us,
            p.completed_time,
            ROW_NUMBER() OVER (
                PARTITION BY p.limited_question_id, p.user_id
                ORDER BY p.score DESC,
                        p.duration_us ASC,
                        p.completed_time ASC
            ) AS rn
            FROM user_limited_question_progress p
            WHERE p.limited_question_id = ?
            AND p.score IS NOT NULL
            AND p.completed_time IS NOT NULL
        ),
        lb AS (
            SELECT user_id, score, duration_us
            FROM best
            WHERE rn = 1
        )
        SELECT
            1 + SUM(
            CASE
                WHEN lb.score > ? THEN 1
                WHEN lb.score = ? AND lb.duration_us < ? THEN 1
                ELSE 0
            END
            ) AS my_rank
        FROM lb
        `,
        [limitedQuestionId, my.score, my.score, my.duration_us],
        );

        const myRank = Number(rankRows?.[0]?.my_rank ?? 1);

        // 表示用にユーザー名やアバターも付与
        const [userRows] = await pool.query<RowDataPacket[]>(
        `
        SELECT u.name, i.filename AS avatar_filename
        FROM users u
        LEFT JOIN images i ON i.image_id = u.image_id
        WHERE u.user_id = ?
        LIMIT 1
        `,
        [myUserId],
        );
        const u = userRows?.[0];

        res.json({
        question_id: limitedQuestionId,
        me: {
            user_id: myUserId,
            name: (u?.name as string) ?? `User#${myUserId}`,
            score: Number(my.score) || 0,
            duration_us: Number(my.duration_us) || 0,
            completed_time: my.completed_time,
            rank: myRank,
            avatar_filename: (u as any)?.avatar_filename ?? 'default.png',
        },
        });
    } catch (err) {
        console.error('ranking question me error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});


export default router;