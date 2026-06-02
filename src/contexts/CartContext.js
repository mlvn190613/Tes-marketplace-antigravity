'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { db } from '../lib/firebase';
import {
  collection, doc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, serverTimestamp, getDoc
} from 'firebase/firestore';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const cartRef = collection(db, 'users', user.uid, 'cart');
      const snapshot = await getDocs(cartRef);
      const cartItems = [];

      for (const cartDoc of snapshot.docs) {
        const cartData = cartDoc.data();
        const productRef = doc(db, 'products', cartData.productId);
        const productSnap = await getDoc(productRef);
        if (productSnap.exists()) {
          cartItems.push({
            id: cartDoc.id,
            ...cartData,
            product: { id: productSnap.id, ...productSnap.data() }
          });
        }
      }
      setItems(cartItems);
    } catch (err) {
      console.error('Error fetching cart:', err);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1) => {
    if (!user) throw new Error('Login required');

    const cartRef = collection(db, 'users', user.uid, 'cart');
    const q = query(cartRef, where('productId', '==', productId));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const existingDoc = snapshot.docs[0];
      const existingQty = existingDoc.data().quantity;
      await updateDoc(doc(db, 'users', user.uid, 'cart', existingDoc.id), {
        quantity: existingQty + quantity
      });
    } else {
      await addDoc(cartRef, {
        productId,
        quantity,
        addedAt: serverTimestamp()
      });
    }
    await fetchCart();
  };

  const updateQuantity = async (cartItemId, quantity) => {
    if (!user) return;
    if (quantity <= 0) {
      await removeFromCart(cartItemId);
      return;
    }
    await updateDoc(doc(db, 'users', user.uid, 'cart', cartItemId), { quantity });
    await fetchCart();
  };

  const removeFromCart = async (cartItemId) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'cart', cartItemId));
    await fetchCart();
  };

  const clearCart = async () => {
    if (!user) return;
    const cartRef = collection(db, 'users', user.uid, 'cart');
    const snapshot = await getDocs(cartRef);
    const batch = [];
    snapshot.docs.forEach((d) => {
      batch.push(deleteDoc(doc(db, 'users', user.uid, 'cart', d.id)));
    });
    await Promise.all(batch);
    setItems([]);
  };

  const getTotal = () => {
    return items.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
  };

  const getItemCount = () => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  };

  return (
    <CartContext.Provider value={{
      items, loading, addToCart, updateQuantity, removeFromCart, clearCart, getTotal, getItemCount, fetchCart
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
