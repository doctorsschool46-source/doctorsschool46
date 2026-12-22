import { Router } from 'express';
import { eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { users, students, teachers } from '../../db/schema.ts';
import {
  hashPassword,
  verifyPassword,
  safeCompareStrings,
  signSessionToken,
} from '../../lib/security.ts';
import { requireAuth, logAdminAction, type AuthRequest } from '../../middleware/auth.ts';

const router = Router();

const loginSchema = z.object({
  identifier: z.string().trim().min(2).max(160),
  password: z.string().min(1).max(200),
  expectedRole: z.enum(['admin', 'teacher', 'student']).optional(),
});

const setupAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9._-]+$/),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(200),
});

// Check whether password-based admin setup/claim is available
router.get('/admin-setup-status', async (_req, res) => {
  try {
    const envPassConfigured = Boolean(process.env['ADMIN_PASSWORD']?.trim());
    const admins = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasPasswordAdmin = admins.some((a) => Boolean(a.passwordHash));
    res.json({
      needsInitialClaim: !envPassConfigured && !hasPasswordAdmin,
    });
  } catch (error) {
    console.error('Failed to check admin setup status:', error);
    res.status(500).json({ error: 'Unable to check system setup status' });
  }
});

// One-time bootstrap claim for initial password-based admin when ADMIN_PASSWORD env is unset
router.post('/claim-admin', async (req, res) => {
  try {
    if (process.env['ADMIN_PASSWORD']?.trim()) {
      res.status(403).json({ error: 'Admin password is already managed by server configuration' });
      return;
    }

    const existingAdmins = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.role, 'admin'));
    if (existingAdmins.some((a) => Boolean(a.passwordHash))) {
      res.status(403).json({ error: 'Initial admin account has already been claimed' });
      return;
    }

    const parsed = setupAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input data', details: parsed.error.flatten() });
      return;
    }

    const { fullName, username, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    const passwordHash = hashPassword(password);

    // If an existing Firebase admin row already exists with this email, attach passwordHash safely
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    let adminUser;
    if (existingByEmail.length > 0 && existingByEmail[0].role === 'admin') {
      const [updated] = await db
        .update(users)
        .set({ passwordHash, fullName, updatedAt: new Date() })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      adminUser = updated;
    } else if (existingByEmail.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    } else {
      const [created] = await db
        .insert(users)
        .values({
          username,
          email: normalizedEmail,
          fullName,
          passwordHash,
          role: 'admin',
          permissions: ['all'],
          isActive: true,
        })
        .returning();
      adminUser = created;
    }

    await logAdminAction(adminUser.id, 'ADMIN_INITIAL_CLAIM', 'user', adminUser.id, 'Initial admin password claimed');

    const token = signSessionToken({
      userId: adminUser.id,
      role: 'admin',
      email: adminUser.email,
    });

    res.status(201).json({
      token,
      user: {
        id: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        role: adminUser.role,
        fullName: adminUser.fullName,
        phone: adminUser.phone,
        address: adminUser.address,
        permissions: adminUser.permissions,
      },
    });
  } catch (error) {
    console.error('Admin claim failed:', error);
    res.status(500).json({ error: 'Could not initialize admin account' });
  }
});

// Username or email + password login
router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide valid credentials' });
      return;
    }

    const { identifier, password, expectedRole } = parsed.data;
    const normalized = identifier.toLowerCase();

    // Check env-configured admin override
    const envAdminPassword = process.env['ADMIN_PASSWORD']?.trim();
    const envAdminEmail = (process.env['ADMIN_EMAIL'] || 'camtebessa12@gmail.com').toLowerCase();
    if (
      envAdminPassword &&
      expectedRole === 'admin' &&
      (normalized === envAdminEmail || normalized === 'admin') &&
      safeCompareStrings(password, envAdminPassword)
    ) {
      const existing = await db
        .select()
        .from(users)
        .where(or(eq(users.email, envAdminEmail), eq(users.username, 'admin')))
        .limit(1);

      let adminUser = existing[0];
      if (!adminUser) {
        const [created] = await db
          .insert(users)
          .values({
            username: 'admin',
            email: envAdminEmail,
            fullName: 'مدير المؤسسة',
            role: 'admin',
            permissions: ['all'],
            isActive: true,
          })
          .returning();
        adminUser = created;
      }

      const token = signSessionToken({
        userId: adminUser.id,
        role: 'admin',
        email: adminUser.email,
      });

      res.json({
        token,
        user: {
          id: adminUser.id,
          username: adminUser.username,
          email: adminUser.email,
          role: 'admin',
          fullName: adminUser.fullName,
          phone: adminUser.phone,
          address: adminUser.address,
          permissions: adminUser.permissions,
        },
      });
      return;
    }

    const rows = await db
      .select()
      .from(users)
      .where(or(eq(users.email, normalized), eq(users.username, identifier)))
      .limit(1);

    if (rows.length === 0) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const u = rows[0];
    if (!u.isActive) {
      res.status(403).json({ error: 'This account has been deactivated' });
      return;
    }

    if (!verifyPassword(password, u.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    if (expectedRole && u.role !== expectedRole) {
      res.status(403).json({
        error: `This account does not belong to the requested role (${expectedRole})`,
      });
      return;
    }

    const token = signSessionToken({
      userId: u.id,
      role: u.role,
      email: u.email,
    });

    res.json({
      token,
      user: {
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        fullName: u.fullName,
        phone: u.phone,
        address: u.address,
        permissions: u.permissions,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication service error' });
  }
});

// Return current authenticated profile + role record
router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.authUser!;
    let studentProfile = null;
    let teacherProfile = null;

    if (user.role === 'student') {
      const sRows = await db
        .select()
        .from(students)
        .where(eq(students.userId, user.id))
        .limit(1);
      studentProfile = sRows[0] ?? null;
    } else if (user.role === 'teacher') {
      const tRows = await db
        .select()
        .from(teachers)
        .where(eq(teachers.userId, user.id))
        .limit(1);
      teacherProfile = tRows[0] ?? null;
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address,
        permissions: user.permissions,
      },
      studentProfile,
      teacherProfile,
    });
  } catch (error) {
    console.error('Failed to load profile:', error);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

export default router;
