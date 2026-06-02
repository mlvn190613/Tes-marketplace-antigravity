import { db } from '../firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';

const COLLECTION = 'categories';

/**
 * Create a new category
 * @param {Object} categoryData - { name, nameEn, icon, createdBy, scope }
 *   createdBy: 'admin' | sellerId
 *   scope: 'global' | 'seller'
 */
export async function createCategory(categoryData) {
  try {
    const category = {
      name: categoryData.name || '',
      nameEn: categoryData.nameEn || '',
      icon: categoryData.icon || '',
      createdBy: categoryData.createdBy || 'admin',
      scope: categoryData.scope || 'global',
      createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, COLLECTION), category);
    return { success: true, data: { id: docRef.id, ...category } };
  } catch (error) {
    console.error('Error creating category:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get category by ID
 */
export async function getCategoryById(categoryId) {
  try {
    const categoryRef = doc(db, COLLECTION, categoryId);
    const categorySnap = await getDoc(categoryRef);
    if (!categorySnap.exists()) {
      return { success: false, error: 'Category not found' };
    }
    return { success: true, data: { id: categorySnap.id, ...categorySnap.data() } };
  } catch (error) {
    console.error('Error getting category:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update a category
 */
export async function updateCategory(categoryId, updateData) {
  try {
    const categoryRef = doc(db, COLLECTION, categoryId);
    const allowedFields = ['name', 'nameEn', 'icon'];
    const filtered = {};
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        filtered[field] = updateData[field];
      }
    }
    await updateDoc(categoryRef, filtered);
    return { success: true, data: filtered };
  } catch (error) {
    console.error('Error updating category:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete a category
 */
export async function deleteCategory(categoryId) {
  try {
    const categoryRef = doc(db, COLLECTION, categoryId);
    await deleteDoc(categoryRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting category:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all global categories (created by admin)
 */
export async function getGlobalCategories() {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('scope', '==', 'global'),
      orderBy('name', 'asc')
    );
    const snapshot = await getDocs(q);
    const categories = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: categories };
  } catch (error) {
    console.error('Error getting global categories:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get categories by seller (seller-specific categories)
 */
export async function getSellerCategories(sellerId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('scope', '==', 'seller'),
      where('createdBy', '==', sellerId),
      orderBy('name', 'asc')
    );
    const snapshot = await getDocs(q);
    const categories = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: categories };
  } catch (error) {
    console.error('Error getting seller categories:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all categories available to a seller (global + seller-specific)
 */
export async function getAllCategoriesForSeller(sellerId) {
  try {
    const [globalResult, sellerResult] = await Promise.all([
      getGlobalCategories(),
      getSellerCategories(sellerId),
    ]);

    const allCategories = [
      ...(globalResult.success ? globalResult.data : []),
      ...(sellerResult.success ? sellerResult.data : []),
    ];

    return { success: true, data: allCategories };
  } catch (error) {
    console.error('Error getting all categories for seller:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all categories (no filter)
 */
export async function getAllCategories() {
  try {
    const q = query(
      collection(db, COLLECTION),
      orderBy('name', 'asc')
    );
    const snapshot = await getDocs(q);
    const categories = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: categories };
  } catch (error) {
    console.error('Error getting all categories:', error);
    return { success: false, error: error.message };
  }
}
