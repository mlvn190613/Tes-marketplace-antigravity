import { db } from '../firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';

const COLLECTION = 'carts';

/**
 * Get the items subcollection reference for a user's cart
 */
function getCartItemsRef(userId) {
  return collection(db, COLLECTION, userId, 'items');
}

/**
 * Add item to cart (or update quantity if it already exists)
 * @param {string} userId
 * @param {string} productId
 * @param {number} quantity
 */
export async function addToCart(userId, productId, quantity = 1) {
  try {
    // Ensure the cart parent doc exists
    const cartRef = doc(db, COLLECTION, userId);
    await setDoc(cartRef, { userId, updatedAt: serverTimestamp() }, { merge: true });

    const itemRef = doc(db, COLLECTION, userId, 'items', productId);
    const itemSnap = await getDoc(itemRef);

    if (itemSnap.exists()) {
      // Update quantity
      const existingQty = itemSnap.data().quantity || 0;
      await updateDoc(itemRef, {
        quantity: existingQty + quantity,
      });
    } else {
      // Create new item
      await setDoc(itemRef, {
        productId,
        quantity,
        addedAt: serverTimestamp(),
      });
    }

    return { success: true, data: { productId, quantity } };
  } catch (error) {
    console.error('Error adding to cart:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Remove item from cart
 */
export async function removeFromCart(userId, productId) {
  try {
    const itemRef = doc(db, COLLECTION, userId, 'items', productId);
    await deleteDoc(itemRef);
    return { success: true };
  } catch (error) {
    console.error('Error removing from cart:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update item quantity in cart
 */
export async function updateCartItemQuantity(userId, productId, quantity) {
  try {
    if (quantity <= 0) {
      return await removeFromCart(userId, productId);
    }

    const itemRef = doc(db, COLLECTION, userId, 'items', productId);
    await updateDoc(itemRef, { quantity });
    return { success: true, data: { productId, quantity } };
  } catch (error) {
    console.error('Error updating cart item:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get cart items (raw, without product details)
 */
export async function getCartItems(userId) {
  try {
    const itemsRef = getCartItemsRef(userId);
    const q = query(itemsRef, orderBy('addedAt', 'desc'));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: items };
  } catch (error) {
    console.error('Error getting cart items:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get cart with full product details (join with products collection)
 */
export async function getCartWithProductDetails(userId) {
  try {
    const itemsRef = getCartItemsRef(userId);
    const q = query(itemsRef, orderBy('addedAt', 'desc'));
    const snapshot = await getDocs(q);

    const cartItems = [];

    for (const itemDoc of snapshot.docs) {
      const itemData = itemDoc.data();
      const productRef = doc(db, 'products', itemData.productId);
      const productSnap = await getDoc(productRef);

      if (productSnap.exists()) {
        const productData = productSnap.data();
        cartItems.push({
          id: itemDoc.id,
          productId: itemData.productId,
          quantity: itemData.quantity,
          addedAt: itemData.addedAt,
          product: {
            id: productSnap.id,
            name: productData.name,
            price: productData.price,
            stock: productData.stock,
            images: productData.images,
            sellerId: productData.sellerId,
            status: productData.status,
          },
        });
      }
    }

    // Calculate totals
    const totalAmount = cartItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

    return {
      success: true,
      data: {
        items: cartItems,
        totalAmount,
        totalItems,
      },
    };
  } catch (error) {
    console.error('Error getting cart with details:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Clear entire cart (delete all items)
 */
export async function clearCart(userId) {
  try {
    const itemsRef = getCartItemsRef(userId);
    const snapshot = await getDocs(itemsRef);

    const batch = writeBatch(db);
    snapshot.docs.forEach((d) => {
      batch.delete(d.ref);
    });
    await batch.commit();

    return { success: true };
  } catch (error) {
    console.error('Error clearing cart:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get cart item count
 */
export async function getCartItemCount(userId) {
  try {
    const itemsRef = getCartItemsRef(userId);
    const snapshot = await getDocs(itemsRef);
    const count = snapshot.docs.reduce(
      (sum, d) => sum + (d.data().quantity || 0),
      0
    );
    return { success: true, data: { count } };
  } catch (error) {
    console.error('Error getting cart count:', error);
    return { success: false, error: error.message };
  }
}
