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
  where,
  serverTimestamp,
} from 'firebase/firestore';

const COLLECTION = 'users';

/**
 * Create a new user document (typically after auth registration)
 */
export async function createUser(uid, data) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    const userData = {
      uid,
      email: data.email || '',
      username: data.username || '',
      displayName: data.displayName || '',
      photoURL: data.photoURL || '',
      role: data.role || 'buyer',
      bio: data.bio || '',
      socialLinks: {
        instagram: '',
        tiktok: '',
        github: '',
        discord: '',
        youtube: '',
        facebook: '',
        website: '',
        ...(data.socialLinks || {}),
      },
      bannerURL: data.bannerURL || '',
      shopName: data.shopName || '',
      shopDescription: data.shopDescription || '',
      createdAt: serverTimestamp(),
    };
    await setDoc(userRef, userData);
    return { success: true, data: userData };
  } catch (error) {
    console.error('Error creating user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get user by ID
 */
export async function getUserById(uid) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      return { success: false, error: 'User not found' };
    }
    return { success: true, data: { id: userSnap.id, ...userSnap.data() } };
  } catch (error) {
    console.error('Error getting user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get user by username
 */
export async function getUserByUsername(username) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('username', '==', username)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return { success: false, error: 'User not found' };
    }
    const userDoc = snapshot.docs[0];
    return { success: true, data: { id: userDoc.id, ...userDoc.data() } };
  } catch (error) {
    console.error('Error getting user by username:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get user by email
 */
export async function getUserByEmail(email) {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('email', '==', email)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return { success: false, error: 'User not found' };
    }
    const userDoc = snapshot.docs[0];
    return { success: true, data: { id: userDoc.id, ...userDoc.data() } };
  } catch (error) {
    console.error('Error getting user by email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update user profile (displayName, bio, username, etc.)
 */
export async function updateUserProfile(uid, profileData) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    const updateData = {};

    const allowedFields = [
      'displayName',
      'username',
      'bio',
      'photoURL',
      'bannerURL',
      'shopName',
      'shopDescription',
    ];

    for (const field of allowedFields) {
      if (profileData[field] !== undefined) {
        updateData[field] = profileData[field];
      }
    }

    await updateDoc(userRef, updateData);
    return { success: true, data: updateData };
  } catch (error) {
    console.error('Error updating user profile:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update user social links
 */
export async function updateSocialLinks(uid, socialLinks) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    await updateDoc(userRef, { socialLinks });
    return { success: true, data: socialLinks };
  } catch (error) {
    console.error('Error updating social links:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Upgrade user role to seller
 */
export async function upgradeToSeller(uid, shopData = {}) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    const updateData = {
      role: 'seller',
      shopName: shopData.shopName || '',
      shopDescription: shopData.shopDescription || '',
    };
    await updateDoc(userRef, updateData);
    return { success: true, data: updateData };
  } catch (error) {
    console.error('Error upgrading to seller:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update user photo URL
 */
export async function updatePhotoURL(uid, photoURL) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    await updateDoc(userRef, { photoURL });
    return { success: true, data: { photoURL } };
  } catch (error) {
    console.error('Error updating photo URL:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update user banner URL
 */
export async function updateBannerURL(uid, bannerURL) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    await updateDoc(userRef, { bannerURL });
    return { success: true, data: { bannerURL } };
  } catch (error) {
    console.error('Error updating banner URL:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete user document
 */
export async function deleteUser(uid) {
  try {
    const userRef = doc(db, COLLECTION, uid);
    await deleteDoc(userRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all sellers
 */
export async function getAllSellers() {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('role', '==', 'seller')
    );
    const snapshot = await getDocs(q);
    const sellers = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { success: true, data: sellers };
  } catch (error) {
    console.error('Error getting sellers:', error);
    return { success: false, error: error.message };
  }
}
