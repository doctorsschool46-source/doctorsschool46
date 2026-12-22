import { Router } from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  students,
  registrations,
  specialties,
  trainingSessions,
  attendance,
  evaluations,
  documents,
  users,
  notifications,
} from '../../db/schema.ts';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';
import { validateReceiptUpload } from '../../lib/security.ts';

const router = Router();
router.use(requireAuth, requireRole('student'));

router.get('/overview', async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const stuRows = await db
      .select()
      .from(students)
      .where(eq(students.userId, userId))
      .limit(1);

    if (stuRows.length === 0) {
      res.json({
        profile: null,
        registrations: [],
        sessions: [],
        attendance: [],
        evaluations: [],
        documents: [],
      });
      return;
    }

    const stu = stuRows[0];

    const regRows = await db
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
        hasReceipt: sql<boolean>`${registrations.paymentReceiptBase64} IS NOT NULL`,
        adminNotes: registrations.adminNotes,
        submittedAt: registrations.submittedAt,
        reviewedAt: registrations.reviewedAt,
        specialtyId: specialties.id,
        specialtyCode: specialties.code,
        specialtyNameAr: specialties.nameAr,
        specialtyNameFr: specialties.nameFr,
        duration: specialties.duration,
        startDate: specialties.startDate,
        sessionId: registrations.sessionId,
      })
      .from(registrations)
      .innerJoin(specialties, eq(registrations.specialtyId, specialties.id))
      .where(eq(registrations.studentId, stu.id))
      .orderBy(desc(registrations.submittedAt));

    const specialtyIds = [...new Set(regRows.map((r) => r.specialtyId))];

    const [sessionRows, attendanceRows, evalRows, docRows] = await Promise.all([
      specialtyIds.length > 0
        ? db
            .select({
              id: trainingSessions.id,
              titleAr: trainingSessions.titleAr,
              titleFr: trainingSessions.titleFr,
              periodLabelAr: trainingSessions.periodLabelAr,
              periodLabelFr: trainingSessions.periodLabelFr,
              startDate: trainingSessions.startDate,
              endDate: trainingSessions.endDate,
              scheduleInfo: trainingSessions.scheduleInfo,
              room: trainingSessions.room,
              status: trainingSessions.status,
              specialtyNameAr: specialties.nameAr,
              specialtyNameFr: specialties.nameFr,
            })
            .from(trainingSessions)
            .innerJoin(specialties, eq(trainingSessions.specialtyId, specialties.id))
            .where(inArray(trainingSessions.specialtyId, specialtyIds))
        : Promise.resolve([]),
      db
        .select({
          id: attendance.id,
          date: attendance.date,
          status: attendance.status,
          notes: attendance.notes,
          sessionTitleAr: trainingSessions.titleAr,
          sessionTitleFr: trainingSessions.titleFr,
        })
        .from(attendance)
        .innerJoin(trainingSessions, eq(attendance.sessionId, trainingSessions.id))
        .where(eq(attendance.studentId, stu.id))
        .orderBy(desc(attendance.date)),
      db
        .select({
          id: evaluations.id,
          title: evaluations.title,
          score: evaluations.score,
          maxScore: evaluations.maxScore,
          remarks: evaluations.remarks,
          evaluatedAt: evaluations.evaluatedAt,
          specialtyNameAr: specialties.nameAr,
          specialtyNameFr: specialties.nameFr,
        })
        .from(evaluations)
        .innerJoin(specialties, eq(evaluations.specialtyId, specialties.id))
        .where(eq(evaluations.studentId, stu.id))
        .orderBy(desc(evaluations.evaluatedAt)),
      db
        .select({
          id: documents.id,
          titleAr: documents.titleAr,
          titleFr: documents.titleFr,
          description: documents.description,
          fileName: documents.fileName,
          mimeType: documents.mimeType,
          fileSize: documents.fileSize,
          category: documents.category,
          specialtyId: documents.specialtyId,
          createdAt: documents.createdAt,
          uploaderName: users.fullName,
        })
        .from(documents)
        .innerJoin(users, eq(documents.uploadedBy, users.id))
        .orderBy(desc(documents.createdAt)),
    ]);

    const relevantDocs = docRows.filter(
      (d) => d.specialtyId === null || specialtyIds.includes(d.specialtyId),
    );

    res.json({
      profile: stu,
      registrations: regRows,
      sessions: sessionRows,
      attendance: attendanceRows,
      evaluations: evalRows,
      documents: relevantDocs,
    });
  } catch (error) {
    console.error('Student overview error:', error);
    res.status(500).json({ error: 'Unable to load learner dashboard' });
  }
});

