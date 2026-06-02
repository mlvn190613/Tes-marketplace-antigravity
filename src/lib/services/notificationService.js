import { db } from '../firebase';
import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';

const COLLECTION = 'notifications';

/**
 * Create a notification
 * @param {Object} notificationData - { userId, type, message, linkedId }
 *   type: 'order' | 'chat' | 'system'
 */
export async function createNotification(notificationData) {
  try {
    const validTypes = ['order', 'chat', 'system'];
    if (!validTypes.includes(notificationData.type)) {
      return { success: false, error: `Type must be one of: ${validTypes.join(', ')}` };
    }

    const notification = {
      userId: notificationData.userId,
      type: notificationData.type,
      message: notificationData.message || '',
      read: false,
      linkedId: notificationData.linkedId || '',
      createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, COLLECTION), notification);
    return { success: true, data: { id: docRef.id, ...notification } };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get notifications for a user
 * @param {string} userId
 * @param {number} maxResults - optional limit
 */
export async function getNotificationsByUser(userId, maxResults = 50) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(maxResults)
    );
    const snapshot = await getDocs(q);
    const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: notifications };
  } catch (error) {
    console.error('Error getting notifications:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Mark a single notification as read
 */
export async function markAsRead(notificationId) {
  try {
    const notifRef = doc(db, COLLECTION, notificationId);
    await updateDoc(notifRef, { read: true });
    return { success: true };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllAsRead(userId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('read', '==', false)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return { success: true, data: { updated: 0 } };
    }

    const batch = writeBatch(db);
    snapshot.docs.forEach((d) => {
      batch.update(d.ref, { read: true });
    });
    await batch.commit();

    return { success: true, data: { updated: snapshot.docs.length } };
  } catch (error) {
    console.error('Error marking all as read:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get unread notification count for a user
 */
export async function getUnreadCount(userId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('read', '==', false)
    );
    const snapshot = await getDocs(q);
    return { success: true, data: { count: snapshot.docs.length } };
  } catch (error) {
    console.error('Error getting unread count:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Subscribe to real-time notification updates for a user
 * @param {string} userId
 * @param {function} callback - called with array of notifications on each update
 * @returns {function} unsubscribe function
 */
export function subscribeToNotifications(userId, callback) {
  const q = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(notifications);
  }, (error) => {
    console.error('Error in notifications listener:', error);
  });

  return unsubscribe;
}

/**
 * Subscribe to real-time unread count updates
 * @param {string} userId
 * @param {function} callback - called with the unread count number
 * @returns {function} unsubscribe function
 */
export function subscribeToUnreadCount(userId, callback) {
  const q = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
    where('read', '==', false)
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.length);
  }, (error) => {
    console.error('Error in unread count listener:', error);
  });

  return unsubscribe;
}
