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
  limit,
  serverTimestamp,
} from 'firebase/firestore';

const COLLECTION = 'products';

/**
 * Create a new product
 */
export async function createProduct(productData) {
  try {
    const data = {
      sellerId: productData.sellerId,
      name: productData.name || '',
      description: productData.description || '',
      price: productData.price || 0,
      stock: productData.stock || 0,
      categoryId: productData.categoryId || '',
      images: productData.images || [],
      rating: 0,
      reviewCount: 0,
      soldCount: 0,
      status: productData.status || 'active',
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, COLLECTION), data);
    return { success: true, data: { id: docRef.id, ...data } };
  } catch (error) {
    console.error('Error creating product:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get product by ID
 */
export async function getProductById(productId) {
  try {
    const productRef = doc(db, COLLECTION, productId);
    const productSnap = await getDoc(productRef);
    if (!productSnap.exists()) {
      return { success: false, error: 'Product not found' };
    }
    return { success: true, data: { id: productSnap.id, ...productSnap.data() } };
  } catch (error) {
    console.error('Error getting product:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update a product
 */
export async function updateProduct(productId, updateData) {
  try {
    const productRef = doc(db, COLLECTION, productId);
    const allowedFields = [
      'name',
      'description',
      'price',
      'stock',
      'categoryId',
      'images',
      'status',
    ];
    const filtered = {};
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        filtered[field] = updateData[field];
      }
    }
    await updateDoc(productRef, filtered);
    return { success: true, data: filtered };
  } catch (error) {
    console.error('Error updating product:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete a product
 */
export async function deleteProduct(productId) {
  try {
    const productRef = doc(db, COLLECTION, productId);
    await deleteDoc(productRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting product:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get products by seller ID
 */
export async function getProductsBySeller(sellerId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('sellerId', '==', sellerId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: products };
  } catch (error) {
    console.error('Error getting products by seller:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all products with optional filters
 * @param {Object} filters - { categoryId, sortBy, sortOrder, maxResults }
 *   sortBy: 'price' | 'stock' | 'rating' | 'createdAt' | 'soldCount'
 *   sortOrder: 'asc' | 'desc'
 */
export async function getAllProducts(filters = {}) {
  try {
    const constraints = [where('status', '==', 'active')];

    if (filters.categoryId) {
      constraints.push(where('categoryId', '==', filters.categoryId));
    }

    const sortField = filters.sortBy || 'createdAt';
    const sortDir = filters.sortOrder || 'desc';
    constraints.push(orderBy(sortField, sortDir));

    if (filters.maxResults) {
      constraints.push(limit(filters.maxResults));
    }

    const q = query(collection(db, COLLECTION), ...constraints);
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: products };
  } catch (error) {
    console.error('Error getting all products:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Search products by name (client-side filter since Firestore
 * doesn't support native full-text search)
 */
export async function searchProductsByName(searchTerm) {
  try {
    const searchLower = searchTerm.toLowerCase();
    const q = query(
      collection(db, COLLECTION),
      where('status', '==', 'active'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const products = snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((product) =>
        product.name.toLowerCase().includes(searchLower)
      );
    return { success: true, data: products };
  } catch (error) {
    console.error('Error searching products:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get featured / top-rated products
 */
export async function getTopRatedProducts(maxResults = 10) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('status', '==', 'active'),
      orderBy('rating', 'desc'),
      limit(maxResults)
    );
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: products };
  } catch (error) {
    console.error('Error getting top-rated products:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get best-selling products
 */
export async function getBestSellingProducts(maxResults = 10) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('status', '==', 'active'),
      orderBy('soldCount', 'desc'),
      limit(maxResults)
    );
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: products };
  } catch (error) {
    console.error('Error getting best-selling products:', error);
    return { success: false, error: error.message };
  }
}
