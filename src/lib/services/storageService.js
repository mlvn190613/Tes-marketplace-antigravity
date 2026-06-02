import { storage } from '../firebase';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

/**
 * Upload a file to Firebase Storage
 * @param {string} path - Storage path (e.g., 'profiles/userId/photo')
 * @param {File|Blob} file - The file to upload
 * @param {Object} metadata - Optional metadata { contentType, customMetadata }
 * @returns {Object} { success, data: { url, path } }
 */
export async function uploadFile(path, file, metadata = {}) {
  try {
    const storageRef = ref(storage, path);
    const uploadMetadata = {
      contentType: metadata.contentType || file.type || 'application/octet-stream',
      ...(metadata.customMetadata && { customMetadata: metadata.customMetadata }),
    };
    await uploadBytes(storageRef, file, uploadMetadata);
    const url = await getDownloadURL(storageRef);
    return { success: true, data: { url, path } };
  } catch (error) {
    console.error('Error uploading file:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete a file from Firebase Storage
 * @param {string} path - Storage path of the file to delete
 */
export async function deleteFile(path) {
  try {
    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
    return { success: true };
  } catch (error) {
    // If file doesn't exist, treat as success
    if (error.code === 'storage/object-not-found') {
      return { success: true };
    }
    console.error('Error deleting file:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get download URL for a file
 * @param {string} path - Storage path
 */
export async function getFileURL(path) {
  try {
    const storageRef = ref(storage, path);
    const url = await getDownloadURL(storageRef);
    return { success: true, data: { url } };
  } catch (error) {
    console.error('Error getting file URL:', error);
    return { success: false, error: error.message };
  }
}

// ─── Convenience Upload Functions ───────────────────────────────

/**
 * Upload user profile photo
 * @param {string} userId
 * @param {File} file
 */
export async function uploadProfilePhoto(userId, file) {
  const path = `profiles/${userId}/photo`;
  return await uploadFile(path, file);
}

/**
 * Upload user banner image
 * @param {string} userId
 * @param {File} file
 */
export async function uploadBannerImage(userId, file) {
  const path = `profiles/${userId}/banner`;
  return await uploadFile(path, file);
}

/**
 * Upload product image
 * @param {string} productId
 * @param {File} file
 * @param {string} filename - Optional custom filename
 */
export async function uploadProductImage(productId, file, filename) {
  const name = filename || `${Date.now()}_${file.name || 'image'}`;
  const path = `products/${productId}/${name}`;
  return await uploadFile(path, file);
}

/**
 * Upload multiple product images
 * @param {string} productId
 * @param {File[]} files
 * @returns {Object} { success, data: [{ url, path }] }
 */
export async function uploadProductImages(productId, files) {
  try {
    const results = [];
    for (const file of files) {
      const result = await uploadProductImage(productId, file);
      if (result.success) {
        results.push(result.data);
      } else {
        console.error(`Failed to upload ${file.name}:`, result.error);
      }
    }
    return { success: true, data: results };
  } catch (error) {
    console.error('Error uploading product images:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Upload post image
 * @param {string} postId
 * @param {File} file
 * @param {string} filename - Optional custom filename
 */
export async function uploadPostImage(postId, file, filename) {
  const name = filename || `${Date.now()}_${file.name || 'image'}`;
  const path = `posts/${postId}/${name}`;
  return await uploadFile(path, file);
}

/**
 * Upload multiple post images
 * @param {string} postId
 * @param {File[]} files
 * @returns {Object} { success, data: [{ url, path }] }
 */
export async function uploadPostImages(postId, files) {
  try {
    const results = [];
    for (const file of files) {
      const result = await uploadPostImage(postId, file);
      if (result.success) {
        results.push(result.data);
      } else {
        console.error(`Failed to upload ${file.name}:`, result.error);
      }
    }
    return { success: true, data: results };
  } catch (error) {
    console.error('Error uploading post images:', error);
    return { success: false, error: error.message };
  }
}

// ─── Convenience Delete Functions ───────────────────────────────

/**
 * Delete user profile photo
 */
export async function deleteProfilePhoto(userId) {
  return await deleteFile(`profiles/${userId}/photo`);
}

/**
 * Delete user banner image
 */
export async function deleteBannerImage(userId) {
  return await deleteFile(`profiles/${userId}/banner`);
}

/**
 * Delete a product image by its storage path
 */
export async function deleteProductImage(imagePath) {
  return await deleteFile(imagePath);
}

/**
 * Delete a post image by its storage path
 */
export async function deletePostImage(imagePath) {
  return await deleteFile(imagePath);
}
