import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../db.mjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { requireAuth } from '../middleware/requireAuth.mjs';

const router = Router();

/* --------------------------------------------
 * ユーザID取得
 * ------------------------------------------ */
async function getMyUserId(uid: string): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT user_id FROM users WHERE uid = ? LIMIT 1',
        [uid],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0].user_id as number;
}

/* --------------------------------------------
 * スキーマ確認・更新
 * ------------------------------------------ */
// textbooks テーブルの存在確認・作成
async function ensureTextbooksSchema() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS textbooks (
            textbook_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
}

// 列が存在するか
async function columnExists(table: string, column: string) {
    const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT 1
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND COLUMN_NAME = ?
        LIMIT 1`,
        [table, column],
    );
    return Array.isArray(rows) && rows.length > 0;
}

// テーブルが存在するか
async function tableExists(table: string) {
    const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT 1
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        LIMIT 1`,
        [table],
    );
    return Array.isArray(rows) && rows.length > 0;
}

// 指定した列での複合PRIMARY KEYが存在するか
async function hasCompositePrimaryKey(table: string, cols: string[]) {
    const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT k.COLUMN_NAME
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS t
        JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
            ON t.CONSTRAINT_NAME = k.CONSTRAINT_NAME
            AND t.TABLE_SCHEMA = k.TABLE_SCHEMA
            AND t.TABLE_NAME   = k.TABLE_NAME
        WHERE t.TABLE_SCHEMA = DATABASE()
            AND t.TABLE_NAME = ?
            AND t.CONSTRAINT_TYPE = 'PRIMARY KEY'
        ORDER BY k.ORDINAL_POSITION`,
        [table],
    );
    if (!Array.isArray(rows) || rows.length === 0) return false;
    const actual = rows.map(r => String(r.COLUMN_NAME));
    if (actual.length !== cols.length) return false;
    return cols.every((c, i) => actual[i] === c);
}

async function ensureUserTextbookProgressSchema() {
    // テーブルが無ければ最小で作成
    if (!(await tableExists('user_textbook_progress'))) {
        await pool.query(`
            CREATE TABLE user_textbook_progress (
                user_id      INT NOT NULL,
                textbook_id  INT NOT NULL,
                completed_at DATETIME NULL,
                PRIMARY KEY (user_id, textbook_id),
                CONSTRAINT fk_utp_textbook
                FOREIGN KEY (textbook_id) REFERENCES textbooks(textbook_id)
                ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        return;
    }

    // 列追加
    if (!(await columnExists('user_textbook_progress', 'user_id'))) {
        await pool.query(`ALTER TABLE user_textbook_progress ADD COLUMN user_id INT NOT NULL`);
    }
    if (!(await columnExists('user_textbook_progress', 'textbook_id'))) {
        await pool.query(`ALTER TABLE user_textbook_progress ADD COLUMN textbook_id INT NOT NULL`);
    }
    if (!(await columnExists('user_textbook_progress', 'completed_at'))) {
        await pool.query(`ALTER TABLE user_textbook_progress ADD COLUMN completed_at DATETIME NULL`);
    }

    // 外部キー（textbook_id -> textbooks.textbook_id）
    const [fkRows] = await pool.query<RowDataPacket[]>(
        `SELECT CONSTRAINT_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'user_textbook_progress'
            AND COLUMN_NAME = 'textbook_id'
            AND REFERENCED_TABLE_NAME = 'textbooks'
            AND REFERENCED_COLUMN_NAME = 'textbook_id'
        LIMIT 1`
    );
    if (!Array.isArray(fkRows) || fkRows.length === 0) {
        try { await pool.query(`ALTER TABLE user_textbook_progress DROP FOREIGN KEY fk_utp_textbook`); } catch {}
        await pool.query(`
            ALTER TABLE user_textbook_progress
            ADD CONSTRAINT fk_utp_textbook
            FOREIGN KEY (textbook_id) REFERENCES textbooks(textbook_id)
            ON DELETE CASCADE
        `);
    }

    // 複合PK (user_id, textbook_id)
    const needPK = !(await hasCompositePrimaryKey('user_textbook_progress', ['user_id', 'textbook_id']));
    if (needPK) {
        try { await pool.query(`ALTER TABLE user_textbook_progress DROP PRIMARY KEY`); } catch {}
        await pool.query(`ALTER TABLE user_textbook_progress ADD PRIMARY KEY (user_id, textbook_id)`);
    }
}

