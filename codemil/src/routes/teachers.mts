import { Router, type Response, type Request } from 'express';
import pool from '../db.mjs';
import { z } from 'zod';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';
import { requireAuth } from '../middleware/requireAuth.mjs';
import admin from '../firebaseAdmin.mts'; // ★ Firebase Admin を使用

const router = Router();

/* ─────────────────────────────────────────────
    共通ヘルパ
───────────────────────────────────────────── */
async function getMyUserId(uid: string): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT user_id FROM users WHERE uid = ? LIMIT 1',
        [uid],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return Number(rows[0].user_id);
}

async function getMyTeacherId(uid: string): Promise<number | null> {
    const myUserId = await getMyUserId(uid);
    if (myUserId == null) return null;
    const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT teacher_id FROM teacher WHERE user_id = ? LIMIT 1',
        [myUserId],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return Number(rows[0].teacher_id);
}

/* ─────────────────────────────────────────────
    ルーティング（教員自身の作成/更新）
───────────────────────────────────────────── */
const createTeacherSchema = z.object({
    org_name: z.string().max(255),
});

interface AuthRequest extends Request {
    uid?: string;
}
interface UserRow extends RowDataPacket {
    user_id: number;
}
interface TeacherRow extends RowDataPacket {
    teacher_id: number;
}

router.post('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
    const parsed = createTeacherSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid payload', issues: parsed.error.issues });
        return;
    }
    const uid = req.uid;
    if (!uid) {
        res.status(401).json({ error: 'Unauthenticated' });
        return;
    }

    // uid -> user_id
    const [urows] = await pool.execute<UserRow[]>(
        'SELECT user_id FROM users WHERE uid = ?',
        [uid],
    );
    if (urows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
    }
    const { user_id } = urows[0];

    const { org_name } = parsed.data;

    // 既存チェック
    const [trows] = await pool.execute<TeacherRow[]>(
        'SELECT teacher_id FROM teacher WHERE user_id = ?',
        [user_id],
    );

    if (trows.length === 0) {
        const [ins] = await pool.execute<ResultSetHeader>(
        `INSERT INTO teacher (user_id, org_name, created_at)
        VALUES (?, ?, NOW())`,
        [user_id, org_name],
        );
        res.status(201).json({ teacher_id: (ins as ResultSetHeader).insertId, created: true });
        return;
    } else {
        const teacher_id = trows[0].teacher_id;
        await pool.execute<ResultSetHeader>(
        `UPDATE teacher SET org_name = ? WHERE teacher_id = ?`,
        [org_name, teacher_id],
        );
        res.status(200).json({ teacher_id, created: false });
        return;
    }
});

