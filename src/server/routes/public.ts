import { Router } from 'express';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  specialties,
  trainingSessions,
  announcements,
  students,
  teachers,
  registrations,
  users,
  notifications,
} from '../../db/schema.ts';
import {
  generateCode,
  hashPassword,
  isValidAlgerianPhone,
  isValidEmail,
  validateReceiptUpload,
} from '../../lib/security.ts';
import { ensureSpecialtiesSeeded } from '../seed.ts';

const router = Router();

// Public school summary statistics
router.get('/stats', async (_req, res) => {
  try {
    await ensureSpecialtiesSeeded();
    const [[specCount], [studentCount], [teacherCount], [openSessions], [acceptedRegs]] =
      await Promise.all([
        db.select({ value: count() }).from(specialties),
        db.select({ value: count() }).from(students),
        db.select({ value: count() }).from(teachers),
        db
          .select({ value: count() })
          .from(trainingSessions)
          .where(or(eq(trainingSessions.status, 'open'), eq(trainingSessions.status, 'upcoming'))),
        db
          .select({ value: count() })
          .from(registrations)
          .where(eq(registrations.status, 'accepted')),
      ]);

    const categoryRows = await db
      .select({
        category: specialties.category,
        total: count(),
      })
      .from(specialties)
      .groupBy(specialties.category);

    const byCategory: Record<string, number> = { ts: 0, t: 0, qualif: 0, intensive: 0 };
    for (const r of categoryRows) {
      byCategory[r.category] = Number(r.total);
    }

    res.json({
      totalSpecialties: Number(specCount.value),
      totalStudents: Number(studentCount.value),
      totalTeachers: Number(teacherCount.value),
      openSessions: Number(openSessions.value),
      acceptedRegistrations: Number(acceptedRegs.value),
      byCategory,
    });
  } catch (error) {
    console.error('Failed to fetch public stats:', error);
    res.status(500).json({ error: 'Unable to load school statistics' });
  }
});

// Public paginated specialties catalog with search, category, domain & status filtering
router.get('/specialties', async (req, res) => {
  try {
    await ensureSpecialtiesSeeded();
    const search = typeof req.query['search'] === 'string' ? req.query['search'].trim() : '';
    const category = typeof req.query['category'] === 'string' ? req.query['category'].trim() : '';
    const domain = typeof req.query['domain'] === 'string' ? req.query['domain'].trim() : '';
    const status = typeof req.query['status'] === 'string' ? req.query['status'].trim() : '';
    const page = Math.max(1, Number(req.query['page'] || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query['limit'] || 24)));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (category && ['ts', 't', 'qualif', 'intensive'].includes(category)) {
      conditions.push(eq(specialties.category, category as 'ts' | 't' | 'qualif' | 'intensive'));
    }
    if (status && ['open', 'closed', 'upcoming'].includes(status)) {
      conditions.push(eq(specialties.registrationStatus, status as 'open' | 'closed' | 'upcoming'));
    }
    if (domain) {
      conditions.push(
        or(eq(specialties.domainAr, domain), eq(specialties.domainFr, domain)),
      );
    }
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(specialties.nameAr, pattern),
          ilike(specialties.nameFr, pattern),
          ilike(specialties.code, pattern),
          ilike(specialties.domainAr, pattern),
          ilike(specialties.domainFr, pattern),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, [{ value: total }], domainRows] = await Promise.all([
      db
        .select()
        .from(specialties)
        .where(whereClause)
        .orderBy(specialties.id)
        .limit(limit)
        .offset(offset),
      db.select({ value: count() }).from(specialties).where(whereClause),
      db
        .select({
          domainAr: specialties.domainAr,
          domainFr: specialties.domainFr,
          count: sql<number>`count(*)::int`,
        })
        .from(specialties)
        .groupBy(specialties.domainAr, specialties.domainFr)
        .orderBy(specialties.domainAr),
    ]);

    res.json({
      items: rows,
      total: Number(total),
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(Number(total) / limit)),
      domains: domainRows,
    });
  } catch (error) {
    console.error('Failed to fetch specialties:', error);
    res.status(500).json({ error: 'Unable to load specialties' });
  }
});

// Lightweight list of specialties for registration select dropdowns
router.get('/specialties/options', async (req, res) => {
  try {
    await ensureSpecialtiesSeeded();
    const category = typeof req.query['category'] === 'string' ? req.query['category'].trim() : '';
    const whereClause =
      category && ['ts', 't', 'qualif', 'intensive'].includes(category)
        ? eq(specialties.category, category as 'ts' | 't' | 'qualif' | 'intensive')
        : undefined;

    const rows = await db
      .select({
        id: specialties.id,
        code: specialties.code,
        nameAr: specialties.nameAr,
        nameFr: specialties.nameFr,
        category: specialties.category,
        domainAr: specialties.domainAr,
        domainFr: specialties.domainFr,
        duration: specialties.duration,
        seatsAvailable: specialties.seatsAvailable,
        registrationStatus: specialties.registrationStatus,
      })
      .from(specialties)
      .where(whereClause)
      .orderBy(specialties.id);

    res.json({ items: rows });
  } catch (error) {
    console.error('Failed to load specialty options:', error);
    res.status(500).json({ error: 'Unable to load specialty options' });
  }
});