router.get('/registrations/:id/receipt', async (req: AuthRequest, res) => {
  try {
    const regId = Number(req.params['id']);
    if (!Number.isInteger(regId) || regId <= 0) {
      res.status(400).json({ error: 'Invalid registration ID' });
      return;
    }

    const stuRows = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.userId, req.authUser!.id))
      .limit(1);
    if (stuRows.length === 0) {
      res.status(404).json({ error: 'Student profile not found' });
      return;
    }

    const rows = await db
      .select({
        fileName: registrations.paymentReceiptName,
        mimeType: registrations.paymentReceiptMime,
        base64: registrations.paymentReceiptBase64,
      })
      .from(registrations)
      .where(and(eq(registrations.id, regId), eq(registrations.studentId, stuRows[0].id)))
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
    console.error('Student receipt download failed:', error);
    res.status(500).json({ error: 'Unable to download receipt' });
  }
});

router.post('/registrations/:id/receipt', async (req: AuthRequest, res) => {
  try {
    const regId = Number(req.params['id']);
    if (!Number.isInteger(regId) || regId <= 0) {
      res.status(400).json({ error: 'Invalid registration ID' });
      return;
    }

    const parsed = z
      .object({
        paymentMethod: z.enum(['baridimob', 'electronic']),
        paymentReference: z.string().trim().max(120).optional(),
        receiptFile: z.object({
          fileName: z.string().trim().min(1).max(180),
          mimeType: z.string().trim().min(3).max(80),
          contentBase64: z.string().min(10),
        }),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid receipt file (image or PDF).' });
      return;
    }

    const check = validateReceiptUpload(parsed.data.receiptFile);
    if (check.ok === false) {
      res.status(400).json({ error: check.error });
      return;
    }

    const stuRows = await db
      .select({ id: students.id, firstName: students.firstName, lastName: students.lastName })
      .from(students)
      .where(eq(students.userId, req.authUser!.id))
      .limit(1);
    if (stuRows.length === 0) {
      res.status(404).json({ error: 'Student profile not found' });
      return;
    }

    const existingRows = await db
      .select({ id: registrations.id, paymentStatus: registrations.paymentStatus })
      .from(registrations)
      .where(and(eq(registrations.id, regId), eq(registrations.studentId, stuRows[0].id)))
      .limit(1);

    if (existingRows.length === 0) {
      res.status(404).json({ error: 'Registration not found' });
      return;
    }

    if (existingRows[0].paymentStatus === 'paid') {
      res.status(409).json({ error: 'Payment for this registration is already verified.' });
      return;
    }

    const [updated] = await db
      .update(registrations)
      .set({
        paymentMethod: parsed.data.paymentMethod,
        paymentStatus: 'pending_verification',
        paymentReference: parsed.data.paymentReference?.trim() || null,
        paymentReceiptName: check.data.fileName,
        paymentReceiptMime: check.data.mimeType,
        paymentReceiptSize: check.data.fileSize,
        paymentReceiptBase64: check.data.base64,
      })
      .where(and(eq(registrations.id, regId), eq(registrations.studentId, stuRows[0].id)))
      .returning({
        id: registrations.id,
        registrationNumber: registrations.registrationNumber,
        paymentMethod: registrations.paymentMethod,
        paymentStatus: registrations.paymentStatus,
        paymentReceiptName: registrations.paymentReceiptName,
      });

    if (!updated) {
      res.status(404).json({ error: 'Registration not found' });
      return;
    }

    const adminRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'));
    if (adminRows.length > 0) {
      await db.insert(notifications).values(
        adminRows.map((admin) => ({
          userId: admin.id,
          titleAr: `وصل دفع جديد: ${updated.registrationNumber}`,
          titleFr: `Nouveau reçu de paiement : ${updated.registrationNumber}`,
          bodyAr: `قام المتكون ${stuRows[0].firstName} ${stuRows[0].lastName} برفع وصل الدفع للمراجعة.`,
          bodyFr: `${stuRows[0].firstName} ${stuRows[0].lastName} a téléversé un reçu de paiement.`,
          type: 'registration' as const,
        })),
      );
    }

    res.json({ registration: updated });
  } catch (error) {
    console.error('Student receipt upload failed:', error);
    res.status(500).json({ error: 'Unable to upload payment receipt' });
  }
});

export default router;
