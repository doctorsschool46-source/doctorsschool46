import { Router } from 'express';
import { and, desc, eq, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  documents,
  messages,
  notifications,
  users,
  specialties,
} from '../../db/schema.ts';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';
import {
  ALLOWED_UPLOAD_MIMES,
  MAX_UPLOAD_BYTES,
  sanitizeFileName,
  validateReceiptUpload,
} from '../../lib/security.ts';

const router = Router();
router.use(requireAuth);

// Notifications for current user
router.get('/notifications', async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.authUser!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
    res.json({ items: rows });
  } catch (error) {
    console.error('Load notifications failed:', error);
    res.status(500).json({ error: 'Unable to load notifications' });
  }
});

router.patch('/notifications/:id/read', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid notification ID' });
      return;
    }
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.authUser!.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Mark notification read failed:', error);
    res.status(500).json({ error: 'Unable to update notification' });
  }
});

router.post('/notifications/read-all', async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.authUser!.id));
    res.json({ success: true });
  } catch (error) {
    console.error('Mark all notifications read failed:', error);
    res.status(500).json({ error: 'Unable to update notifications' });
  }
});

// Recipients list for messaging (role-appropriate directory)
router.get('/messages/contacts', async (req: AuthRequest, res) => {
  try {
    const myRole = req.authUser!.role;
    const rows = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        role: users.role,
        email: users.email,
      })
      .from(users)
      .where(
        myRole === 'student'
          ? or(eq(users.role, 'admin'), eq(users.role, 'teacher'))
          : undefined,
      )
      .orderBy(users.role, users.fullName);

    res.json({ items: rows.filter((r) => r.id !== req.authUser!.id) });
  } catch (error) {
    console.error('Load contacts failed:', error);
    res.status(500).json({ error: 'Unable to load contacts' });
  }
});

// Inbox + Sent messages
router.get('/messages', async (req: AuthRequest, res) => {
  try {
    const myId = req.authUser!.id;
    const rows = await db
      .select({
        id: messages.id,
        senderId: messages.senderId,
        recipientId: messages.recipientId,
        subject: messages.subject,
        body: messages.body,
        attachmentName: messages.attachmentName,
        attachmentMime: messages.attachmentMime,
        attachmentSize: messages.attachmentSize,
        hasAttachment: sql<boolean>`${messages.attachmentBase64} IS NOT NULL`,
        isRead: messages.isRead,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(or(eq(messages.senderId, myId), eq(messages.recipientId, myId)))
      .orderBy(desc(messages.createdAt))
      .limit(100);

    const directory = await db
      .select({ id: users.id, fullName: users.fullName, role: users.role })
      .from(users);
    const map = new Map(directory.map((u) => [u.id, u]));

    const enriched = rows.map((m) => ({
      ...m,
      senderName: map.get(m.senderId)?.fullName || 'Unknown',
      senderRole: map.get(m.senderId)?.role || 'student',
      recipientName: map.get(m.recipientId)?.fullName || 'Unknown',
      recipientRole: map.get(m.recipientId)?.role || 'student',
    }));

    res.json({ items: enriched });
  } catch (error) {
    console.error('Load messages failed:', error);
    res.status(500).json({ error: 'Unable to load messages' });
  }
});

const sendMessageSchema = z.object({
  recipientId: z.coerce.number().int().positive(),
  subject: z.string().trim().min(2).max(160),
  body: z.string().trim().max(3000).optional().default(''),
  attachment: z
    .object({
      fileName: z.string().trim().min(1).max(160),
      mimeType: z.string().trim().min(3).max(120),
      contentBase64: z.string().min(4),
    })
    .nullable()
    .optional(),
});

router.post('/messages', async (req: AuthRequest, res) => {
  try {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid message payload' });
      return;
    }

    const { recipientId, subject, body, attachment } = parsed.data;
    const trimmedBody = body.trim();
    if (!trimmedBody && !attachment) {
      res.status(400).json({ error: 'Message text or an attachment is required' });
      return;
    }

    const recipientRows = await db
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(eq(users.id, recipientId))
      .limit(1);

    if (recipientRows.length === 0) {
      res.status(404).json({ error: 'Recipient not found' });
      return;
    }

    const recipient = recipientRows[0];
    if (req.authUser!.role === 'student' && recipient.role === 'student') {
      res.status(403).json({ error: 'Students cannot message other students' });
      return;
    }

    let attachmentData: {
      fileName: string;
      mimeType: string;
      fileSize: number;
      base64: string;
    } | null = null;

    if (attachment) {
      if (req.authUser!.role !== 'admin') {
        res.status(403).json({ error: 'Only administrators can attach files to messages' });
        return;
      }
      const validated = validateReceiptUpload(attachment);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }
      attachmentData = validated.data;
    }

    const [created] = await db
      .insert(messages)
      .values({
        senderId: req.authUser!.id,
        recipientId,
        subject,
        body: trimmedBody,
        attachmentName: attachmentData?.fileName ?? null,
        attachmentMime: attachmentData?.mimeType ?? null,
        attachmentSize: attachmentData?.fileSize ?? null,
        attachmentBase64: attachmentData?.base64 ?? null,
      })
      .returning({
        id: messages.id,
        senderId: messages.senderId,
        recipientId: messages.recipientId,
        subject: messages.subject,
        body: messages.body,
        attachmentName: messages.attachmentName,
        attachmentMime: messages.attachmentMime,
        attachmentSize: messages.attachmentSize,
        hasAttachment: sql<boolean>`${messages.attachmentBase64} IS NOT NULL`,
        isRead: messages.isRead,
        createdAt: messages.createdAt,
      });

    const notifSuffixAr = attachmentData ? ' (تتضمن مرفقاً)' : '';
    const notifSuffixFr = attachmentData ? ' (avec pièce jointe)' : '';
    await db.insert(notifications).values({
      userId: recipientId,
      titleAr: `رسالة جديدة من ${req.authUser!.fullName}`,
      titleFr: `Nouveau message de ${req.authUser!.fullName}`,
      bodyAr: `${subject}${notifSuffixAr}`,
      bodyFr: `${subject}${notifSuffixFr}`,
      type: 'message',
    });

    res.status(201).json({ message: created });
  } catch (error) {
    console.error('Send message failed:', error);
    res.status(500).json({ error: 'Unable to send message' });
  }
});