// Public upcoming sessions
router.get('/sessions', async (_req, res) => {
  try {
    await ensureSpecialtiesSeeded();
    const rows = await db
      .select({
        id: trainingSessions.id,
        specialtyId: trainingSessions.specialtyId,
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
        category: specialties.category,
      })
      .from(trainingSessions)
      .innerJoin(specialties, eq(trainingSessions.specialtyId, specialties.id))
      .orderBy(desc(trainingSessions.createdAt))
      .limit(20);

    res.json({ items: rows });
  } catch (error) {
    console.error('Failed to load sessions:', error);
    res.status(500).json({ error: 'Unable to load training sessions' });
  }
});

// Public announcements
router.get('/announcements', async (_req, res) => {
  try {
    await ensureSpecialtiesSeeded();
    const rows = await db
      .select({
        id: announcements.id,
        titleAr: announcements.titleAr,
        titleFr: announcements.titleFr,
        bodyAr: announcements.bodyAr,
        bodyFr: announcements.bodyFr,
        category: announcements.category,
        isPinned: announcements.isPinned,
        createdAt: announcements.createdAt,
      })
      .from(announcements)
      .where(eq(announcements.isPublished, true))
      .orderBy(desc(announcements.isPinned), desc(announcements.createdAt))
      .limit(12);

    res.json({ items: rows });
  } catch (error) {
    console.error('Failed to load announcements:', error);
    res.status(500).json({ error: 'Unable to load announcements' });
  }
});

// Public online registration tracking by registration number + email/phone
router.get('/registrations/track', async (req, res) => {
  try {
    const code = typeof req.query['code'] === 'string' ? req.query['code'].trim().toUpperCase() : '';
    const contact = typeof req.query['contact'] === 'string' ? req.query['contact'].trim().toLowerCase() : '';
    if (!code || !contact) {
      res.status(400).json({ error: 'Registration number and email or phone are required' });
      return;
    }

    const rows = await db
      .select({
        registrationNumber: registrations.registrationNumber,
        status: registrations.status,
        paymentMethod: registrations.paymentMethod,
        paymentStatus: registrations.paymentStatus,
        paymentReference: registrations.paymentReference,
        hasReceipt: sql<boolean>`${registrations.paymentReceiptBase64} IS NOT NULL`,
        trainingType: registrations.trainingType,
        periodRequested: registrations.periodRequested,
        submittedAt: registrations.submittedAt,
        reviewedAt: registrations.reviewedAt,
        adminNotes: registrations.adminNotes,
        specialtyNameAr: specialties.nameAr,
        specialtyNameFr: specialties.nameFr,
        firstName: students.firstName,
        lastName: students.lastName,
        email: students.email,
        phone: students.phone,
      })
      .from(registrations)
      .innerJoin(students, eq(registrations.studentId, students.id))
      .innerJoin(specialties, eq(registrations.specialtyId, specialties.id))
      .where(eq(registrations.registrationNumber, code))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({ error: 'Registration file not found' });
      return;
    }

    const row = rows[0];
    const cleanPhone = contact.replace(/[\s\-().+]/g, '');
    const rowCleanPhone = row.phone.replace(/[\s\-().+]/g, '');
    if (row.email.toLowerCase() !== contact && rowCleanPhone !== cleanPhone) {
      res.status(404).json({ error: 'Registration file not found for the provided contact info' });
      return;
    }

    res.json({
      registration: {
        registrationNumber: row.registrationNumber,
        studentName: `${row.firstName} ${row.lastName}`,
        status: row.status,
        paymentMethod: row.paymentMethod,
        paymentStatus: row.paymentStatus,
        paymentReference: row.paymentReference,
        hasReceipt: Boolean(row.hasReceipt),
        trainingType: row.trainingType,
        periodRequested: row.periodRequested,
        specialtyNameAr: row.specialtyNameAr,
        specialtyNameFr: row.specialtyNameFr,
        submittedAt: row.submittedAt,
        reviewedAt: row.reviewedAt,
        adminNotes: row.adminNotes,
      },
    });
  } catch (error) {
    console.error('Failed to track registration:', error);
    res.status(500).json({ error: 'Unable to track registration' });
  }
});

