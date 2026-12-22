import { Router } from 'express';
import { count, desc, eq, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  users,
  students,
  teachers,
  registrations,
  specialties,
  courses,
  trainingSessions,
  documents,
  attendance,
  evaluations,
  announcements,
  notifications,
  adminLogs,
  messages,
} from '../../db/schema.ts';
import { requireAuth, requireRole, logAdminAction, type AuthRequest } from '../../middleware/auth.ts';
import { generateCode, hashPassword } from '../../lib/security.ts';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// Admin KPI Dashboard & Analytics
router.get('/dashboard', async (_req, res) => {
  try {
    const [
      [totalStudents],
      [newRegistrations],
      [acceptedFiles],
      [pendingOrReviewing],
      [totalTeachers],
      [totalSpecialties],
      [openSessions],
      [ongoingSessions],
      [totalUsers],
      [rejectedFiles],
    ] = await Promise.all([
      db.select({ value: count() }).from(students),
      db.select({ value: count() }).from(registrations).where(eq(registrations.status, 'pending')),
      db.select({ value: count() }).from(registrations).where(eq(registrations.status, 'accepted')),
      db
        .select({ value: count() })
        .from(registrations)
        .where(or(eq(registrations.status, 'pending'), eq(registrations.status, 'reviewing'))),
      db.select({ value: count() }).from(teachers),
      db.select({ value: count() }).from(specialties),
      db.select({ value: count() }).from(trainingSessions).where(eq(trainingSessions.status, 'open')),
      db.select({ value: count() }).from(trainingSessions).where(eq(trainingSessions.status, 'ongoing')),
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(registrations).where(eq(registrations.status, 'rejected')),
    ]);

    const regByCategory = await db
      .select({
        category: registrations.trainingType,
        total: count(),
      })
      .from(registrations)
      .groupBy(registrations.trainingType);

    const specByCategory = await db
      .select({
        category: specialties.category,
        total: count(),
      })
      .from(specialties)
      .groupBy(specialties.category);

    const regByStatus = await db
      .select({
        status: registrations.status,
        total: count(),
      })
      .from(registrations)
      .groupBy(registrations.status);

    const recentLogs = await db
      .select({
        id: adminLogs.id,
        action: adminLogs.action,
        targetType: adminLogs.targetType,
        targetId: adminLogs.targetId,
        details: adminLogs.details,
        createdAt: adminLogs.createdAt,
        adminName: users.fullName,
      })
      .from(adminLogs)
      .innerJoin(users, eq(adminLogs.adminId, users.id))
      .orderBy(desc(adminLogs.createdAt))
      .limit(15);

    res.json({
      kpis: {
        totalStudents: Number(totalStudents.value),
        newRegistrations: Number(newRegistrations.value),
        acceptedFiles: Number(acceptedFiles.value),
        processingFiles: Number(pendingOrReviewing.value),
        rejectedFiles: Number(rejectedFiles.value),
        totalTeachers: Number(totalTeachers.value),
        totalSpecialties: Number(totalSpecialties.value),
        openSessions: Number(openSessions.value),
        ongoingSessions: Number(ongoingSessions.value),
        totalUsers: Number(totalUsers.value),
      },
      charts: {
        registrationsByCategory: regByCategory.map((r) => ({ name: r.category, count: Number(r.total) })),
        specialtiesByCategory: specByCategory.map((r) => ({ name: r.category, count: Number(r.total) })),
        registrationsByStatus: regByStatus.map((r) => ({ name: r.status, count: Number(r.total) })),
      },
      recentLogs,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Unable to load dashboard metrics' });
  }
});

// Users management
router.get('/users', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        fullName: users.fullName,
        phone: users.phone,
        isActive: users.isActive,
        permissions: users.permissions,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Unable to fetch users' });
  }
});

router.patch('/users/:id/status', async (req: AuthRequest, res) => {
  try {
    const userId = Number(req.params['id']);
    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }
    if (userId === req.authUser!.id) {
      res.status(400).json({ error: 'Cannot deactivate your own admin account' });
      return;
    }
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status payload' });
      return;
    }

    const [updated] = await db
      .update(users)
      .set({ isActive: parsed.data.isActive, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        isActive: users.isActive,
        fullName: users.fullName,
      });

    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await logAdminAction(
      req.authUser!.id,
      parsed.data.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      'user',
      userId,
      `User ${updated.fullName} status changed`,
    );

    res.json({ user: updated });
  } catch (error) {
    console.error('Update user status failed:', error);
    res.status(500).json({ error: 'Unable to update user status' });
  }
});

