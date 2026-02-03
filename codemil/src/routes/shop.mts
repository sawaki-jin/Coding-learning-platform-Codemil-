import { Router } from "express";
import type { Request, Response } from "express";
import pool from "../db.mjs";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { requireAuth } from "../middleware/requireAuth.mjs";

const router = Router();

type AuthedRequest = Request & { uid: string };

async function getMyUserId(uid: string): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
        "SELECT user_id FROM users WHERE uid = ? LIMIT 1",
        [uid]
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return Number(rows[0].user_id);
}

type ProductRow = RowDataPacket & {
    product_id: number;
    product_name: string;
    product_type: "icon" | "background" | string;
    coin_require: number;
    image_id: number | null;
    background_id: number | null;
    image_filename: string | null;
    background_filename: string | null;
    owned: 0 | 1;
};

router.get("/", requireAuth, async (req: Request, res: Response): Promise<void> => {
    try {
        const { uid } = req as AuthedRequest;
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: "User not found" });
        return;
        }

        const [urows] = await pool.query<RowDataPacket[]>(
        "SELECT coin FROM users WHERE user_id = ? LIMIT 1",
        [myUserId]
        );
        const coin =
        Array.isArray(urows) && urows.length > 0 ? Number(urows[0].coin ?? 0) : 0;

        const [rows] = await pool.query<ProductRow[]>(
        `
        SELECT
            p.product_id,
            p.product_name,
            p.product_type,
            p.coin_require,
            p.image_id,
            p.background_id,
            i.filename AS image_filename,
            b.filename AS background_filename,
            CASE WHEN uss.product_id IS NULL THEN 0 ELSE 1 END AS owned
        FROM product p
        LEFT JOIN images i
            ON i.image_id = p.image_id
        LEFT JOIN backgrounds b
            ON b.background_id = p.background_id
        LEFT JOIN user_shop_status uss
            ON uss.product_id = p.product_id
        AND uss.user_id = ?
        ORDER BY
            (p.product_type = 'background') DESC,
            p.product_id ASC
        `,
        [myUserId]
        );

        const products = (rows ?? []).map((r) => ({
        productId: Number(r.product_id),
        productName: String(r.product_name),
        productType: String(r.product_type),
        coinRequire: Number(r.coin_require),
        imageId: r.image_id == null ? null : Number(r.image_id),
        backgroundId: r.background_id == null ? null : Number(r.background_id),
        imageFilename: r.image_filename ? String(r.image_filename) : null,
        backgroundFilename: r.background_filename ? String(r.background_filename) : null,
        owned: !!r.owned,
        }));

        res.json({ coin, products });
    } catch (e) {
        console.error("shop get error:", e);
        res.status(500).json({ error: "Database error" });
    }
});

