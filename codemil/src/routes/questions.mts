import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../db.mjs';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import type { Pool, PoolConnection } from 'mysql2/promise';
import { requireAuth } from '../middleware/requireAuth.mjs';

const router = Router();

async function getMyUserId(uid: string): Promise<number | null> {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT user_id FROM users WHERE uid = ? LIMIT 1', [uid]);
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows[0].user_id as number;
}

async function getActiveLimitedByQuestionId(
  questionId: number,
  conn?: Pool | PoolConnection,
): Promise<{ limited_question_id: number } | null> {
  const db = (conn ?? pool) as Pool | PoolConnection;

  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT limited_question_id
      FROM limited_question
      WHERE question_id = ?
        AND (event_start_at IS NULL OR event_start_at <= UTC_TIMESTAMP())
        AND (event_end_at   IS NULL OR event_end_at   >= UTC_TIMESTAMP())
      ORDER BY event_start_at DESC, limited_question_id DESC
      LIMIT 1`,
    [questionId],
  );
  if (Array.isArray(rows) && rows.length > 0) return { limited_question_id: Number(rows[0].limited_question_id) };

  const [fallback] = await db.query<RowDataPacket[]>(
    `SELECT limited_question_id
      FROM limited_question
      WHERE question_id = ?
      ORDER BY (event_start_at IS NULL), event_start_at DESC, limited_question_id DESC
      LIMIT 1`,
    [questionId],
  );
  if (Array.isArray(fallback) && fallback.length > 0) return { limited_question_id: Number(fallback[0].limited_question_id) };
  return null;
}

/* =========================
 * 所有者チェック(編集ガード)
 * ========================= */
router.get('/:id/owner-check', requireAuth, async (req: Request, res: Response) => {
  try {
    const qid = Number(req.params.id);
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT creator_id FROM question WHERE question_id = ? LIMIT 1',
      [qid],
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    const isOwner = Number(rows[0].creator_id) === Number(myUserId);

    const auth = await getMyAuthority(uid);
    const isAdmin = auth === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'Not owner/admin of the question' });
      return;
    }

    res.json({ ok: true, owner: isOwner, admin: isAdmin });
  } catch (e) {
    console.error('owner-check error:', e);
    res.status(500).json({ error: 'Database error' });
  }
});

router.get('/mine', requireAuth, async (req: Request, res: Response) => {
  try {
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT q.question_id, q.title, q.category, q.difficulty, q.creator_id, u.name AS creatorName
        FROM question q
        LEFT JOIN users u ON u.user_id = q.creator_id
        WHERE q.creator_id = ?
        ORDER BY q.question_id DESC`,
      [myUserId],
    );
    res.json(rows);
  } catch (err) {
    console.error('mine error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT q.*, u.name AS creatorName
        FROM question q
        LEFT JOIN users u ON u.user_id = q.creator_id
        ORDER BY q.question_id`,
    );
    res.json({ rows });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

router.get('/by-my-teacher', requireAuth, async (req: Request, res: Response) => {
  try {
    const { uid } = req as Request & { uid: string };
    const [urows] = await pool.query<RowDataPacket[]>(
      'SELECT user_id, teacher_id FROM users WHERE uid = ? LIMIT 1',
      [uid]
    );
    if (!Array.isArray(urows) || urows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const myTeacherId = urows[0].teacher_id as number | null;
    if (myTeacherId == null) {
      res.json([]);
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT question_id, title, category, difficulty
          FROM question
          WHERE teacher_id = ?
          ORDER BY question_id DESC`,
      [myTeacherId]
    );
    res.json(rows);
  } catch (e) {
    console.error('by-my-teacher error:', e);
    res.status(500).json({ error: 'Database error' });
  }
});