// Students list
router.get('/students', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: students.id,
        userId: students.userId,
        registrationNumber: students.registrationNumber,
        firstName: students.firstName,
        lastName: students.lastName,
        phone: students.phone,
        email: students.email,
        address: students.address,
        educationLevel: students.educationLevel,
        createdAt: students.createdAt,
        isActive: users.isActive,
      })
      .from(students)
      .innerJoin(users, eq(students.userId, users.id))
      .orderBy(desc(students.createdAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('Admin students fetch error:', error);
    res.status(500).json({ error: 'Unable to load students' });
  }
});

// Teachers management (Admin ONLY can create teachers and set permissions)
router.get('/teachers', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: teachers.id,
        userId: teachers.userId,
        employeeCode: teachers.employeeCode,
        firstName: teachers.firstName,
        lastName: teachers.lastName,
        phone: teachers.phone,
        email: teachers.email,
        specialization: teachers.specialization,
        bio: teachers.bio,
        permissions: teachers.permissions,
        createdAt: teachers.createdAt,
        isActive: users.isActive,
        username: users.username,
      })
      .from(teachers)
      .innerJoin(users, eq(teachers.userId, users.id))
      .orderBy(desc(teachers.createdAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('Admin teachers fetch error:', error);
    res.status(500).json({ error: 'Unable to load teachers' });
  }
});

const createTeacherSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(24),
  email: z.string().trim().email().max(160),
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(6).max(200),
  specialization: z.string().trim().min(2).max(160),
  bio: z.string().trim().max(500).optional(),
  permissions: z
    .array(z.string())
    .default(['manage_attendance', 'publish_documents', 'manage_evaluations', 'message_students']),
});

router.post('/teachers', async (req: AuthRequest, res) => {
  try {
    const parsed = createTeacherSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid teacher details', details: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const normalizedEmail = d.email.toLowerCase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, normalizedEmail), eq(users.username, d.username)))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: 'Email or username is already in use' });
      return;
    }

    const passwordHash = hashPassword(d.password);
    const [newUser] = await db
      .insert(users)
      .values({
        username: d.username,
        email: normalizedEmail,
        passwordHash,
        role: 'teacher',
        fullName: `${d.firstName} ${d.lastName}`,
        phone: d.phone,
        permissions: d.permissions,
        isActive: true,
      })
      .returning();

    const [{ value: tCount }] = await db.select({ value: count() }).from(teachers);
    const employeeCode = generateCode('ENS', Number(tCount) + 1);

    const [teacher] = await db
      .insert(teachers)
      .values({
        userId: newUser.id,
        employeeCode,
        firstName: d.firstName,
        lastName: d.lastName,
        phone: d.phone,
        email: normalizedEmail,
        specialization: d.specialization,
        bio: d.bio ?? null,
        permissions: d.permissions,
      })
      .returning();

    await logAdminAction(
      req.authUser!.id,
      'TEACHER_CREATED',
      'teacher',
      teacher.id,
      `Created teacher ${d.firstName} ${d.lastName} (${employeeCode})`,
    );

    res.status(201).json({ teacher });
  } catch (error) {
    console.error('Failed to create teacher:', error);
    res.status(500).json({ error: 'Unable to create teacher account' });
  }
});

router.patch('/teachers/:id/permissions', async (req: AuthRequest, res) => {
  try {
    const teacherId = Number(req.params['id']);
    const parsed = z.object({ permissions: z.array(z.string()) }).safeParse(req.body);
    if (!Number.isInteger(teacherId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid input' });
      return;
    }

    const [updated] = await db
      .update(teachers)
      .set({ permissions: parsed.data.permissions })
      .where(eq(teachers.id, teacherId))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Teacher not found' });
      return;
    }

    await db
      .update(users)
      .set({ permissions: parsed.data.permissions, updatedAt: new Date() })
      .where(eq(users.id, updated.userId));

    await logAdminAction(
      req.authUser!.id,
      'TEACHER_PERMISSIONS_UPDATED',
      'teacher',
      teacherId,
      `Permissions updated: ${parsed.data.permissions.join(', ')}`,
    );

    res.json({ teacher: updated });
  } catch (error) {
    console.error('Failed to update teacher permissions:', error);
    res.status(500).json({ error: 'Unable to update permissions' });
  }
});

