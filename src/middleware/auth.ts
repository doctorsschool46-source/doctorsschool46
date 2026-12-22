import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/security.ts';
import { db } from '../db/index.ts';
import { adminLogs, users } from '../db/schema.ts';

export type UserRole = 'admin' | 'teacher' | 'student';

export interface AuthenticatedUser {
  id: number;
  uid: string | null;
  username: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string | null;
  address: string | null;
  permissions: string[];
  isActive: boolean;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

const INITIAL_ADMIN_EMAIL = (
  process.env['ADMIN_EMAIL'] || 'camtebessa12@gmail.com'
).toLowerCase();

export async function upsertFirebaseUser(
  uid: string,
  email: string,
  displayName?: string,
): Promise<AuthenticatedUser> {
  const normalizedEmail = email.toLowerCase().trim();
  const isOwnerAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL;

  // Check if a user already exists by uid or email
  const existingByUid = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (existingByUid.length > 0) {
    const u = existingByUid[0];
    return {
      id: u.id,
      uid: u.uid,
      username: u.username,
      email: u.email,
      role: u.role,
      fullName: u.fullName,
      phone: u.phone,
      address: u.address,
      permissions: u.permissions ?? [],
      isActive: u.isActive,
    };
  }

  const existingByEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingByEmail.length > 0) {
    const u = existingByEmail[0];
    const [updated] = await db
      .update(users)
      .set({
        uid,
        updatedAt: new Date(),
      })
      .where(eq(users.id, u.id))
      .returning();
    return {
      id: updated.id,
      uid: updated.uid,
      username: updated.username,
      email: updated.email,
      role: updated.role,
      fullName: updated.fullName,
      phone: updated.phone,
      address: updated.address,
      permissions: updated.permissions ?? [],
      isActive: updated.isActive,
    };
  }

  const baseUsername = normalizedEmail.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'user';
  const uniqueUsername = `${baseUsername}_${uid.slice(0, 6)}`;
  const [created] = await db
    .insert(users)
    .values({
      uid,
      username: uniqueUsername,
      email: normalizedEmail,
      role: isOwnerAdmin ? 'admin' : 'student',
      fullName: displayName || (isOwnerAdmin ? 'مدير المؤسسة' : baseUsername),
      permissions: isOwnerAdmin ? ['all'] : [],
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.email,
      set: { uid, updatedAt: new Date() },
    })
    .returning();

  return {
    id: created.id,
    uid: created.uid,
    username: created.username,
    email: created.email,
    role: created.role,
    fullName: created.fullName,
    phone: created.phone,
    address: created.address,
    permissions: created.permissions ?? [],
    isActive: created.isActive,
  };
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing' });
    return;
  }

  // Try signed local session token first
  const localPayload = verifySessionToken(token);
  if (localPayload) {
    try {
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, localPayload.userId))
        .limit(1);
      if (rows.length === 0 || !rows[0].isActive) {
        res.status(401).json({ error: 'Account inactive or not found' });
        return;
      }
      const u = rows[0];
      req.authUser = {
        id: u.id,
        uid: u.uid,
        username: u.username,
        email: u.email,
        role: u.role,
        fullName: u.fullName,
        phone: u.phone,
        address: u.address,
        permissions: u.permissions ?? [],
        isActive: u.isActive,
      };
      next();
      return;
    } catch (error) {
      console.error('Auth user lookup error:', error);
      res.status(500).json({ error: 'Authentication lookup failed' });
      return;
    }
  }

  // Otherwise verify as Firebase ID token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) {
      res.status(401).json({ error: 'Email missing from authentication token' });
      return;
    }
    const authUser = await upsertFirebaseUser(
      decoded.uid,
      decoded.email,
      decoded.name,
    );
    if (!authUser.isActive) {
      res.status(403).json({ error: 'Account is deactivated' });
      return;
    }
    req.authUser = authUser;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Access denied: insufficient role permissions' });
      return;
    }
    next();
  };
}

export async function logAdminAction(
  adminId: number,
  action: string,
  targetType: string,
  targetId?: string | number | null,
  details?: string,
): Promise<void> {
  try {
    await db.insert(adminLogs).values({
      adminId,
      action,
      targetType,
      targetId: targetId != null ? String(targetId) : null,
      details: details ?? null,
    });
  } catch (err) {
    console.error('Failed to write admin log:', err);
  }
}