// Online Registration submission (creates/links student account + prevents duplicates)
const registrationSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(24),
  address: z.string().trim().min(4).max(220),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(200).optional(),
  trainingType: z.enum(['ts', 't', 'qualif', 'intensive']),
  specialtyId: z.coerce.number().int().positive(),
  periodRequested: z.string().trim().min(2).max(100),
  educationLevel: z.string().trim().max(120).optional(),
  dateOfBirth: z.string().trim().max(30).optional(),
  paymentMethod: z.enum(['in_person', 'baridimob', 'electronic']).default('in_person'),
  paymentReference: z.string().trim().max(120).optional(),
  receiptFile: z
    .object({
      fileName: z.string().trim().min(1).max(180),
      mimeType: z.string().trim().min(3).max(80),
      contentBase64: z.string().min(10),
    })
    .optional(),
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please fill all required fields accurately',
        details: parsed.error.flatten(),
      });
      return;
    }

    const data = parsed.data;
    if (!isValidAlgerianPhone(data.phone)) {
      res.status(400).json({
        error: 'Invalid phone number format (e.g. 05/06/07xxxxxxxx)',
      });
      return;
    }
    if (!isValidEmail(data.email)) {
      res.status(400).json({ error: 'Invalid email address format' });
      return;
    }

    const normalizedEmail = data.email.toLowerCase();

    // Verify specialty exists and matches category
    const specRows = await db
      .select()
      .from(specialties)
      .where(eq(specialties.id, data.specialtyId))
      .limit(1);

    if (specRows.length === 0) {
      res.status(404).json({ error: 'Selected specialty was not found' });
      return;
    }
    const spec = specRows[0];
    if (spec.registrationStatus === 'closed') {
      res.status(409).json({ error: 'Registration for this specialty is currently closed' });
      return;
    }

    // Validate payment receipt when BaridiMob or electronic transfer is selected
    let validatedReceipt: {
      fileName: string;
      mimeType: string;
      fileSize: number;
      base64: string;
    } | null = null;

    if (data.paymentMethod === 'baridimob' || data.paymentMethod === 'electronic') {
      if (!data.receiptFile) {
        res.status(400).json({
          error:
            'Please upload the payment receipt (image or PDF) for BaridiMob / electronic payment to CCP 11586820 Clé 30.',
        });
        return;
      }
      const check = validateReceiptUpload(data.receiptFile);
      if (check.ok === false) {
        res.status(400).json({ error: check.error });
        return;
      }
      validatedReceipt = check.data;
    } else if (data.receiptFile) {
      const check = validateReceiptUpload(data.receiptFile);
      if (check.ok === false) {
        res.status(400).json({ error: check.error });
        return;
      }
      validatedReceipt = check.data;
    }

    const paymentStatus = validatedReceipt ? 'pending_verification' : 'unpaid';

    // Check existing user/student by email to prevent duplicate accounts
    const existingUsers = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    let studentRow;
    let linkedExistingAccount = false;

    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0];
      if (existingUser.role !== 'student') {
        res.status(409).json({
          error: 'This email is already associated with a staff account. Please use another email.',
        });
        return;
      }

      linkedExistingAccount = true;
      const existingStudents = await db
        .select()
        .from(students)
        .where(eq(students.userId, existingUser.id))
        .limit(1);

      if (existingStudents.length > 0) {
        studentRow = existingStudents[0];
      } else {
        const [{ maxId }] = await db
          .select({ maxId: sql<number>`COALESCE(MAX(${students.id}), 0)::int` })
          .from(students);
        const studentCode = generateCode('ETU', Number(maxId) + 1);
        const [createdStudent] = await db
          .insert(students)
          .values({
            userId: existingUser.id,
            registrationNumber: studentCode,
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            email: normalizedEmail,
            address: data.address,
            educationLevel: data.educationLevel ?? null,
            dateOfBirth: data.dateOfBirth ?? null,
          })
          .returning();
        studentRow = createdStudent;
      }
    } else {
      // New student requires a password of at least 6 chars so they can log in immediately
      if (!data.password || data.password.length < 6) {
        res.status(400).json({
          error: 'Please choose a password (at least 6 characters) to create your learner account',
        });
        return;
      }

      const baseUser = normalizedEmail.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'student';
      const username = `${baseUser}${Math.floor(100 + Math.random() * 899)}`;
      const passwordHash = hashPassword(data.password);

      const [newUser] = await db
        .insert(users)
        .values({
          username,
          email: normalizedEmail,
          passwordHash,
          role: 'student',
          fullName: `${data.firstName} ${data.lastName}`,
          phone: data.phone,
          address: data.address,
          permissions: [],
          isActive: true,
        })
        .returning();

      const [{ maxId }] = await db
        .select({ maxId: sql<number>`COALESCE(MAX(${students.id}), 0)::int` })
        .from(students);
      const studentCode = generateCode('ETU', Number(maxId) + 1);

      const [newStudent] = await db
        .insert(students)
        .values({
          userId: newUser.id,
          registrationNumber: studentCode,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          email: normalizedEmail,
          address: data.address,
          educationLevel: data.educationLevel ?? null,
          dateOfBirth: data.dateOfBirth ?? null,
        })
        .returning();

      studentRow = newStudent;
    }

    // Check duplicate registration for the same student + specialty + period
    const duplicate = await db
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.studentId, studentRow.id),
          eq(registrations.specialtyId, spec.id),
          eq(registrations.periodRequested, data.periodRequested),
        ),
      )
      .limit(1);

    if (duplicate.length > 0) {
      res.status(409).json({
        error: 'Duplicate registration detected for this specialty and period',
        existingRegistrationNumber: duplicate[0].registrationNumber,
      });
      return;
    }

    // Create registration with collision-safe unique code
    const [{ maxRegId }] = await db
      .select({ maxRegId: sql<number>`COALESCE(MAX(${registrations.id}), 0)::int` })
      .from(registrations);
    const regNumber = generateCode('DS', Number(maxRegId) + 1001);

    const [createdReg] = await db
      .insert(registrations)
      .values({
        registrationNumber: regNumber,
        studentId: studentRow.id,
        specialtyId: spec.id,
        trainingType: spec.category,
        periodRequested: data.periodRequested,
        status: 'pending',
        paymentMethod: data.paymentMethod,
        paymentStatus,
        paymentReference: data.paymentReference?.trim() || null,
        paymentReceiptName: validatedReceipt?.fileName ?? null,
        paymentReceiptMime: validatedReceipt?.mimeType ?? null,
        paymentReceiptSize: validatedReceipt?.fileSize ?? null,
        paymentReceiptBase64: validatedReceipt?.base64 ?? null,
      })
      .returning({
        id: registrations.id,
        registrationNumber: registrations.registrationNumber,
        status: registrations.status,
        paymentMethod: registrations.paymentMethod,
        paymentStatus: registrations.paymentStatus,
        paymentReference: registrations.paymentReference,
        paymentReceiptName: registrations.paymentReceiptName,
        periodRequested: registrations.periodRequested,
        submittedAt: registrations.submittedAt,
      });

    // Notify all active admins of the new registration
    const adminRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'));

    const paymentNoteAr =
      data.paymentMethod === 'baridimob'
        ? ' (دفع عبر BaridiMob مع وصل مرفق)'
        : data.paymentMethod === 'electronic'
          ? ' (دفع إلكتروني مع وصل مرفق)'
          : ' (دفع عند الحضور)';
    const paymentNoteFr =
      data.paymentMethod === 'baridimob'
        ? ' (BaridiMob avec reçu joint)'
        : data.paymentMethod === 'electronic'
          ? ' (Paiement électronique avec reçu joint)'
          : ' (Paiement sur place)';

    if (adminRows.length > 0) {
      await db.insert(notifications).values(
        adminRows.map((admin) => ({
          userId: admin.id,
          titleAr: `طلب تسجيل جديد: ${regNumber}`,
          titleFr: `Nouvelle inscription : ${regNumber}`,
          bodyAr: `تقدم المتكون ${data.firstName} ${data.lastName} بطلب تسجيل في تخصص ${spec.nameAr} (${data.periodRequested})${paymentNoteAr}.`,
          bodyFr: `${data.firstName} ${data.lastName} a soumis une inscription en ${spec.nameFr} (${data.periodRequested})${paymentNoteFr}.`,
          type: 'registration' as const,
        })),
      );
    }

    // Notify the student
    await db.insert(notifications).values({
      userId: studentRow.userId,
      titleAr: 'تم استلام طلب التسجيل بنجاح',
      titleFr: 'Demande d’inscription reçue avec succès',
      bodyAr: `رقم تسجيلك هو ${regNumber} في تخصص ${spec.nameAr}${paymentNoteAr}. يمكنك متابعة حالة ملفك من فضاء المتكون.`,
      bodyFr: `Votre numéro de dossier est ${regNumber} pour ${spec.nameFr}${paymentNoteFr}. Suivez l'état depuis l'Espace Apprenant.`,
      type: 'registration',
    });

    res.status(201).json({
      registration: createdReg,
      registrationNumber: regNumber,
      specialtyNameAr: spec.nameAr,
      specialtyNameFr: spec.nameFr,
      paymentMethod: data.paymentMethod,
      paymentStatus,
      hasReceipt: Boolean(validatedReceipt),
      linkedExistingAccount,
    });
  } catch (error) {
    console.error('Online registration failed:', error);
    res.status(500).json({ error: 'Unable to submit registration right now. Please try again.' });
  }
});

export default router;