// Registrations review & status change
router.get('/registrations', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: registrations.id,
        registrationNumber: registrations.registrationNumber,
        trainingType: registrations.trainingType,
        periodRequested: registrations.periodRequested,
        status: registrations.status,
        paymentMethod: registrations.paymentMethod,
        paymentStatus: registrations.paymentStatus,
        paymentReference: registrations.paymentReference,
        paymentReceiptName: registrations.paymentReceiptName,
        paymentReceiptMime: registrations.paymentReceiptMime,
        paymentReceiptSize: registrations.paymentReceiptSize,
        hasReceipt: sql<boolean>`${registrations.paymentReceiptBase64} IS NOT NULL`,
        adminNotes: registrations.adminNotes,
        submittedAt: registrations.submittedAt,
        reviewedAt: registrations.reviewedAt,
        studentId: students.id,
        studentName: sql<string>`${students.firstName} || ' ' || ${students.lastName}`,
        studentPhone: students.phone,
        studentEmail: students.email,
        studentUserId: students.userId,
        specialtyId: specialties.id,
        specialtyNameAr: specialties.nameAr,
        specialtyNameFr: specialties.nameFr,
        sessionId: registrations.sessionId,
      })
      .from(registrations)
      .innerJoin(students, eq(registrations.studentId, students.id))
      .innerJoin(specialties, eq(registrations.specialtyId, specialties.id))
      .orderBy(desc(registrations.submittedAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('Admin registrations fetch error:', error);
    res.status(500).json({ error: 'Unable to load registrations' });
  }
});

router.get('/registrations/:id/receipt', async (req, res) => {
  try {
    const regId = Number(req.params['id']);
    if (!Number.isInteger(regId) || regId <= 0) {
      res.status(400).json({ error: 'Invalid registration ID' });
      return;
    }
    const rows = await db
      .select({
        fileName: registrations.paymentReceiptName,
        mimeType: registrations.paymentReceiptMime,
        base64: registrations.paymentReceiptBase64,
      })
      .from(registrations)
      .where(eq(registrations.id, regId))
      .limit(1);

    if (rows.length === 0 || !rows[0].base64 || !rows[0].mimeType) {
      res.status(404).json({ error: 'Payment receipt not found' });
      return;
    }

    const buffer = Buffer.from(rows[0].base64, 'base64');
    res.setHeader('Content-Type', rows[0].mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(rows[0].fileName || 'receipt')}"`,
    );
    res.send(buffer);
  } catch (error) {
    console.error('Admin receipt download failed:', error);
    res.status(500).json({ error: 'Unable to download receipt' });
  }
});