// まとめてスキーマ確認
async function ensureSchemas() {
    await ensureTextbooksSchema();
    await ensureUserTextbookProgressSchema();
}

/* --------------------------------------------
 * URLパラメータから教科書IDを取得
 * 0-based -> 1-based に変換
 * ------------------------------------------ */
function getTidFromParam(req: Request): number | null {
    const raw = Number(req.params.id);
    if (!Number.isFinite(raw) || raw < 0) return null;
    return raw + 1;
}

/* ============================================
 * GET /api/textbooks/progress/me
 * 自分の学習済み textbook_id 一覧(0-basedで返す)
 * ========================================== */
router.get('/progress/me', requireAuth, async (req: Request, res: Response) => {
    try {
        await ensureSchemas();

        const { uid } = req as Request & { uid: string };
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT textbook_id
            FROM user_textbook_progress
            WHERE user_id = ?`,
            [myUserId],
        );

        // DB(1-based) -> フロント(0-based)に変換して返す
        const completedIds = (rows ?? [])
            .map(r => Number(r.textbook_id))
            .filter(n => Number.isFinite(n) && n >= 1)
            .map(n => n - 1);

        res.json({ completedIds });
    } catch (err) {
        console.error('textbook progress/me error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ============================================
 * GET /api/textbooks/:id/progress
 * 進捗取得（単一）
 * ========================================== */
router.get('/:id/progress', requireAuth, async (req: Request, res: Response) => {
    try {
        await ensureSchemas();

        const tid = getTidFromParam(req);
        if (tid == null) {
            res.status(400).json({ error: 'BAD_TEXTBOOK_ID', note: 'URL id must be >= 0 (0-based)' });
            return;
        }
        const { uid } = req as Request & { uid: string };

        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // 教科書存在確認
        const [tex] = await pool.query<RowDataPacket[]>(
            'SELECT textbook_id FROM textbooks WHERE textbook_id = ? LIMIT 1',
            [tid],
        );
        if (!Array.isArray(tex) || tex.length === 0) {
            res.status(404).json({ error: 'Textbook not found' });
            return;
        }

        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT completed_at
            FROM user_textbook_progress
            WHERE user_id = ? AND textbook_id = ?
            LIMIT 1`,
            [myUserId, tid],
        );

        if (!Array.isArray(rows) || rows.length === 0) {
            res.json({ exists: false, completed: false, completed_at: null });
            return;
        }

        const completed_at = rows[0].completed_at ?? null;
        res.json({
            exists: true,
            completed: completed_at != null,
            completed_at,
        });
    } catch (err) {
        console.error('textbook progress get error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

/* ============================================
 * POST /api/textbooks/:id/progress
 * 進捗を完了にする（completed_atに現在時刻を入れる）
 * ========================================== */
router.post('/:id/progress', requireAuth, async (req: Request, res: Response) => {
    try {
        await ensureSchemas();

        const tid = getTidFromParam(req);
        if (tid == null) {
            res.status(400).json({ error: 'BAD_TEXTBOOK_ID', note: 'URL id must be >= 0 (0-based)' });
            return;
        }
        const { uid } = req as Request & { uid: string };

        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // 教科書存在確認（無ければ自動追加）
        const [tex] = await pool.query<RowDataPacket[]>(
            'SELECT textbook_id FROM textbooks WHERE textbook_id = ? LIMIT 1',
            [tid],
        );
        if (!Array.isArray(tex) || tex.length === 0) {
            await pool.execute<ResultSetHeader>(
                `INSERT INTO textbooks (textbook_id, title)
                VALUES (?, ?)
                ON DUPLICATE KEY UPDATE title = VALUES(title)`,
                [tid, `Textbook ${tid}`],
            );
        }

        // 進捗を完了（存在しなければ作成、あれば更新）
        await pool.execute<ResultSetHeader>(
            `INSERT INTO user_textbook_progress (user_id, textbook_id, completed_at)
            VALUES (?, ?, UTC_TIMESTAMP())
            ON DUPLICATE KEY UPDATE completed_at = VALUES(completed_at)`,
            [myUserId, tid],
        );

        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT completed_at
            FROM user_textbook_progress
            WHERE user_id = ? AND textbook_id = ?
            LIMIT 1`,
            [myUserId, tid],
        );

        res.json({
            ok: true,
            completed: true,
            completed_at: rows?.[0]?.completed_at ?? null,
        });
    } catch (err) {
        console.error('textbook progress save error:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

export default router;