// 満点獲得問題数: GET /api/questions/perfectCount/me
// 注意: 動的 /:id ルートよりも前に定義する必要がある
router.get('/perfectCount/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    // teacher_id が登録されていない (NULL または 0) 問題のみを対象に満点数を集計
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS perfectCount
         FROM user_question_progress uqp
         INNER JOIN question q ON q.question_id = uqp.question_id
        WHERE uqp.user_id = ?
          AND uqp.score = 100
          AND q.teacher_id IS NULL`,
      [myUserId],
    );
    const perfectCount = Array.isArray(rows) && rows.length > 0 ? Number(rows[0].perfectCount) : 0;
    res.json({ perfectCount });
  } catch (e) {
    console.error('perfectCount error:', e);
    res.status(500).json({ error: 'Database error' });
  }
});

/**
 * 単一取得 GET /api/questions/:id
 * 期間限定の開催期間も返す。
 * さらに「期間前なら本文等をマスク」して漏洩防止。
 */
router.get('/:id', async (req, res) => {
  try {
    const questionId = Number(req.params.id);
    if (!Number.isFinite(questionId)) {
      res.status(400).json({ error: 'invalid question id' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
          q.question_id,
          q.title,
          q.question,
          q.category,
          q.difficulty,
          q.constraints,
          q.input_format,
          q.input_desc,
          q.output_format,
          q.output_desc,
          q.hint,
          q.sample_input1, q.sample_input2, q.sample_input3,
          q.sample_answer1, q.sample_answer2, q.sample_answer3,
          q.correct_input1,  q.correct_input2,  q.correct_input3,  q.correct_input4,  q.correct_input5,
          q.correct_answer1, q.correct_answer2, q.correct_answer3, q.correct_answer4, q.correct_answer5,
          q.creator_id,
          q.teacher_id,
          u.name AS creatorName,
          q.limited_question,
          q.public_flag
        FROM question q
        LEFT JOIN users u ON u.user_id = q.creator_id
        WHERE q.question_id = ?`,
      [questionId],
    );

    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    // 期間情報を取得（開催中があれば優先、なければ最新）
    let limited_event_start_at: string | null = null;
    let limited_event_end_at: string | null = null;
    let limited_question_id: number | null = null;

    const active = await getActiveLimitedByQuestionId(questionId);
    if (active) {
      const [arows] = await pool.query<RowDataPacket[]>(
        `SELECT limited_question_id, event_start_at, event_end_at
          FROM limited_question
          WHERE limited_question_id = ?
          LIMIT 1`,
        [active.limited_question_id],
      );
      if (Array.isArray(arows) && arows.length > 0) {
        limited_question_id = Number(arows[0].limited_question_id);
        limited_event_start_at = (arows[0] as any).event_start_at ?? null;
        limited_event_end_at = (arows[0] as any).event_end_at ?? null;
      }
    }

    const now = new Date();
    const start = limited_event_start_at ? new Date(String(limited_event_start_at).replace(' ', 'T')) : null;
    const end = limited_event_end_at ? new Date(String(limited_event_end_at).replace(' ', 'T')) : null;

    const isLimited = !!rows[0].limited_question;
    const isBefore = isLimited && !!start && now.getTime() <= start.getTime();
    // 「期間中」は startより後 かつ endより前（両端を含まない）
    // 「期間後」は end 以上

    // 期間前は本文等をサーバ側でマスク
    let payload: any = {
      ...rows[0],
      limited_question_id,
      limited_event_start_at,
      limited_event_end_at,
      locked_before_event: isBefore ? 1 : 0,
    };

    if (isBefore) {
      payload.question = null;
      payload.constraints = null;
      payload.input_format = null;
      payload.input_desc = null;
      payload.output_format = null;
      payload.output_desc = null;
      payload.hint = null;

      payload.sample_input1 = null;
      payload.sample_input2 = null;
      payload.sample_input3 = null;
      payload.sample_answer1 = null;
      payload.sample_answer2 = null;
      payload.sample_answer3 = null;

      payload.correct_input1 = null;
      payload.correct_input2 = null;
      payload.correct_input3 = null;
      payload.correct_input4 = null;
      payload.correct_input5 = null;
      payload.correct_answer1 = null;
      payload.correct_answer2 = null;
      payload.correct_answer3 = null;
      payload.correct_answer4 = null;
      payload.correct_answer5 = null;

      payload.public_flag = 0;
    }

    res.json(payload);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