router.patch('/registrations/:id', async (req: AuthRequest, res) => {
  try {
    const regId = Number(req.params['id']);
    const parsed = z
      .object({
        status: z.enum(['pending', 'reviewing', 'accepted', 'rejected']).optional(),
        paymentStatus: z.enum(['unpaid', 'pending_verification', 'paid', 'rejected']).optional(),
        adminNotes: z.string().trim().max(500).optional(),
        sessionId: z.coerce.number().int().positive().nullable().optional(),
      })
      .safeParse(req.body);

    if (!Number.isInteger(regId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid registration update payload' });
      return;
    }

    const updateFields: Record<string, unknown> = {
      reviewedAt: new Date(),
      reviewedBy: req.authUser!.id,
    };
    if (parsed.data.status !== undefined) updateFields['status'] = parsed.data.status;
    if (parsed.data.paymentStatus !== undefined) updateFields['paymentStatus'] = parsed.data.paymentStatus;
    if (parsed.data.adminNotes !== undefined) updateFields['adminNotes'] = parsed.data.adminNotes;
    if (parsed.data.sessionId !== undefined) updateFields['sessionId'] = parsed.data.sessionId;

    const [updated] = await db
      .update(registrations)
      .set(updateFields)
      .where(eq(registrations.id, regId))
      .returning({
        id: registrations.id,
        registrationNumber: registrations.registrationNumber,
        studentId: registrations.studentId,
        status: registrations.status,
        paymentMethod: registrations.paymentMethod,
        paymentStatus: registrations.paymentStatus,
        adminNotes: registrations.adminNotes,
        reviewedAt: registrations.reviewedAt,
      });

    if (!updated) {
      res.status(404).json({ error: 'Registration not found' });
      return;
    }

    // Notify student
    const stuRows = await db
      .select({ userId: students.userId })
      .from(students)
      .where(eq(students.id, updated.studentId))
      .limit(1);

    if (stuRows.length > 0) {
      const statusAr: Record<string, string> = {
        pending: 'قيد الانتظار',
        reviewing: 'قيد المراجعة',
        accepted: 'مقبول',
        rejected: 'مرفوض',
      };
      const statusFr: Record<string, string> = {
        pending: 'En attente',
        reviewing: 'En cours de vérification',
        accepted: 'Accepté',
        rejected: 'Refusé',
      };
      const payAr: Record<string, string> = {
        unpaid: 'غير مدفوع',
        pending_verification: 'بانتظار مراجعة الوصل',
        paid: 'تم تأكيد الدفع',
        rejected: 'وصل الدفع غير مقبول',
      };
      const payFr: Record<string, string> = {
        unpaid: 'Non payé',
        pending_verification: 'Reçu en vérification',
        paid: 'Paiement confirmé',
        rejected: 'Reçu refusé',
      };

      const msgAr = parsed.data.paymentStatus
        ? `حالة الدفع: ${payAr[updated.paymentStatus]}. حالة الملف: ${statusAr[updated.status]}.`
        : `أصبحت حالة طلبك: ${statusAr[updated.status]}.`;
      const msgFr = parsed.data.paymentStatus
        ? `Paiement : ${payFr[updated.paymentStatus]}. Statut dossier : ${statusFr[updated.status]}.`
        : `Nouveau statut : ${statusFr[updated.status]}.`;

      await db.insert(notifications).values({
        userId: stuRows[0].userId,
        titleAr: `تحديث حالة التسجيل (${updated.registrationNumber})`,
        titleFr: `Mise à jour du dossier (${updated.registrationNumber})`,
        bodyAr: `${msgAr}${parsed.data.adminNotes ? ` ملاحظة الإدارة: ${parsed.data.adminNotes}` : ''}`,
        bodyFr: `${msgFr}${parsed.data.adminNotes ? ` Note : ${parsed.data.adminNotes}` : ''}`,
        type: 'registration',
      });
    }

    await logAdminAction(
      req.authUser!.id,
      parsed.data.paymentStatus ? 'PAYMENT_STATUS_UPDATED' : 'REGISTRATION_STATUS_UPDATED',
      'registration',
      updated.registrationNumber,
      `status=${updated.status}, paymentStatus=${updated.paymentStatus}`,
    );

    res.json({ registration: updated });
  } catch (error) {
    console.error('Update registration failed:', error);
    res.status(500).json({ error: 'Unable to update registration' });
  }
});

// Specialties CRUD
const specialtySchema = z.object({
  code: z.string().trim().min(2).max(30),
  nameAr: z.string().trim().min(2).max(200),
  nameFr: z.string().trim().min(2).max(200),
  category: z.enum(['ts', 't', 'qualif', 'intensive']),
  domainAr: z.string().trim().min(2).max(120),
  domainFr: z.string().trim().min(2).max(120),
  duration: z.string().trim().min(2).max(80),
  requiredLevelAr: z.string().trim().min(2).max(160),
  requiredLevelFr: z.string().trim().min(2).max(160),
  admissionConditionsAr: z.string().trim().min(2).max(400),
  admissionConditionsFr: z.string().trim().min(2).max(400),
  programSummaryAr: z.string().trim().min(2).max(600),
  programSummaryFr: z.string().trim().min(2).max(600),
  seatsTotal: z.coerce.number().int().min(1).max(500),
  seatsAvailable: z.coerce.number().int().min(0).max(500),
  startDate: z.string().trim().min(4).max(30),
  registrationStatus: z.enum(['open', 'closed', 'upcoming']),
});

router.post('/specialties', async (req: AuthRequest, res) => {
  try {
    const parsed = specialtySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid specialty data', details: parsed.error.flatten() });
      return;
    }
    const [created] = await db.insert(specialties).values(parsed.data).returning();
    await logAdminAction(
      req.authUser!.id,
      'SPECIALTY_CREATED',
      'specialty',
      created.id,
      `Created ${created.code} - ${created.nameAr}`,
    );
    res.status(201).json({ specialty: created });
  } catch (error) {
    console.error('Create specialty failed:', error);
    res.status(500).json({ error: 'Unable to create specialty (code may already exist)' });
  }
});

