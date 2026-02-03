import type { Request, Response, NextFunction } from 'express';
import pool from '../db.mjs';
import { requireAuth } from './requireAuth.mjs';

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
    try {
        await new Promise<void>((resolve, reject) =>
        requireAuth(req as any, res as any, (err?: unknown) => (err ? reject(err) : resolve()))
        );

        const uid = (req as any).uid as string | undefined;
        if (!uid) {
        res.status(401).json({ error: 'Unauthenticated' });
        return;
        }

        const [rows] = await pool.query<any[]>(
        'SELECT authority FROM users WHERE uid = ? LIMIT 1',
        [uid]
        );
        if (!rows || rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
        }
        if (rows[0].authority !== 'admin') {
        res.status(403).json({ error: 'Forbidden' });
        return;
        }

        next();
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error' });
    }
}