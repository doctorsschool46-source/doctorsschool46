import { count, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { specialties, trainingSessions, announcements, users } from '../db/schema.ts';
import { generateSeedSpecialties } from '../db/seed-data.ts';
import { OFFICIAL_DB_SPECIALTIES } from '../db/official-specialties.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSpecialtiesSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    try {
      // 1. Always ensure official highlighted specialties (CQP / CAP / BTS / Feb 2027) exist
      for (const spec of OFFICIAL_DB_SPECIALTIES) {
        await db
          .insert(specialties)
          .values(spec)
          .onConflictDoNothing({ target: specialties.code });
      }

      // 2. Ensure base 320 catalog exists
      const [{ value: specCount }] = await db.select({ value: count() }).from(specialties);
      if (Number(specCount) < 320) {
        const items = generateSeedSpecialties();
        const batchSize = 80;
        for (let i = 0; i < items.length; i += batchSize) {
          const chunk = items.slice(i, i + batchSize);
          await db.insert(specialties).values(chunk).onConflictDoNothing({
            target: specialties.code,
          });
        }
      }

      // 3. Ensure February 2027 official sessions exist (check by code OFF-CQP-03 etc.)
      const existingOffLoader = await db
        .select({ id: specialties.id })
        .from(specialties)
        .where(eq(specialties.code, 'OFF-CQP-03'))
        .limit(1);

      const [{ value: sessCount }] = await db.select({ value: count() }).from(trainingSessions);
      if (Number(sessCount) === 0 || existingOffLoader.length > 0) {
        const existingFeb = await db
          .select({ id: trainingSessions.id })
          .from(trainingSessions)
          .where(eq(trainingSessions.periodLabelAr, 'السنة المهنية 2027 – دورة فيفري 2027'))
          .limit(1);

        if (existingFeb.length === 0) {
          const offCodes = [
            'OFF-CQP-01',
            'OFF-CQP-02',
            'OFF-CQP-03',
            'OFF-CAP-01',
            'OFF-BTS-01',
            'OFF-BTS-02',
          ];
          const offSpecs = await db.select().from(specialties);
          const matched = offSpecs.filter((s) => offCodes.includes(s.code));
          if (matched.length > 0) {
            await db.insert(trainingSessions).values(
              matched.map((sp, idx) => ({
                specialtyId: sp.id,
                titleAr: `${sp.nameAr} – دورة فيفري 2027`,
                titleFr: `${sp.nameFr} – Session Février 2027`,
                periodLabelAr: 'السنة المهنية 2027 – دورة فيفري 2027',
                periodLabelFr: 'Année Professionnelle 2027 – Session Février 2027',
                startDate: '2027-02-15',
                endDate: sp.code.includes('BTS') ? '2029-08-15' : sp.code.includes('CAP') ? '2028-02-15' : '2027-08-15',
                scheduleInfo: sp.duration,
                room: `مقر حي علي مهني / قاعة ${idx + 1}`,
                maxSeats: sp.seatsTotal,
                status: 'open' as const,
              })),
            );
          }
        }
      }

      // 4. Seed initial official announcement if admin exists and empty
      const [{ value: annCount }] = await db.select({ value: count() }).from(announcements);
      if (Number(annCount) === 0) {
        const existingAdmins = await db.select().from(users).limit(1);
        if (existingAdmins.length > 0) {
          await db.insert(announcements).values([
            {
              authorId: existingAdmins[0].id,
              titleAr: 'السنة المهنية 2027 – انطلاق التسجيلات لدورة فيفري 2027',
              titleFr: 'Année Professionnelle 2027 – Inscriptions Session Février 2027',
              bodyAr:
                'تعلن مدرسة الدكاترة (حي علي مهني، بجانب معهد الشبه طبي) عن فتح باب التسجيلات في شهادات CQP وCAP وBTS (مع المعهد CFA شحاني بشير) في أكثر من 300 تخصص. دوراتنا لا تؤثر على منحة البطالة. للتسجيل: 0659.28.28.51.',
              bodyFr:
                "DOCTORS SCHOOL (Cité Ali Mhenni, à côté de l'Institut Paramédical) ouvre les inscriptions pour la session de février 2027 (CQP, CAP, BTS avec CFA Chahani Bachir) dans plus de 300 spécialités. N'affecte pas l'allocation chômage.",
              category: 'registration',
              isPublished: true,
              isPinned: true,
            },
          ]);
        }
      }
    } catch (error) {
      console.error('Seed error:', error);
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}
