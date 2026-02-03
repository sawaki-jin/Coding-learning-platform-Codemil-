import { Router } from 'express';
import type { Request, Response } from 'express';
import type { ResultSetHeader,RowDataPacket } from 'mysql2';
import pool from '../db.mjs';
import admin from '../firebaseAdmin.mts';

const router = Router();

  // 全ユーザー取得
  router.get('/', async (req, res) => {
      try {
          const [rows] = await pool.query('SELECT * FROM users');
          res.json(rows);
      } catch (error) {
          console.error('Database error:', error);
          res.status(500).json({ error: 'Database error' });
      }
  });

  // ユーザー登録
  router.post('/', async (req: Request, res: Response): Promise<void> => {
    try {
      console.log("ユーザー追加リクエスト受信:", req.body); // ログを追加

      const { password, name, authority, rank } = req.body;
      if (!password || !name || !authority) {
        console.error("リクエストデータが不足しています:", req.body);
        res.status(400).json({ error: 'Password, name, and authority are required' });
        return;
      }

      const created_day = new Date();

      const [result] = await pool.execute<ResultSetHeader>(
        'INSERT INTO users (password, name, created_day, authority, user_rank) VALUES (?, ?, ?, ?, ?)',
        [password, name, created_day, authority, rank || null]
      );

      console.log("ユーザー追加成功:", result);
      res.json({ id: result.insertId, name, authority, rank });
    } catch (error) {
      console.error('Database error:', error);
      res.status(500).json({ error: 'Database error' });
    }
  });

  // Google連携状態チェック
  router.get('/google-linked', async (req: Request, res: Response): Promise<void> => {
    const { uid } = req.query;

    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            'SELECT * FROM users WHERE uid = ?',
            [uid]
        );

        if (rows.length === 0) {
            res.json({ linked: false });
            return;
        }

        const isLinked = rows[0].google_linked === 1;
        res.json({ linked: isLinked });
    } catch (err) {
        console.error('リンク状態チェックエラー:', err);
        res.status(500).json({ error: 'サーバー内部エラー' });
    }
  });

  // ユーザー名の存在チェック
  router.get('/exists', async (req: Request, res: Response) => {
    const { username } = req.query;
    if (typeof username !== 'string') {
      res.status(400).json({ exists: false });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT 1 FROM users WHERE username = ? LIMIT 1',
      [username]
    );
    res.json({ exists: rows.length > 0 });
  });

  // ユーザー削除
  router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const userId = Number(req.params.id);
  if (!Number.isFinite(userId)) {
    res.status(400).json({ error: 'invalid user_id' });
    return;
  }

  const conn = await pool.getConnection();
  try {
    // uid 取得
    const [rows] = await conn.query<RowDataPacket[]>(
      'SELECT uid FROM users WHERE user_id = ? LIMIT 1',
      [userId]
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const uid = rows[0].uid as string | null;

    await conn.beginTransaction();

    // 1) Firebase から削除（uidがある場合のみ）
    if (uid) {
      try {
        await admin.auth().deleteUser(uid);
      } catch (e) {
        console.warn('Firebase deleteUser warning:', e);
      }
    }

    // 2) DBから削除（関連テーブルはON DELETE CASCADE推奨）
    await conn.execute('DELETE FROM users WHERE user_id = ?', [userId]);

    await conn.commit();
    res.json({ ok: true, deleted_user_id: userId });
  } catch (e) {
    try { await (conn as any).rollback?.(); } catch {}
    console.error('user delete error:', e);
    res.status(500).json({ error: 'Database error' });
  } finally {
    conn.release();
  }
});

export default router;