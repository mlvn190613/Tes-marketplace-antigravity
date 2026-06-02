import { db } from '../firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  increment,
} from 'firebase/firestore';

const COLLECTION = 'orders';

/**
 * Create an order from cart items.
 * Decrements product stock using a batch write for atomicity.
 * @param {Object} orderData - { buyerId, sellerId, items[], totalAmount }
 *   items: [{ productId, productName, quantity, price, image }]
 */
export async function createOrder(orderData) {
  try {
    const batch = writeBatch(db);

    // Decrement stock for each item
    for (const item of orderData.items) {
      const productRef = doc(db, 'products', item.productId);
      batch.update(productRef, {
        stock: increment(-item.quantity),
        soldCount: increment(item.quantity),
      });
    }

    // Create the order document
    const orderRef = doc(collection(db, COLLECTION));
    const order = {
      buyerId: orderData.buyerId,
      sellerId: orderData.sellerId,
      items: orderData.items,
      totalAmount: orderData.totalAmount,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(orderRef, order);

    await batch.commit();
    return { success: true, data: { id: orderRef.id, ...order } };
  } catch (error) {
    console.error('Error creating order:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get order by ID
 */
export async function getOrderById(orderId) {
  try {
    const orderRef = doc(db, COLLECTION, orderId);
    const orderSnap = await getDoc(orderRef);
    if (!orderSnap.exists()) {
      return { success: false, error: 'Order not found' };
    }
    return { success: true, data: { id: orderSnap.id, ...orderSnap.data() } };
  } catch (error) {
    console.error('Error getting order:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update order status
 * @param {string} orderId
 * @param {string} status - 'pending' | 'processing' | 'completed' | 'cancelled'
 */
export async function updateOrderStatus(orderId, status) {
  try {
    const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return { success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` };
    }

    const orderRef = doc(db, COLLECTION, orderId);
    await updateDoc(orderRef, {
      status,
      updatedAt: serverTimestamp(),
    });
    return { success: true, data: { id: orderId, status } };
  } catch (error) {
    console.error('Error updating order status:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get orders by buyer ID
 */
export async function getOrdersByBuyer(buyerId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('buyerId', '==', buyerId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: orders };
  } catch (error) {
    console.error('Error getting orders by buyer:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get orders by seller ID
 */
export async function getOrdersBySeller(sellerId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('sellerId', '==', sellerId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: orders };
  } catch (error) {
    console.error('Error getting orders by seller:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get orders by status (for a specific buyer or seller)
 */
export async function getOrdersByStatus(userId, role, status) {
  try {
    const field = role === 'seller' ? 'sellerId' : 'buyerId';
    const q = query(
      collection(db, COLLECTION),
      where(field, '==', userId),
      where('status', '==', status),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: orders };
  } catch (error) {
    console.error('Error getting orders by status:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Cancel an order and restore product stock
 */
export async function cancelOrder(orderId) {
  try {
    const orderRef = doc(db, COLLECTION, orderId);
    const orderSnap = await getDoc(orderRef);

    if (!orderSnap.exists()) {
      return { success: false, error: 'Order not found' };
    }

    const orderData = orderSnap.data();
    if (orderData.status === 'completed') {
      return { success: false, error: 'Cannot cancel a completed order' };
    }
    if (orderData.status === 'cancelled') {
      return { success: false, error: 'Order is already cancelled' };
    }

    const batch = writeBatch(db);

    // Restore stock for each item
    for (const item of orderData.items) {
      const productRef = doc(db, 'products', item.productId);
      batch.update(productRef, {
        stock: increment(item.quantity),
        soldCount: increment(-item.quantity),
      });
    }

    // Update order status
    batch.update(orderRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { success: true, data: { id: orderId, status: 'cancelled' } };
  } catch (error) {
    console.error('Error cancelling order:', error);
    return { success: false, error: error.message };
  }
}