// Download message attachment (sender, recipient, or admin only)
router.get('/messages/:id/attachment', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid message ID' });
      return;
    }
    const rows = await db
      .select({
        senderId: messages.senderId,
        recipientId: messages.recipientId,
        attachmentName: messages.attachmentName,
        attachmentMime: messages.attachmentMime,
        attachmentBase64: messages.attachmentBase64,
      })
      .from(messages)
      .where(eq(messages.id, id))
      .limit(1);

    const row = rows[0];
    if (!row || !row.attachmentBase64 || !row.attachmentMime) {
      res.status(404).json({ error: 'Attachment not found' });
      return;
    }

    const myId = req.authUser!.id;
    const isAuthorized =
      row.senderId === myId || row.recipientId === myId || req.authUser!.role === 'admin';
    if (!isAuthorized) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const buffer = Buffer.from(row.attachmentBase64, 'base64');
    res.setHeader('Content-Type', row.attachmentMime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${sanitizeFileName(row.attachmentName || 'attachment')}"`,
    );
    res.send(buffer);
  } catch (error) {
    console.error('Message attachment download failed:', error);
    res.status(500).json({ error: 'Unable to download attachment' });
  }
});

router.patch('/messages/:id/read', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid message ID' });
      return;
    }
    await db
      .update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.id, id), eq(messages.recipientId, req.authUser!.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Mark message read failed:', error);
    res.status(500).json({ error: 'Unable to update message' });
  }
});

// Documents list (authenticated metadata only — no base64 in list view)
router.get('/documents', async (_req: AuthRequest, res) => {
  try {
    const rows = await db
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
        specialtyNameAr: specialties.nameAr,
        specialtyNameFr: specialties.nameFr,
        uploaderName: users.fullName,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .innerJoin(users, eq(documents.uploadedBy, users.id))
      .leftJoin(specialties, eq(documents.specialtyId, specialties.id))
      .orderBy(desc(documents.createdAt));

    res.json({ items: rows });
  } catch (error) {
    console.error('Load documents failed:', error);
    res.status(500).json({ error: 'Unable to load documents' });
  }
});

// Upload document (Admin & Teacher ONLY)
const uploadDocSchema = z.object({
  titleAr: z.string().trim().min(2).max(160),
  titleFr: z.string().trim().min(2).max(160),
  description: z.string().trim().max(400).optional(),
  specialtyId: z.coerce.number().int().positive().nullable().optional(),
  category: z.enum(['lesson', 'exercise', 'admin', 'schedule']).default('lesson'),
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(3).max(120),
  fileContentBase64: z.string().min(4),
});

router.post('/documents', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  try {
    const parsed = uploadDocSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid document payload' });
      return;
    }

    const d = parsed.data;
    if (!ALLOWED_UPLOAD_MIMES.has(d.mimeType)) {
      res.status(400).json({
        error: 'Unsupported file format. Allowed: PDF, PNG, JPEG, TXT, Word, Excel, PowerPoint',
      });
      return;
    }

    const cleanBase64 = d.fileContentBase64.includes(',')
      ? d.fileContentBase64.split(',')[1]
      : d.fileContentBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'File size must be between 1 byte and 2 MB' });
      return;
    }

    const safeName = sanitizeFileName(d.fileName);
    const [created] = await db
      .insert(documents)
      .values({
        titleAr: d.titleAr,
        titleFr: d.titleFr,
        description: d.description ?? null,
        specialtyId: d.specialtyId ?? null,
        uploadedBy: req.authUser!.id,
        fileName: safeName,
        mimeType: d.mimeType,
        fileSize: buffer.length,
        fileContentBase64: cleanBase64,
        category: d.category,
      })
      .returning({
        id: documents.id,
        titleAr: documents.titleAr,
        titleFr: documents.titleFr,
        fileName: documents.fileName,
        mimeType: documents.mimeType,
        fileSize: documents.fileSize,
        category: documents.category,
        createdAt: documents.createdAt,
      });

    res.status(201).json({ document: created });
  } catch (error) {
    console.error('Upload document failed:', error);
    res.status(500).json({ error: 'Unable to upload document' });
  }
});

// Download document safely with strict headers
router.get('/documents/:id/download', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }
    const rows = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const doc = rows[0];
    const buffer = Buffer.from(doc.fileContentBase64, 'base64');
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${sanitizeFileName(doc.fileName)}"`,
    );
    res.send(buffer);
  } catch (error) {
    console.error('Document download failed:', error);
    res.status(500).json({ error: 'Unable to download document' });
  }
});

router.delete('/documents/:id', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid document ID' });
      return;
    }
    const rows = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    if (req.authUser!.role !== 'admin' && rows[0].uploadedBy !== req.authUser!.id) {
      res.status(403).json({ error: 'You can only delete your own uploaded documents' });
      return;
    }
    await db.delete(documents).where(eq(documents.id, id));
    res.json({ success: true });
  } catch (error) {
    console.error('Delete document failed:', error);
    res.status(500).json({ error: 'Unable to delete document' });
  }
});

export default router;