router.put('/specialties/:id', async (req: AuthRequest, res) => {
  try {
    const specId = Number(req.params['id']);
    const parsed = specialtySchema.partial().safeParse(req.body);
    if (!Number.isInteger(specId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid specialty update payload' });
      return;
    }
    const [updated] = await db
      .update(specialties)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(specialties.id, specId))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Specialty not found' });
      return;
    }
    await logAdminAction(
      req.authUser!.id,
      'SPECIALTY_UPDATED',
      'specialty',
      specId,
      `Updated ${updated.code}`,
    );
    res.json({ specialty: updated });
  } catch (error) {
    console.error('Update specialty failed:', error);
    res.status(500).json({ error: 'Unable to update specialty' });
  }
});

router.delete('/specialties/:id', async (req: AuthRequest, res) => {
  try {
    const specId = Number(req.params['id']);
    if (!Number.isInteger(specId)) {
      res.status(400).json({ error: 'Invalid specialty ID' });
      return;
    }
    const [deleted] = await db
      .delete(specialties)
      .where(eq(specialties.id, specId))
      .returning({ id: specialties.id, code: specialties.code });
    if (!deleted) {
      res.status(404).json({ error: 'Specialty not found' });
      return;
    }
    await logAdminAction(
      req.authUser!.id,
      'SPECIALTY_DELETED',
      'specialty',
      specId,
      `Deleted ${deleted.code}`,
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Delete specialty failed:', error);
    res.status(500).json({ error: 'Unable to delete specialty' });
  }
});

// Training Sessions CRUD & teacher assignment
router.get('/sessions', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: trainingSessions.id,
        specialtyId: trainingSessions.specialtyId,
        teacherId: trainingSessions.teacherId,
        titleAr: trainingSessions.titleAr,
        titleFr: trainingSessions.titleFr,
        periodLabelAr: trainingSessions.periodLabelAr,
        periodLabelFr: trainingSessions.periodLabelFr,
        startDate: trainingSessions.startDate,
        endDate: trainingSessions.endDate,
        scheduleInfo: trainingSessions.scheduleInfo,
        room: trainingSessions.room,
        maxSeats: trainingSessions.maxSeats,
        status: trainingSessions.status,
        specialtyNameAr: specialties.nameAr,
        specialtyNameFr: specialties.nameFr,
        teacherName: sql<string | null>`CASE WHEN ${teachers.id} IS NOT NULL THEN ${teachers.firstName} || ' ' || ${teachers.lastName} ELSE NULL END`,
      })
      .from(trainingSessions)
      .innerJoin(specialties, eq(trainingSessions.specialtyId, specialties.id))
      .leftJoin(teachers, eq(trainingSessions.teacherId, teachers.id))
      .orderBy(desc(trainingSessions.createdAt));

    res.json({ items: rows });
  } catch (error) {
    console.error('Fetch sessions failed:', error);
    res.status(500).json({ error: 'Unable to load training sessions' });
  }
});

const sessionSchema = z.object({
  specialtyId: z.coerce.number().int().positive(),
  teacherId: z.coerce.number().int().positive().nullable().optional(),
  titleAr: z.string().trim().min(2).max(200),
  titleFr: z.string().trim().min(2).max(200),
  periodLabelAr: z.string().trim().min(2).max(120),
  periodLabelFr: z.string().trim().min(2).max(120),
  startDate: z.string().trim().min(4).max(30),
  endDate: z.string().trim().min(4).max(30),
  scheduleInfo: z.string().trim().min(2).max(200),
  room: z.string().trim().min(1).max(80),
  maxSeats: z.coerce.number().int().min(1).max(300),
  status: z.enum(['open', 'ongoing', 'completed', 'upcoming']),
});

router.post('/sessions', async (req: AuthRequest, res) => {
  try {
    const parsed = sessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid session payload' });
      return;
    }
    const [created] = await db
      .insert(trainingSessions)
      .values({ ...parsed.data, teacherId: parsed.data.teacherId ?? null })
      .returning();
    await logAdminAction(
      req.authUser!.id,
      'SESSION_CREATED',
      'training_session',
      created.id,
      `Created session ${created.titleAr}`,
    );
    res.status(201).json({ session: created });
  } catch (error) {
    console.error('Create session failed:', error);
    res.status(500).json({ error: 'Unable to create training session' });
  }
});

