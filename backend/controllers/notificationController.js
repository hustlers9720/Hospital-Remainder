import { Notification } from "../models/Notification.js";

export async function listNotifications(req, res) {
  const items = await Notification.find({ recipientId: req.user.id }).sort({ createdAt: -1 }).limit(100);
  const unread = await Notification.countDocuments({
    recipientId: req.user.id,
    readAt: null,
    channel: "in-app",
  });
  res.json({
    unread,
    notifications: items.map((item) => ({
      id: item._id.toString(),
      title: item.title,
      message: item.message,
      channel: item.channel,
      deliveryStatus: item.deliveryStatus,
      createdAt: item.createdAt,
      readAt: item.readAt,
      appointmentId: item.appointmentId ? String(item.appointmentId) : null,
      reminderId: item.reminderId ? String(item.reminderId) : null,
    })),
  });
}

export async function markNotificationsRead(req, res) {
  await Notification.updateMany({ recipientId: req.user.id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ ok: true });
}