router.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // 自分の teacher_id を取得
    const [trows] = await pool.query<RowDataPacket[]>(
      'SELECT teacher_id FROM teacher WHERE user_id = ? LIMIT 1',
      [myUserId],
    );
    const myTeacherId: number | null = (Array.isArray(trows) && trows.length > 0)
      ? Number(trows[0].teacher_id)
      : null;

    if (myTeacherId != null) {
      await pool.execute<ResultSetHeader>(
        `UPDATE users
            SET teacher_id = ?
          WHERE user_id = ?
            AND (teacher_id IS NULL OR teacher_id <> ?)`,
        [myTeacherId, myUserId, myTeacherId],
      );
    }

    const {
      title, question,
      category = 'その他',
      difficulty = 'ふつう',
      constraints = null,
      input_format = null,
      input_desc = null,
      output_format = null,
      output_desc = null,
      hint = null,
      sample_input1 = null,
      sample_input2 = null,
      sample_input3 = null,
      sample_answer1 = null,
      sample_answer2 = null,
      sample_answer3 = null,
      correct_input1 = null,
      correct_input2 = null,
      correct_input3 = null,
      correct_input4 = null,
      correct_input5 = null,
      correct_answer1,
      correct_answer2 = null,
      correct_answer3 = null,
      correct_answer4 = null,
      correct_answer5 = null,
      public_flag = 0,
    } = req.body ?? {};

    const requiredMissing = !title?.trim() || !question?.trim() || !correct_answer1?.trim();
    if (requiredMissing) {
      res.status(400).json({ error: 'Required: title, question, correct_answer1' });
      return;
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO question (
          title, creator_id, category, difficulty, teacher_id,
          question, constraints, input_format, input_desc, output_format, output_desc, hint,
          sample_input1, sample_input2, sample_input3,
          sample_answer1, sample_answer2, sample_answer3,
          correct_input1, correct_input2, correct_input3, correct_input4, correct_input5,
          correct_answer1, correct_answer2, correct_answer3, correct_answer4, correct_answer5,
          public_flag
        ) VALUES (?,?,?,?,?,
                  ?,?,?,?,?,?,?,
                  ?,?,?, ?,?,?,
                  ?,?,?,?,?,
                  ?,?,?,?,?,
                  ?)`,
      [
        title, myUserId, category, difficulty, myTeacherId,
        question, constraints, input_format, input_desc, output_format, output_desc, hint,
        sample_input1, sample_input2, sample_input3,
        sample_answer1, sample_answer2, sample_answer3,
        correct_input1, correct_input2, correct_input3, correct_input4, correct_input5,
        correct_answer1, correct_answer2, correct_answer3, correct_answer4, correct_answer5,
        public_flag ? 1 : 0,
      ],
    );

    const insertedId = (result as ResultSetHeader).insertId;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT q.*, u.name AS creatorName
          FROM question q
          LEFT JOIN users u ON u.user_id = q.creator_id
        WHERE q.question_id = ?`,
      [insertedId],
    );

    res.status(201).json(rows[0] ?? { id: insertedId });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Database error' });
  }
});