router.patch('/sessions/:id', async (req: AuthRequest, res) => {
  try {
    const sessionId = Number(req.params['id']);
    const parsed = sessionSchema.partial().safeParse(req.body);
    if (!Number.isInteger(sessionId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid session update' });
      return;
    }
    const [updated] = await db
      .update(trainingSessions)
      .set(parsed.data)
      .where(eq(trainingSessions.id, sessionId))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    await logAdminAction(
      req.authUser!.id,
      'SESSION_UPDATED',
      'training_session',
      sessionId,
      `Updated session ${updated.titleAr}`,
    );
    res.json({ session: updated });
  } catch (error) {
    console.error('Update session failed:', error);
    res.status(500).json({ error: 'Unable to update session' });
  }
});

// Courses CRUD
const courseSchema = z.object({
  specialtyId: z.coerce.number().int().positive(),
  teacherId: z.coerce.number().int().positive().nullable().optional(),
  moduleCode: z.string().trim().min(2).max(30),
  titleAr: z.string().trim().min(2).max(160),
  titleFr: z.string().trim().min(2).max(160),
  descriptionAr: z.string().trim().max(400).optional(),
  descriptionFr: z.string().trim().max(400).optional(),
  credits: z.coerce.number().int().min(1).max(20).default(3),
});

router.post('/courses', async (req: AuthRequest, res) => {
  try {
    const parsed = courseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid course data' });
      return;
    }
    const [created] = await db
      .insert(courses)
      .values({ ...parsed.data, teacherId: parsed.data.teacherId ?? null })
      .returning();
    await logAdminAction(
      req.authUser!.id,
      'COURSE_CREATED',
      'course',
      created.id,
      `Created course ${created.moduleCode}`,
    );
    res.status(201).json({ course: created });
  } catch (error) {
    console.error('Create course failed:', error);
    res.status(500).json({ error: 'Unable to create course' });
  }
});

// Announcements CRUD
const announcementSchema = z.object({
  titleAr: z.string().trim().min(3).max(200),
  titleFr: z.string().trim().min(3).max(200),
  bodyAr: z.string().trim().min(5).max(2000),
  bodyFr: z.string().trim().min(5).max(2000),
  category: z.enum(['general', 'registration', 'session', 'exam']),
  isPublished: z.boolean().default(true),
  isPinned: z.boolean().default(false),
});

router.get('/announcements', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(announcements)
      .orderBy(desc(announcements.isPinned), desc(announcements.createdAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('Fetch announcements failed:', error);
    res.status(500).json({ error: 'Unable to load announcements' });
  }
});

router.post('/announcements', async (req: AuthRequest, res) => {
  try {
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid announcement data' });
      return;
    }
    const [created] = await db
      .insert(announcements)
      .values({ ...parsed.data, authorId: req.authUser!.id })
      .returning();

    // Broadcast notification to all active users
    if (created.isPublished) {
      const allUsers = await db.select({ id: users.id }).from(users);
      if (allUsers.length > 0) {
        await db.insert(notifications).values(
          allUsers.map((u) => ({
            userId: u.id,
            titleAr: created.titleAr,
            titleFr: created.titleFr,
            bodyAr: created.bodyAr.slice(0, 180),
            bodyFr: created.bodyFr.slice(0, 180),
            type: 'announcement' as const,
          })),
        );
      }
    }

    await logAdminAction(
      req.authUser!.id,
      'ANNOUNCEMENT_PUBLISHED',
      'announcement',
      created.id,
      created.titleAr,
    );

    res.status(201).json({ announcement: created });
  } catch (error) {
    console.error('Create announcement failed:', error);
    res.status(500).json({ error: 'Unable to publish announcement' });
  }
});

router.delete('/announcements/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid announcement ID' });
      return;
    }
    await db.delete(announcements).where(eq(announcements.id, id));
    await logAdminAction(req.authUser!.id, 'ANNOUNCEMENT_DELETED', 'announcement', id);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete announcement failed:', error);
    res.status(500).json({ error: 'Unable to delete announcement' });
  }
});

