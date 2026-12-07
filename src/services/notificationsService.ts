import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import { DbNotification } from '@/types';

export const notificationsService = {
  async fetchNotifications(limit = 30): Promise<DbNotification[]> {
    const { data, error } = await insforge.database
      .from('notifications')
      .select('id, user_id, title, message, notification_type, is_read, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to fetch notifications.'));
    }
    return (data as DbNotification[]) || [];
  },

  async createNotification(params: {
    userId: string;
    title: string;
    message: string;
    notificationType?: DbNotification['notification_type'];
  }): Promise<DbNotification> {
    const { data, error } = await insforge.database
      .from('notifications')
      .insert([
        {
          user_id: params.userId,
          title: params.title,
          message: params.message,
          notification_type: params.notificationType || 'info',
        },
      ])
      .select()
      .single();

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to create notification.'));
    }
    return data as DbNotification;
  },

  async markAsRead(id: string): Promise<void> {
    const { error } = await insforge.database
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not mark notification as read.'));
    }
  },

  async markAllAsRead(userId: string): Promise<void> {
    const { error } = await insforge.database
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not mark all notifications as read.'));
    }
  },

  async deleteNotification(id: string): Promise<void> {
    const { error } = await insforge.database.from('notifications').delete().eq('id', id);
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not delete notification.'));
    }
  },
};