router.patch('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const qid = Number(req.params.id);
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [qrows] = await pool.query<RowDataPacket[]>(
      'SELECT creator_id FROM question WHERE question_id = ?',
      [qid]
    );
    if (!Array.isArray(qrows) || qrows.length === 0) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    const isOwner = Number(qrows[0].creator_id) === Number(myUserId);

    const auth = await getMyAuthority(uid);
    const isAdmin = auth === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'Not owner/admin of the question' });
      return;
    }

    const allowed: string[] = [
      'title','category','difficulty','question','constraints',
      'input_format','input_desc','output_format','output_desc','hint',
      'sample_input1','sample_input2','sample_input3',
      'sample_answer1','sample_answer2','sample_answer3',
      'correct_input1','correct_input2','correct_input3','correct_input4','correct_input5',
      'correct_answer1','correct_answer2','correct_answer3','correct_answer4','correct_answer5',
      'limited_question','public_flag',
    ];

    const body = { ...(req.body ?? {}) };
    if (Object.prototype.hasOwnProperty.call(body, 'public_flag')) {
      const v = body.public_flag;
      const yes = (v === 1 || v === '1' || v === true || v === 'true');
      body.public_flag = yes ? 1 : 0;
    }

    const entries = Object.entries(req.body).filter(([k]) => allowed.includes(k));
    if (entries.length === 0) {
      res.status(400).json({ error: 'No editable fields' });
      return;
    }

    const setClause = entries.map(([k]) => `${k} = ?`).join(', ');
    const values = entries.map(([, v]) => v);

    await pool.execute<ResultSetHeader>(
      `UPDATE question SET ${setClause} WHERE question_id = ?`,
      [...values, qid]
    );
    res.sendStatus(204);
  } catch (err) {
    console.error('update error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

router.post('/:id/progress', requireAuth, async (req: Request, res: Response) => {
  try {
    const qid = Number(req.params.id);
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const reqScoreRaw = (req.body?.score ?? '').toString().trim();
    const newScore = Number(reqScoreRaw);
    if (!Number.isFinite(newScore) || newScore < 0 || newScore > 100) {
      res.status(400).json({ error: 'Invalid score' });
      return;
    }

    const [qrows] = await pool.query<RowDataPacket[]>(
      'SELECT limited_question FROM question WHERE question_id = ? LIMIT 1',
      [qid],
    );
    if (!Array.isArray(qrows) || qrows.length === 0) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }
    const isLimited = !!qrows[0].limited_question;

    const [prows] = await pool.query<RowDataPacket[]>(
      `SELECT score, limited_question_score
        FROM user_question_progress
        WHERE user_id = ? AND question_id = ?
        LIMIT 1`,
      [myUserId, qid],
    );

    if (!Array.isArray(prows) || prows.length === 0) {
      const limitedFirst = isLimited ? newScore : null;
      await pool.execute(
        `INSERT INTO user_question_progress
          (user_id, question_id, score, limited_question_score, completed_at, favorite)
        VALUES (?, ?, ?, ?, NOW(), 0)`,
        [myUserId, qid, newScore, limitedFirst],
      );
      res.status(201).json({ inserted: true, updated: false });
      return;
    }

    const oldScore = Number(prows[0].score);
    if (newScore > oldScore) {
      await pool.execute(
        `UPDATE user_question_progress
            SET score = ?, completed_at = NOW()
          WHERE user_id = ? AND question_id = ?`,
        [newScore, myUserId, qid],
      );
      res.json({ inserted: false, updated: true, oldScore, newScore });
      return;
    }

    res.json({ inserted: false, updated: false, oldScore, newScore });
  } catch (err) {
    console.error('progress save error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});


/* 管理者用問題削除*/
async function getMyAuthority(uid: string): Promise<string | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT authority FROM users WHERE uid = ? LIMIT 1',
    [uid]
  );
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return String(rows[0].authority);
}
router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const qid = Number(req.params.id);
    if (!Number.isFinite(qid)) {
      res.status(400).json({ error: 'invalid question id' });
      return;
    }

    const { uid } = req as Request & { uid: string };
    const auth = await getMyAuthority(uid);
    if (auth !== 'admin') {
      res.status(403).json({ error: 'forbidden' });
      return;
    }

    const [exist] = await pool.query<RowDataPacket[]>(
      'SELECT question_id FROM question WHERE question_id = ? LIMIT 1',
      [qid]
    );
    if (!Array.isArray(exist) || exist.length === 0) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    await pool.execute<ResultSetHeader>('DELETE FROM question WHERE question_id = ?', [qid]);
    res.json({ ok: true, deleted_question_id: qid });
  } catch (e) {
    console.error('question delete error:', e);
    res.status(500).json({ error: 'Database error' });
  }
});

