import { Router } from 'express';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  teachers,
  trainingSessions,
  specialties,
  registrations,
  students,
  attendance,
  evaluations,
  notifications,
} from '../../db/schema.ts';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';

const router = Router();
router.use(requireAuth, requireRole('teacher', 'admin'));

async function getTeacherForUser(userId: number) {
  const rows = await db.select().from(teachers).where(eq(teachers.userId, userId)).limit(1);
  return rows[0] ?? null;
}

// Teacher overview: assigned sessions, students list
router.get('/overview', async (req: AuthRequest, res) => {
  try {
    const teacher = await getTeacherForUser(req.authUser!.id);
    if (!teacher && req.authUser!.role === 'teacher') {
      res.status(404).json({ error: 'Teacher profile not linked to this account' });
      return;
    }

    const sessions = teacher
      ? await db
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
          })
          .from(trainingSessions)
          .innerJoin(specialties, eq(trainingSessions.specialtyId, specialties.id))
          .where(eq(trainingSessions.teacherId, teacher.id))
          .orderBy(desc(trainingSessions.createdAt))
      : await db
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
          })
          .from(trainingSessions)
          .innerJoin(specialties, eq(trainingSessions.specialtyId, specialties.id))
          .orderBy(desc(trainingSessions.createdAt));

    const specialtyIds = [...new Set(sessions.map((s) => s.specialtyId))];
    const enrolledStudents =
      specialtyIds.length > 0
        ? await db
            .select({
              id: students.id,
              userId: students.userId,
              registrationNumber: students.registrationNumber,
              firstName: students.firstName,
              lastName: students.lastName,
              phone: students.phone,
              email: students.email,
              specialtyId: registrations.specialtyId,
              specialtyNameAr: specialties.nameAr,
              specialtyNameFr: specialties.nameFr,
              registrationStatus: registrations.status,
              sessionId: registrations.sessionId,
            })
            .from(registrations)
            .innerJoin(students, eq(registrations.studentId, students.id))
            .innerJoin(specialties, eq(registrations.specialtyId, specialties.id))
            .where(inArray(registrations.specialtyId, specialtyIds))
            .orderBy(students.lastName)
        : [];

    res.json({
      teacher,
      sessions,
      students: enrolledStudents,
    });
  } catch (error) {
    console.error('Teacher overview failed:', error);
    res.status(500).json({ error: 'Unable to load instructor overview' });
  }
});

// Record attendance batch
const attendanceBatchSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z
    .array(
      z.object({
        studentId: z.coerce.number().int().positive(),
        status: z.enum(['present', 'absent', 'late', 'excused']),
        notes: z.string().trim().max(240).optional(),
      }),
    )
    .min(1),
});

router.post('/attendance', async (req: AuthRequest, res) => {
  try {
    const teacher = await getTeacherForUser(req.authUser!.id);
    const parsed = attendanceBatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid attendance payload' });
      return;
    }

    const { sessionId, date, records } = parsed.data;
    const inserted = await db
      .insert(attendance)
      .values(
        records.map((r) => ({
          sessionId,
          studentId: r.studentId,
          teacherId: teacher?.id ?? null,
          date,
          status: r.status,
          notes: r.notes ?? null,
        })),
      )
      .returning();

    // Notify absent students
    const absentIds = records.filter((r) => r.status === 'absent').map((r) => r.studentId);
    if (absentIds.length > 0) {
      const stuUsers = await db
        .select({ userId: students.userId })
        .from(students)
        .where(inArray(students.id, absentIds));
      if (stuUsers.length > 0) {
        await db.insert(notifications).values(
          stuUsers.map((s) => ({
            userId: s.userId,
            titleAr: `تسجيل غياب ليوم ${date}`,
            titleFr: `Absence enregistrée le ${date}`,
            bodyAr: 'تم تسجيل غيابك في الحصة المبرمجة. يرجى التواصل مع الإدارة أو الأستاذ عند الضرورة.',
            bodyFr: "Une absence a été enregistrée pour votre séance. Contactez l'administration si nécessaire.",
            type: 'attendance' as const,
          })),
        );
      }
    }

    res.status(201).json({ count: inserted.length, records: inserted });
  } catch (error) {
    console.error('Attendance save failed:', error);
    res.status(500).json({ error: 'Unable to record attendance' });
  }
});

// View evaluations submitted by teacher
router.get('/evaluations', async (req: AuthRequest, res) => {
  try {
    const teacher = await getTeacherForUser(req.authUser!.id);
    const rows = await db
      .select({
        id: evaluations.id,
        title: evaluations.title,
        score: evaluations.score,
        maxScore: evaluations.maxScore,
        remarks: evaluations.remarks,
        evaluatedAt: evaluations.evaluatedAt,
        studentName: sql<string>`${students.firstName} || ' ' || ${students.lastName}`,
        registrationNumber: students.registrationNumber,
        specialtyNameAr: specialties.nameAr,
        specialtyNameFr: specialties.nameFr,
      })
      .from(evaluations)
      .innerJoin(students, eq(evaluations.studentId, students.id))
      .innerJoin(specialties, eq(evaluations.specialtyId, specialties.id))
      .where(teacher ? eq(evaluations.teacherId, teacher.id) : undefined)
      .orderBy(desc(evaluations.evaluatedAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('Teacher evaluations error:', error);
    res.status(500).json({ error: 'Unable to fetch evaluations' });
  }
});

const evalSchema = z.object({
  studentId: z.coerce.number().int().positive(),
  specialtyId: z.coerce.number().int().positive(),
  title: z.string().trim().min(2).max(160),
  score: z.coerce.number().min(0).max(100),
  maxScore: z.coerce.number().min(1).max(100).default(20),
  remarks: z.string().trim().max(400).optional(),
});

router.post('/evaluations', async (req: AuthRequest, res) => {
  try {
    const teacher = await getTeacherForUser(req.authUser!.id);
    const parsed = evalSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid evaluation data' });
      return;
    }

    const d = parsed.data;
    if (d.score > d.maxScore) {
      res.status(400).json({ error: 'Score cannot exceed maximum score' });
      return;
    }

    const [created] = await db
      .insert(evaluations)
      .values({
        studentId: d.studentId,
        specialtyId: d.specialtyId,
        teacherId: teacher?.id ?? null,
        title: d.title,
        score: d.score,
        maxScore: d.maxScore,
        remarks: d.remarks ?? null,
      })
      .returning();

    const stuRows = await db
      .select({ userId: students.userId })
      .from(students)
      .where(eq(students.id, d.studentId))
      .limit(1);

    if (stuRows.length > 0) {
      await db.insert(notifications).values({
        userId: stuRows[0].userId,
        titleAr: `تم نشر تقييم جديد: ${d.title}`,
        titleFr: `Nouvelle évaluation : ${d.title}`,
        bodyAr: `العلامة المسجلة: ${d.score} / ${d.maxScore}.`,
        bodyFr: `Note enregistrée : ${d.score} / ${d.maxScore}.`,
        type: 'evaluation',
      });
    }

    res.status(201).json({ evaluation: created });
  } catch (error) {
    console.error('Create evaluation failed:', error);
    res.status(500).json({ error: 'Unable to save evaluation' });
  }
});

export default router;
