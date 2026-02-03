import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../db.mjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';
import { requireAuth } from '../middleware/requireAuth.mjs';

const router = Router();

type AuthedRequest = Request & { uid: string };

/* --------------------------------------------
 * ユーザID取得
 * ------------------------------------------ */
async function getMyUserId(uid: string): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT user_id FROM users WHERE uid = ? LIMIT 1',
        [uid],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return Number((rows[0] as any).user_id);
}

type DrillRow = RowDataPacket & {
    drill_id: number;
    title: string;
    textbook_id: number | null;
    difficulty: string;
    reward_coin: number;
};

/* --------------------------------------------
 * ドリル単体取得: GET /api/drill/:id
 * - drills から title を取得
 * - drill_id= のときは expected を直接返す（DBではなく直接）
 * ------------------------------------------ */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
    try {
        const drillId = Number(req.params.id);
        if (!Number.isFinite(drillId) || drillId < 1) {
        res.status(400).json({ error: 'BAD_DRILL_ID' });
        return;
        }

        const [rows] = await pool.query<DrillRow[]>(
        'SELECT drill_id, title, textbook_id, difficulty, reward_coin FROM drills WHERE drill_id = ? LIMIT 1',
        [drillId],
        );
        if (!Array.isArray(rows) || rows.length === 0) {
        res.status(404).json({ error: 'drill not found' });
        return;
        }

        const row = rows[0];
        const textbook_id = (row as any).textbook_id ?? null;
        const difficulty = (row as any).difficulty ?? null;
        const rewardCoin = Number((row as any).reward_coin ?? 0);

        // 個別ドリルの expected/text_input
        if (drillId === 2) {
        const text_input = ['こんにちはこどみる'];
        const expected = text_input;
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 4) {
        const text_input = ['こんにちは'];
        const expected = ['こんにちは', 'こんにちはこどみる'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 6) {
        const expected = [true, true, false];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
        });
        return;
        } else if (drillId === 7) {
        const text_input = ['こんにちはこどみる'];
        const expected = ['等しいです'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 8) {
        const text_input = ['こんばんは', 'こんばんは'];
        const expected = ['等しくないです', 'こんばんは'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 9) {
        const text_input = ['こんにちは', 'こんばんは'];
        const expected = ['等しいです'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 11) {
        const expected = ['1回ループしています。', '2回ループしています。', '3回ループしています。'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
        });
        return;
        } else if (drillId === 13) {
        const text_input = ['おはよう', 'こんにちは', 'こんばんは'];
        const expected = ['こんばんは'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 14) {
        const text_input = ['1', '2', '3', '4', '5', '6'];
        const expected = ['9'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        } else if (drillId === 15) {
        const text_input = ['テスト', '成功1', 'テスト', '成功2', 'テスト', '成功3'];
        const expected = ['テスト成功1', 'テスト成功2', 'テスト成功3'];
        res.json({
            drill_id: drillId,
            title: row.title,
            textbook_id,
            difficulty,
            reward_coin: rewardCoin,
            expected,
            text_input,
        });
        return;
        }

        res.json({
        drill_id: drillId,
        title: row.title,
        textbook_id,
        difficulty,
        reward_coin: rewardCoin,
        });
    } catch (err) {
        console.error('drill get error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* --------------------------------------------
 * 進捗取得: GET /api/drill/:id/progress
 * ------------------------------------------ */
router.get('/:id/progress', requireAuth, async (req: Request, res: Response): Promise<void> => {
    try {
        const drillId = Number(req.params.id);
        if (!Number.isFinite(drillId) || drillId < 1) {
        res.status(400).json({ error: 'BAD_DRILL_ID' });
        return;
        }

        const { uid } = req as AuthedRequest;
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: 'User not found' });
        return;
        }

        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT completed_at, favorite
            FROM user_drill_progress
            WHERE user_id = ? AND drill_id = ?
            LIMIT 1`,
        [myUserId, drillId],
        );

        if (!Array.isArray(rows) || rows.length === 0) {
        res.json({ exists: false, completed_at: null, favorite: 0 });
        return;
        }

        res.json({
        exists: true,
        completed_at: (rows[0] as any).completed_at ?? null,
        favorite: (rows[0] as any).favorite ? 1 : 0,
        });
    } catch (err) {
        console.error('drill progress get error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* --------------------------------------------
 * 進捗保存 + コイン付与: POST /api/drill/:id/progress
 * body: { completed: boolean }
 * - 報酬は drills.reward_coin を参照（クライアントは信用しない）
 * - 初回クリア時のみ users.coin を加算
 * ------------------------------------------ */
router.post('/:id/progress', requireAuth, async (req: Request, res: Response): Promise<void> => {
    const conn: PoolConnection = await pool.getConnection();
    try {
        const drillId = Number(req.params.id);
        if (!Number.isFinite(drillId) || drillId < 1) {
        res.status(400).json({ error: 'BAD_DRILL_ID' });
        return;
        }

        const { uid } = req as AuthedRequest;
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: 'User not found' });
        return;
        }

        const completed = !!(req as any).body?.completed;

        await conn.beginTransaction();

        // ユーザーコインをロック
        const [urows] = await conn.query<RowDataPacket[]>(
        'SELECT coin FROM users WHERE user_id = ? LIMIT 1 FOR UPDATE',
        [myUserId],
        );
        if (!Array.isArray(urows) || urows.length === 0) {
        await conn.rollback();
        res.status(404).json({ error: 'User not found' });
        return;
        }

        // drills をロックして reward_coin を取得
        const [drows] = await conn.query<RowDataPacket[]>(
        'SELECT reward_coin FROM drills WHERE drill_id = ? LIMIT 1 FOR UPDATE',
        [drillId],
        );
        if (!Array.isArray(drows) || drows.length === 0) {
        await conn.rollback();
        res.status(404).json({ error: 'drill not found' });
        return;
        }
        const rewardCoin = Math.max(0, Math.floor(Number((drows[0] as any).reward_coin ?? 0)));

        // 進捗をロックして初回か判定
        const [prows] = await conn.query<RowDataPacket[]>(
        `SELECT completed_at
            FROM user_drill_progress
            WHERE user_id = ? AND drill_id = ?
            LIMIT 1
            FOR UPDATE`,
            [myUserId, drillId],
        );

        const alreadyCompleted =
        Array.isArray(prows) && prows.length > 0 && !!(prows[0] as any).completed_at;

        await conn.execute<ResultSetHeader>(
        `
        INSERT INTO user_drill_progress (user_id, drill_id, completed_at, favorite)
        VALUES (?, ?, ?, 0)
        ON DUPLICATE KEY UPDATE
            completed_at = CASE
            WHEN VALUES(completed_at) IS NULL THEN completed_at
            ELSE COALESCE(completed_at, VALUES(completed_at))
            END
        `,
        [myUserId, drillId, completed ? new Date() : null],
        );

        let awarded = 0;
        if (completed && !alreadyCompleted && rewardCoin > 0) {
        await conn.execute<ResultSetHeader>(
            'UPDATE users SET coin = coin + ? WHERE user_id = ?',
            [rewardCoin, myUserId],
        );
        awarded = rewardCoin;
        }

        const [afterRows] = await conn.query<RowDataPacket[]>(
        'SELECT coin FROM users WHERE user_id = ? LIMIT 1',
        [myUserId],
        );
        const coin =
        Array.isArray(afterRows) && afterRows.length > 0
            ? Number((afterRows[0] as any).coin ?? 0)
            : 0;

        await conn.commit();
        res.json({ ok: true, completed: !!completed, awarded, coin });
    } catch (err) {
        try {
        await conn.rollback();
        } catch {}
        console.error('drill progress save error:', err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        conn.release();
    }
});

/* --------------------------------------------
 * お気に入り: POST /api/drill/:id/favorite
 * body: { favorite: boolean }
 * ------------------------------------------ */
router.post('/:id/favorite', requireAuth, async (req: Request, res: Response): Promise<void> => {
    try {
        const drillId = Number(req.params.id);
        if (!Number.isFinite(drillId) || drillId < 1) {
        res.status(400).json({ error: 'BAD_DRILL_ID' });
        return;
        }

        const { uid } = req as AuthedRequest;
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: 'User not found' });
        return;
        }

        // drills 存在確認
        const [drows] = await pool.query<RowDataPacket[]>(
        'SELECT drill_id FROM drills WHERE drill_id = ? LIMIT 1',
        [drillId],
        );
        if (!Array.isArray(drows) || drows.length === 0) {
        res.status(404).json({ error: 'drill not found' });
        return;
        }

        const fav = !!(req as any).body?.favorite ? 1 : 0;

        await pool.execute<ResultSetHeader>(
        `INSERT INTO user_drill_progress (user_id, drill_id, completed_at, favorite)
        VALUES (?, ?, NULL, ?)
        ON DUPLICATE KEY UPDATE favorite = VALUES(favorite)`,
        [myUserId, drillId, fav],
        );

        res.json({ ok: true, favorite: fav });
    } catch (err) {
        console.error('drill favorite error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

export default router;