router.post('/:id/favorite', requireAuth, async (req: Request, res: Response) => {
  const conn = await pool.getConnection();
  try {
    const qid = Number(req.params.id);
    if (!Number.isFinite(qid)) {
      res.status(400).json({ error: 'invalid question id' });
      return;
    }

    const nextFav: 0 | 1 = !!req.body?.favorite ? 1 : 0;

    const { uid } = req as Request & { uid: string };
    const [urows] = await conn.query<RowDataPacket[]>('SELECT user_id FROM users WHERE uid = ? LIMIT 1', [uid]);
    if (!Array.isArray(urows) || urows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const myUserId = Number(urows[0].user_id);

    await conn.beginTransaction();

    // 対象問題の存在＆カウント行をロック
    const [qrows] = await conn.query<RowDataPacket[]>(
      'SELECT favorite_count FROM question WHERE question_id = ? LIMIT 1 FOR UPDATE',
      [qid]
    );
    if (!Array.isArray(qrows) || qrows.length === 0) {
      await conn.rollback();
      res.status(404).json({ error: 'Question not found' });
      return;
    }
    const currentCount = Number(qrows[0].favorite_count ?? 0);

    // 現在のユーザーのお気に入り状態をロックして取得
    const [prows] = await conn.query<RowDataPacket[]>(
      `SELECT favorite
          FROM user_question_progress
        WHERE user_id = ? AND question_id = ?
        LIMIT 1
        FOR UPDATE`,
      [myUserId, qid]
    );

    const prevFav: 0 | 1 = (Array.isArray(prows) && prows.length > 0 && prows[0].favorite ? 1 : 0);
    const delta = nextFav - prevFav;

    // 進捗テーブルを更新（なければ挿入）
    await conn.execute(
      `INSERT INTO user_question_progress
          (user_id, question_id, score, limited_question_score, completed_at, favorite)
        VALUES (?, ?, 0, NULL, NULL, ?)
        ON DUPLICATE KEY UPDATE favorite = VALUES(favorite)`,
      [myUserId, qid, nextFav]
    );

    // お気に入り数を更新
    let newCount = currentCount;
    if (delta !== 0) {
      await conn.execute(
        `UPDATE question
            SET favorite_count = GREATEST(favorite_count + ?, 0)
          WHERE question_id = ?`,
        [delta, qid]
      );
      const [nrows] = await conn.query<RowDataPacket[]>(
        'SELECT favorite_count FROM question WHERE question_id = ? LIMIT 1',
        [qid]
      );
      newCount = Number(nrows?.[0]?.favorite_count ?? currentCount + delta);
    }

    await conn.commit();
    res.json({ ok: true, favorite: nextFav, delta, favorite_count: newCount });
  } catch (err) {
    try { await (conn as any).rollback?.(); } catch {}
    console.error('favorite error:', err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    conn.release();
  }
});

router.post('/:id/limited/start', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const qid = Number(req.params.id);
    if (!Number.isFinite(qid)) {
      res.status(400).json({ error: 'invalid question id' });
      return;
    }

    const { uid } = req as Request & { uid: string };
    const [urows] = await pool.query<RowDataPacket[]>('SELECT user_id FROM users WHERE uid = ? LIMIT 1', [uid]);
    if (!Array.isArray(urows) || urows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const myUserId = Number(urows[0].user_id);

    const [lqRows] = await pool.query<RowDataPacket[]>(
      `SELECT lq.limited_question_id
        FROM limited_question lq
        WHERE lq.question_id = ?
        ORDER BY lq.limited_question_id DESC
        LIMIT 1`,
      [qid],
    );
    if (!Array.isArray(lqRows) || lqRows.length === 0) {
      res.status(400).json({ error: 'No limited entry for this question' });
      return;
    }
    const limitedQuestionId = Number(lqRows[0].limited_question_id);

    await pool.execute(
      `INSERT INTO user_limited_question_progress
        (user_id, limited_question_id, start_time, completed_time, score)
      VALUES (?, ?, NOW(), NULL, NULL)
      ON DUPLICATE KEY UPDATE start_time = IFNULL(start_time, VALUES(start_time))`,
      [myUserId, limitedQuestionId],
    );

    res.json({ ok: true, limited_question_id: limitedQuestionId });
  } catch (e) {
    console.error('limited start error:', e);
    res.status(500).json({ error: 'Database error' });
  }
});

router.post('/:id/limited/finish', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const conn = await pool.getConnection();
  try {
    const qid = Number(req.params.id);
    if (!Number.isFinite(qid)) {
      res.status(400).json({ error: 'invalid question id' });
      return;
    }

    const reqScoreRaw = (req.body?.score ?? '').toString().trim();
    const finalScore = Number(reqScoreRaw);
    if (!Number.isFinite(finalScore) || finalScore < 0 || finalScore > 100) {
      res.status(400).json({ error: 'Invalid score' });
      return;
    }

    const { uid } = req as Request & { uid: string };
    const [urows] = await conn.query<RowDataPacket[]>('SELECT user_id FROM users WHERE uid = ? LIMIT 1', [uid]);
    if (!Array.isArray(urows) || urows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const myUserId = Number(urows[0].user_id);

    await conn.beginTransaction();

    const [lqRows] = await conn.query<RowDataPacket[]>(
      `SELECT lq.limited_question_id
        FROM limited_question lq
        WHERE lq.question_id = ?
        ORDER BY lq.limited_question_id DESC
        LIMIT 1`,
      [qid],
    );
    if (!Array.isArray(lqRows) || lqRows.length === 0) {
      await conn.rollback();
      res.status(400).json({ error: 'No limited entry for this question' });
      return;
    }
    const limitedQuestionId = Number(lqRows[0].limited_question_id);

    const [upd] = await conn.execute<ResultSetHeader>(
      `UPDATE user_limited_question_progress
          SET completed_time = IFNULL(completed_time, NOW()),
              score          = IFNULL(score, ?)
        WHERE user_id = ?
          AND limited_question_id = ?
          AND (completed_time IS NULL)`,
      [finalScore, myUserId, limitedQuestionId],
    );
    const firstFinish = (upd as ResultSetHeader).affectedRows > 0;

    let deltaSec = 0;
    if (firstFinish) {
      const [durRows] = await conn.query<RowDataPacket[]>(
        `SELECT TIMESTAMPDIFF(SECOND, start_time, completed_time) AS sec
          FROM user_limited_question_progress
          WHERE user_id = ? AND limited_question_id = ?`,
        [myUserId, limitedQuestionId],
      );
      deltaSec = Number(durRows?.[0]?.sec ?? 0);

      await conn.execute(
        `INSERT INTO ranking (user_id, total_score, total_time)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
          total_score = total_score + VALUES(total_score),
          total_time  = total_time  + VALUES(total_time)`,
        [myUserId, finalScore, deltaSec],
      );
    }

    await conn.commit();
    res.json({ ok: true, firstFinish, added_score: firstFinish ? finalScore : 0, added_time: firstFinish ? deltaSec : 0 });
  } catch (e) {
    try { await (conn as any).rollback?.(); } catch {}
    console.error('limited finish error:', e);
    res.status(500).json({ error: 'Database error' });
  } finally {
    conn.release();
  }
});

router.get('/:id/progress', requireAuth, async (req, res) => {
  try {
    const qid = Number(req.params.id);
    const { uid } = req as Request & { uid: string };
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT score, limited_question_score, completed_at, favorite
        FROM user_question_progress
        WHERE user_id = ? AND question_id = ?
        LIMIT 1`,
      [myUserId, qid],
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      res.json({ exists: false, score: null, limited_question_score: null, completed_at: null, favorite: 0 });
      return;
    }
    const r = rows[0];
    res.json({
      exists: true,
      score: r.score ?? null,
      limited_question_score: r.limited_question_score ?? null,
      completed_at: r.completed_at ?? null,
      favorite: r.favorite ? 1 : 0,
    });
  } catch (err) {
    console.error('progress get error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;