// Admin overview of attendance & documents
router.get('/attendance', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: attendance.id,
        date: attendance.date,
        status: attendance.status,
        notes: attendance.notes,
        studentName: sql<string>`${students.firstName} || ' ' || ${students.lastName}`,
        registrationNumber: students.registrationNumber,
        sessionTitleAr: trainingSessions.titleAr,
        sessionTitleFr: trainingSessions.titleFr,
      })
      .from(attendance)
      .innerJoin(students, eq(attendance.studentId, students.id))
      .innerJoin(trainingSessions, eq(attendance.sessionId, trainingSessions.id))
      .orderBy(desc(attendance.recordedAt))
      .limit(200);
    res.json({ items: rows });
  } catch (error) {
    console.error('Admin attendance fetch error:', error);
    res.status(500).json({ error: 'Unable to load attendance logs' });
  }
});

router.get('/logs', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: adminLogs.id,
        action: adminLogs.action,
        targetType: adminLogs.targetType,
        targetId: adminLogs.targetId,
        details: adminLogs.details,
        createdAt: adminLogs.createdAt,
        adminName: users.fullName,
      })
      .from(adminLogs)
      .innerJoin(users, eq(adminLogs.adminId, users.id))
      .orderBy(desc(adminLogs.createdAt))
      .limit(100);
    res.json({ items: rows });
  } catch (error) {
    console.error('Admin logs fetch error:', error);
    res.status(500).json({ error: 'Unable to load audit logs' });
  }
});

// Full Database JSON Backup Export (excludes passwordHash)
router.get('/backup', async (req: AuthRequest, res) => {
  try {
    const [
      userRows,
      studentRows,
      teacherRows,
      specialtyRows,
      sessionRows,
      registrationRows,
      attendanceRows,
      evaluationRows,
      announcementRows,
      messageRows,
      documentMetaRows,
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          fullName: users.fullName,
          phone: users.phone,
          isActive: users.isActive,
          createdAt: users.createdAt,
        })
        .from(users),
      db.select().from(students),
      db.select().from(teachers),
      db.select().from(specialties),
      db.select().from(trainingSessions),
      db
        .select({
          id: registrations.id,
          registrationNumber: registrations.registrationNumber,
          studentId: registrations.studentId,
          specialtyId: registrations.specialtyId,
          sessionId: registrations.sessionId,
          trainingType: registrations.trainingType,
          periodRequested: registrations.periodRequested,
          status: registrations.status,
          paymentMethod: registrations.paymentMethod,
          paymentStatus: registrations.paymentStatus,
          paymentReference: registrations.paymentReference,
          paymentReceiptName: registrations.paymentReceiptName,
          adminNotes: registrations.adminNotes,
          submittedAt: registrations.submittedAt,
          reviewedAt: registrations.reviewedAt,
        })
        .from(registrations),
      db.select().from(attendance),
      db.select().from(evaluations),
      db.select().from(announcements),
      db
        .select({
          id: messages.id,
          senderId: messages.senderId,
          recipientId: messages.recipientId,
          subject: messages.subject,
          body: messages.body,
          attachmentName: messages.attachmentName,
          attachmentMime: messages.attachmentMime,
          attachmentSize: messages.attachmentSize,
          isRead: messages.isRead,
          createdAt: messages.createdAt,
        })
        .from(messages),
      db
        .select({
          id: documents.id,
          titleAr: documents.titleAr,
          titleFr: documents.titleFr,
          fileName: documents.fileName,
          mimeType: documents.mimeType,
          fileSize: documents.fileSize,
          category: documents.category,
          createdAt: documents.createdAt,
        })
        .from(documents),
    ]);

    await logAdminAction(
      req.authUser!.id,
      'DATABASE_BACKUP_EXPORTED',
      'system',
      'backup',
      `Exported ${specialtyRows.length} specialties, ${studentRows.length} students, ${registrationRows.length} registrations`,
    );

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="doctors-school-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    );
    res.json({
      exportedAt: new Date().toISOString(),
      institution: 'DOCTORS SCHOOL - ÉCOLE DES DOCTEURS',
      data: {
        users: userRows,
        students: studentRows,
        teachers: teacherRows,
        specialties: specialtyRows,
        trainingSessions: sessionRows,
        registrations: registrationRows,
        attendance: attendanceRows,
        evaluations: evaluationRows,
        announcements: announcementRows,
        messages: messageRows,
        documentsMetadata: documentMetaRows,
      },
    });
  } catch (error) {
    console.error('Backup export failed:', error);
    res.status(500).json({ error: 'Unable to export backup' });
  }
});

export default router;