router.post("/purchase", requireAuth, async (req: Request, res: Response): Promise<void> => {
    const conn: PoolConnection = await pool.getConnection();
    try {
        const { uid } = req as AuthedRequest;
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: "User not found" });
        return;
        }

        const productId = Number((req as any).body?.productId);
        if (!Number.isFinite(productId) || productId <= 0) {
        res.status(400).json({ error: "Invalid productId" });
        return;
        }

        await conn.beginTransaction();

        // ユーザーのコインをロック
        const [urows] = await conn.query<RowDataPacket[]>(
        "SELECT coin FROM users WHERE user_id = ? LIMIT 1 FOR UPDATE",
        [myUserId]
        );
        if (!Array.isArray(urows) || urows.length === 0) {
        await conn.rollback();
        res.status(404).json({ error: "User not found" });
        return;
        }
        const myCoin = Number(urows[0].coin ?? 0);

        // 商品情報をロック
        const [prows] = await conn.query<RowDataPacket[]>(
        "SELECT coin_require FROM product WHERE product_id = ? LIMIT 1 FOR UPDATE",
        [productId]
        );
        if (!Array.isArray(prows) || prows.length === 0) {
        await conn.rollback();
        res.status(404).json({ error: "Product not found" });
        return;
        }
        const need = Number(prows[0].coin_require ?? 0);

        // 既に購入済みか
        const [srows] = await conn.query<RowDataPacket[]>(
        "SELECT 1 FROM user_shop_status WHERE user_id = ? AND product_id = ? LIMIT 1 FOR UPDATE",
        [myUserId, productId]
        );
        if (Array.isArray(srows) && srows.length > 0) {
        await conn.rollback();
        res.status(409).json({ error: "Already purchased" });
        return;
        }

        if (myCoin < need) {
        await conn.rollback();
        res.status(400).json({ error: "Not enough coin", coin: myCoin, require: need });
        return;
        }

        // 減算
        await conn.execute<ResultSetHeader>(
        "UPDATE users SET coin = coin - ? WHERE user_id = ?",
        [need, myUserId]
        );

        // 購入記録
        await conn.execute<ResultSetHeader>(
        "INSERT INTO user_shop_status (user_id, product_id, buy_at) VALUES (?, ?, NOW())",
        [myUserId, productId]
        );

        const newCoin = myCoin - need;

        await conn.commit();
        res.json({ ok: true, coin: newCoin, purchased: true, productId });
    } catch (e: any) {
        try {
        await conn.rollback();
        } catch {}
        console.error("shop purchase error:", e);
        res.status(500).json({ error: "Database error" });
    } finally {
        conn.release();
    }
});

router.post("/:drillId/progress", requireAuth, async (req: Request, res: Response): Promise<void> => {
    const conn: PoolConnection = await pool.getConnection();
    try {
        const { uid } = req as AuthedRequest;
        const myUserId = await getMyUserId(uid);
        if (myUserId == null) {
        res.status(404).json({ error: "User not found" });
        return;
        }

        const drillId = Number(req.params.drillId);
        if (!Number.isFinite(drillId) || drillId <= 0) {
        res.status(400).json({ error: "Invalid drillId" });
        return;
        }

        const completed = !!(req as any).body?.completed;
        const score = Number((req as any).body?.score ?? 0);

        const rewardCoin = Math.max(
        0,
        Math.floor(Number((req as any).body?.rewardCoin ?? 0))
        );

        await conn.beginTransaction();

        // 進捗をロックして「初回クリアか？」を確定させる
        const [prows] = await conn.query<RowDataPacket[]>(
        `SELECT completed_at
            FROM user_drill_progress
            WHERE user_id = ? AND drill_id = ?
            LIMIT 1
            FOR UPDATE`,
        [myUserId, drillId]
        );

        const alreadyCompleted =
        Array.isArray(prows) && prows.length > 0 && !!(prows[0] as any).completed_at;

        await conn.execute<ResultSetHeader>(
        `
        INSERT INTO user_drill_progress (user_id, drill_id, score, completed_at, updated_at)
        VALUES (?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
            score = VALUES(score),
            completed_at = CASE
            WHEN completed_at IS NULL AND VALUES(completed_at) IS NOT NULL THEN VALUES(completed_at)
            ELSE completed_at
            END,
            updated_at = NOW()
        `,
        [myUserId, drillId, score, completed ? new Date() : null]
        );

        let awarded = 0;

        // 初回クリア時のみ加算
        if (completed && !alreadyCompleted && rewardCoin > 0) {
        await conn.execute<ResultSetHeader>(
            "UPDATE users SET coin = coin + ? WHERE user_id = ?",
            [rewardCoin, myUserId]
        );
        awarded = rewardCoin;
        }

        const [urows] = await conn.query<RowDataPacket[]>(
        "SELECT coin FROM users WHERE user_id = ? LIMIT 1",
        [myUserId]
        );
        const coin =
        Array.isArray(urows) && urows.length > 0 ? Number(urows[0].coin ?? 0) : 0;

        await conn.commit();
        res.json({ ok: true, drillId, completed, awarded, coin });
    } catch (e) {
        try {
        await conn.rollback();
        } catch {}
        console.error("drill progress error:", e);
        res.status(500).json({ error: "Database error" });
    } finally {
        conn.release();
    }
});

export default router;