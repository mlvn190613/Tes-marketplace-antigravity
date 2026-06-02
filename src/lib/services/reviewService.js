import { db } from '../firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  deleteDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  increment,
} from 'firebase/firestore';

const COLLECTION = 'reviews';

/**
 * Add a review for a product and update the product's average rating
 * @param {Object} reviewData - { productId, userId, userName, userPhoto, rating, comment }
 *   rating: 1–5
 */
export async function addReview(reviewData) {
  try {
    // Validate rating
    const rating = Number(reviewData.rating);
    if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
      return { success: false, error: 'Rating must be an integer between 1 and 5' };
    }

    // Check if user already reviewed this product
    const existingQuery = query(
      collection(db, COLLECTION),
      where('productId', '==', reviewData.productId),
      where('userId', '==', reviewData.userId)
    );
    const existingSnap = await getDocs(existingQuery);
    if (!existingSnap.empty) {
      return { success: false, error: 'You have already reviewed this product' };
    }

    // Create the review
    const review = {
      productId: reviewData.productId,
      userId: reviewData.userId,
      userName: reviewData.userName || '',
      userPhoto: reviewData.userPhoto || '',
      rating,
      comment: reviewData.comment || '',
      createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, COLLECTION), review);

    // Update product's average rating
    await updateProductRating(reviewData.productId);

    return { success: true, data: { id: docRef.id, ...review } };
  } catch (error) {
    console.error('Error adding review:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all reviews for a product
 */
export async function getReviewsByProduct(productId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('productId', '==', productId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const reviews = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: reviews };
  } catch (error) {
    console.error('Error getting reviews:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get reviews by user
 */
export async function getReviewsByUser(userId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const reviews = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: reviews };
  } catch (error) {
    console.error('Error getting user reviews:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete a review and recalculate product rating
 */
export async function deleteReview(reviewId, productId) {
  try {
    const reviewRef = doc(db, COLLECTION, reviewId);
    await deleteDoc(reviewRef);

    // Recalculate product rating
    await updateProductRating(productId);

    return { success: true };
  } catch (error) {
    console.error('Error deleting review:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Calculate and update the average rating on the product document
 */
export async function updateProductRating(productId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('productId', '==', productId)
    );
    const snapshot = await getDocs(q);

    let totalRating = 0;
    let reviewCount = 0;

    snapshot.docs.forEach((d) => {
      totalRating += d.data().rating || 0;
      reviewCount++;
    });

    const averageRating = reviewCount > 0 ? Math.round((totalRating / reviewCount) * 10) / 10 : 0;

    const productRef = doc(db, 'products', productId);
    await updateDoc(productRef, {
      rating: averageRating,
      reviewCount,
    });

    return { success: true, data: { rating: averageRating, reviewCount } };
  } catch (error) {
    console.error('Error updating product rating:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get rating distribution for a product (count per star level)
 */
export async function getRatingDistribution(productId) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('productId', '==', productId)
    );
    const snapshot = await getDocs(q);

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    snapshot.docs.forEach((d) => {
      const r = d.data().rating;
      if (r >= 1 && r <= 5) {
        distribution[r]++;
      }
    });

    return { success: true, data: distribution };
  } catch (error) {
    console.error('Error getting rating distribution:', error);
    return { success: false, error: error.message };
  }
}
