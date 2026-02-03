import type { Request, Response, NextFunction } from 'express';
import admin from '../firebaseAdmin.mts';           // Firebase Admin SDK

/**
 * Firebase ID トークンを検証して認可するミドルウェア
 *  - フロントエンドは fetch 時に `Authorization: Bearer <ID_TOKEN>` を付与する
 *  - 検証成功時、req.uid に UID をセットして next()
 */
export async function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> {
    try {
        const header = req.headers.authorization;
        if (!header?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authorization header missing' });
        return;
        }

        const idToken = header.split(' ')[1];
        const decoded = await admin.auth().verifyIdToken(idToken);

        // 後続ハンドラで req.uid を参照できるようにしておく
        (req as Request & { uid: string }).uid = decoded.uid;
        next();
    } catch (err) {
        console.error('Auth middleware error:', err);
        res.status(401).json({ error: 'Unauthorized' });
    }
}

export default requireAuth;