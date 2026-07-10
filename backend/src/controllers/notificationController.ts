import { Request, Response } from 'express';
import { DB } from '../db';

// GET /api/notifications — Candidate gets their notifications
export async function getNotifications(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id;
    const notifications = await DB.notifications.findByUserId(userId);
    const unreadCount = await DB.notifications.countUnread(userId);
    return res.json({ notifications, unreadCount });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

// PUT /api/notifications/read-all — Mark all as read
export async function markAllNotificationsRead(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id;
    await DB.notifications.markAllRead(userId);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

// PUT /api/notifications/:id/read — Mark single notification as read
export async function markNotificationRead(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await DB.notifications.markRead(id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