/* ─────────────────────────────────────────────
    認証必須ルート
───────────────────────────────────────────── */
router.get('/me', requireAuth, async (req, res) => {
    try {
        const uid = (req as any).uid as string;
        const myUserId = await getMyUserId(uid);
        const myTeacherId = await getMyTeacherId(uid);
        if (myUserId == null || myTeacherId == null) {
        res.status(404).json({ error: 'Teacher not found' });
        return;
        }
        res.json({ user_id: myUserId, teacher_id: myTeacherId });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

/* ─────────────────────────────────────────────
    生徒関連ルート（一覧）
───────────────────────────────────────────── */
router.get('/students', requireAuth, async (req, res) => {
    try {
        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) {
        res.status(403).json({ error: 'Not a teacher' });
        return;
        }
        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT u.user_id, u.name, u.username, u.phone, u.birthdate, u.created_day
            FROM users u
            WHERE u.authority = 'student'
            AND u.teacher_id = ?
            ORDER BY u.created_day DESC, u.user_id DESC`,
        [myTeacherId],
        );
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

/* ─────────────────────────────────────────────
    個別生徒関連ルート（取得/更新）
───────────────────────────────────────────── */
router.get('/students/:user_id', requireAuth, async (req, res) => {
    try {
        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const userId = Number(req.params.user_id);
        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT user_id, name, username, phone, birthdate
            FROM users
            WHERE user_id = ?
            AND authority='student'
            AND teacher_id = ?
            LIMIT 1`,
        [userId, myTeacherId],
        );
        if (!rows.length) return void res.status(404).json({ error: 'Student not found' });
        res.json(rows[0]);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

const patchStudentSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
router.patch('/students/:user_id', requireAuth, async (req, res) => {
    try {
        const parsed = patchStudentSchema.safeParse(req.body);
        if (!parsed.success) return void res.status(400).json({ error: 'Invalid payload', issues: parsed.error.issues });

        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const userId = Number(req.params.user_id);
        const [chk] = await pool.query<RowDataPacket[]>(
        `SELECT user_id FROM users WHERE user_id=? AND authority='student' AND teacher_id=? LIMIT 1`,
        [userId, myTeacherId],
        );
        if (!chk.length) return void res.status(404).json({ error: 'Student not found' });

        const sets: string[] = [];
        const vals: any[] = [];
        if (parsed.data.name !== undefined)      { sets.push('name = ?');      vals.push(parsed.data.name); }
        if (parsed.data.birthdate !== undefined) { sets.push('birthdate = ?'); vals.push(parsed.data.birthdate); }
        if (sets.length === 0) return void res.status(400).json({ error: 'No changes' });

        await pool.execute<ResultSetHeader>(`UPDATE users SET ${sets.join(', ')} WHERE user_id = ?`, [...vals, userId]);
        res.json({ ok: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

/* ─────────────────────────────────────────────
    生徒作成ルート（単体）
───────────────────────────────────────────── */
const createStudentSchema = z.object({
    name: z.string().min(1).max(100),
    username: z.string().min(3).max(30),
    password: z.string().min(6).max(100),
    birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phone: z.string().max(20).optional().default(''),
});
router.post('/students', requireAuth, async (req, res) => {
    const conn: PoolConnection = await pool.getConnection();
    let fbUidCreated: string | null = null;
    try {
        const parsed = createStudentSchema.safeParse(req.body);
        if (!parsed.success) return void res.status(400).json({ error: 'Invalid payload', issues: parsed.error.issues });

        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const [trow] = await pool.query<RowDataPacket[]>(
        'SELECT org_name FROM teacher WHERE teacher_id = ?',
        [myTeacherId],
        );
        const teacherOrg = trow?.[0]?.org_name ?? '';

        // username 重複チェック（DB）
        const [uExist] = await pool.query<RowDataPacket[]>(
        'SELECT 1 FROM users WHERE username = ? LIMIT 1',
        [parsed.data.username],
        );
        if (uExist.length) return void res.status(409).json({ error: 'Username already exists' });

        // Firebase ユーザー作成（擬似メール）
        const pseudoEmail = `${parsed.data.username}@students.local`;
        const fbUser = await admin.auth().createUser({
        email: pseudoEmail,
        password: parsed.data.password,
        displayName: parsed.data.name,
        emailVerified: true, // 任意：メール検証済み扱いにする
        });
        fbUidCreated = fbUser.uid;
        await admin.auth().setCustomUserClaims(fbUser.uid, { role: 'student' });

        await conn.beginTransaction();

        const [insUser] = await conn.execute<ResultSetHeader>(
        `INSERT INTO users
            (uid, name, username, email, phone, birthdate, authority, user_rank, teacher_id, created_day)
        VALUES (?,   ?,    ?,        ?,     ?,     ?,        'student', 'novice', ?,          CURDATE())`,
        [
            fbUser.uid,
            parsed.data.name,
            parsed.data.username,
            pseudoEmail,
            parsed.data.phone || null,
            parsed.data.birthdate,
            myTeacherId,
        ],
        );
        const newUserId = (insUser as ResultSetHeader).insertId;

        await conn.execute<ResultSetHeader>(
        `INSERT INTO student (user_id, teacher_id, org_name, created_at)
        VALUES (?, ?, ?, NOW())`,
        [newUserId, myTeacherId, teacherOrg],
        );

        await conn.commit();
        res.status(201).json({ ok: true, user_id: newUserId, uid: fbUser.uid });
    } catch (e: any) {
        try { await (conn as any).rollback?.(); } catch {}
        if (fbUidCreated) {
        try { await admin.auth().deleteUser(fbUidCreated); } catch {}
        }
        if (e?.code === 'auth/email-already-exists') {
        return void res.status(409).json({ error: 'そのユーザー名は既に存在します（メール重複）' });
        }
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    } finally {
        conn.release();
    }
});

/* ─────────────────────────────────────────────
    生徒一括作成ルート
───────────────────────────────────────────── */
const bulkStudentSchema = z.object({
    students: z.array(z.object({
        name: z.string().min(1).max(100),
        username: z.string().min(3).max(30),
        password: z.string().min(6).max(100),
        birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        phone: z.string().max(20).optional().default(''),
    })).min(1).max(100),
});
router.post('/students/bulk', requireAuth, async (req, res) => {
    const conn: PoolConnection = await pool.getConnection();
    const createdFirebaseUids: string[] = [];
    try {
        const parsed = bulkStudentSchema.safeParse(req.body);
        if (!parsed.success) return void res.status(400).json({ error: 'Invalid payload', issues: parsed.error.issues });

        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const [trow] = await pool.query<RowDataPacket[]>(
        'SELECT org_name FROM teacher WHERE teacher_id = ?',
        [myTeacherId],
        );
        const teacherOrg = trow?.[0]?.org_name ?? '';

        await conn.beginTransaction();

        // リクエスト内 username 重複
        const usernames = parsed.data.students.map(s => s.username);
        if (usernames.length !== new Set(usernames).size) {
        await conn.rollback();
        return void res.status(409).json({ error: 'Duplicate username in request' });
        }
        // DB 既存重複
        if (usernames.length) {
        const [dups] = await conn.query<RowDataPacket[]>(
            `SELECT username FROM users WHERE username IN (${usernames.map(() => '?').join(',')})`,
            usernames,
        );
        if (dups.length) {
            await conn.rollback();
            return void res.status(409).json({
            error: 'Username already exists',
            duplicates: dups.map((d: any) => d.username),
            });
        }
        }

        const createdUserIds: number[] = [];

        for (const s of parsed.data.students) {
        // Firebase ユーザー作成（擬似メール）
        const pseudoEmail = `${s.username}@students.local`;
        const fbUser = await admin.auth().createUser({
            email: pseudoEmail,
            password: s.password,
            displayName: s.name,
            emailVerified: true,
        });
        createdFirebaseUids.push(fbUser.uid);
        await admin.auth().setCustomUserClaims(fbUser.uid, { role: 'student' });

        // 次に DB 挿入
        const [insUser] = await conn.execute<ResultSetHeader>(
            `INSERT INTO users
            (uid, name, username, email, phone, birthdate, authority, user_rank, teacher_id, created_day)
            VALUES
            (?,   ?,    ?,        ?,     ?,     ?,        'student', 'novice', ?,          CURDATE())`,
            [
            fbUser.uid,
            s.name,
            s.username,
            pseudoEmail,
            s.phone ?? null,
            s.birthdate,
            myTeacherId,
            ],
        );
        const newUserId = (insUser as ResultSetHeader).insertId;

        await conn.execute<ResultSetHeader>(
            `INSERT INTO student (user_id, teacher_id, org_name, created_at)
            VALUES (?, ?, ?, NOW())`,
            [newUserId, myTeacherId, teacherOrg],
        );

        createdUserIds.push(newUserId);
        }

        await conn.commit();
        res.status(201).json({ ok: true, created: createdUserIds });
    } catch (e: any) {
        try { await (conn as any).rollback?.(); } catch {}
        // Firebase ロールバック
        if (createdFirebaseUids.length) {
        await Promise.allSettled(createdFirebaseUids.map(uid => admin.auth().deleteUser(uid)));
        }
        if (e?.code === 'auth/email-already-exists') {
        return void res.status(409).json({ error: 'そのユーザー名は既に存在します（メール重複）' });
        }
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    } finally {
        conn.release();
    }
});

/* ─────────────────────────────────────────────
    問題関連ルート（この教師が作成した問題一覧）
───────────────────────────────────────────── */
router.get('/questions', requireAuth, async (req, res) => {
    try {
        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT question_id, title, category, difficulty
            FROM question
            WHERE teacher_id = ?
            ORDER BY question_id DESC`,
        [myTeacherId],
        );
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

/* ─────────────────────────────────────────────
    進捗関連ルート（問題単位で一覧）
───────────────────────────────────────────── */
router.get('/progress', requireAuth, async (req, res) => {
    try {
        const qid = Number(req.query.question_id);
        if (!Number.isFinite(qid)) return void res.status(400).json({ error: 'invalid question_id' });

        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const [qchk] = await pool.query<RowDataPacket[]>(
        `SELECT question_id FROM question WHERE question_id=? AND teacher_id=? LIMIT 1`,
        [qid, myTeacherId],
        );
        if (!qchk.length) return void res.status(404).json({ error: 'Question not found' });

        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT u.user_id, u.name, u.username, u.phone,
                uqp.score, uqp.completed_at
            FROM users u
            LEFT JOIN user_question_progress uqp
            ON uqp.user_id = u.user_id AND uqp.question_id = ?
            WHERE u.authority = 'student'
            AND u.teacher_id = ?
            ORDER BY u.name ASC`,
        [qid, myTeacherId],
        );
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

/* ─────────────────────────────────────────────
    個別生徒の進捗ルート（その教師の問題のみ）
───────────────────────────────────────────── */
router.get('/students/:user_id/progress', requireAuth, async (req, res) => {
    try {
        const uid = (req as any).uid as string;
        const myTeacherId = await getMyTeacherId(uid);
        if (myTeacherId == null) return void res.status(403).json({ error: 'Not a teacher' });

        const studentUserId = Number(req.params.user_id);

        const [chk] = await pool.query<RowDataPacket[]>(
        `SELECT user_id FROM users WHERE user_id=? AND authority='student' AND teacher_id=? LIMIT 1`,
        [studentUserId, myTeacherId],
        );
        if (!chk.length) return void res.status(404).json({ error: 'Student not found' });

        const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT
            q.question_id,
            q.title,
            uqp.score,
            uqp.completed_at
        FROM user_question_progress uqp
        JOIN question q ON q.question_id = uqp.question_id
        WHERE uqp.user_id = ?
            AND q.teacher_id = ?
        ORDER BY uqp.completed_at DESC, q.question_id DESC`,
        [studentUserId, myTeacherId],
        );
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
});

export default router;