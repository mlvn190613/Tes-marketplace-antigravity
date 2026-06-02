'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { auth, db, googleProvider, facebookProvider, githubProvider } from '../lib/firebase';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = useCallback(async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = { id: userDoc.id, ...userDoc.data() };
        setUserData(data);
        return data;
      }
      return null;
    } catch (err) {
      console.error('Error fetching user data:', err);
      return null;
    }
  }, []);

  const createUserDoc = useCallback(async (firebaseUser, extraData = {}) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      const newUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        username: extraData.username || firebaseUser.displayName?.toLowerCase().replace(/\s+/g, '') || '',
        displayName: extraData.displayName || firebaseUser.displayName || 'User',
        photoURL: firebaseUser.photoURL || '',
        role: 'buyer',
        bio: '',
        socialLinks: {
          instagram: '', tiktok: '', github: '', discord: '',
          youtube: '', facebook: '', website: ''
        },
        bannerURL: '',
        shopName: '',
        shopDescription: '',
        createdAt: serverTimestamp()
      };
      await setDoc(userRef, newUser);
      setUserData(newUser);
      return newUser;
    } else {
      const data = { id: existing.id, ...existing.data() };
      setUserData(data);
      return data;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchUserData(firebaseUser.uid);
      } else {
        setUserData(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [fetchUserData]);

  const login = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    await fetchUserData(result.user.uid);
    return result.user;
  };

  const register = async (email, password, username, displayName) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName });
    await createUserDoc(result.user, { username, displayName });
    return result.user;
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    await createUserDoc(result.user);
    return result.user;
  };

  const loginWithFacebook = async () => {
    const result = await signInWithPopup(auth, facebookProvider);
    await createUserDoc(result.user);
    return result.user;
  };

  const loginWithGithub = async () => {
    const result = await signInWithPopup(auth, githubProvider);
    await createUserDoc(result.user);
    return result.user;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setUserData(null);
  };

  const upgradeToSeller = async (shopData) => {
    if (!user) throw new Error('Not authenticated');
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
      role: 'seller',
      shopName: shopData.shopName,
      shopDescription: shopData.shopDescription || '',
      bannerURL: shopData.bannerURL || '',
    });
    await fetchUserData(user.uid);
  };

  const updateUserProfile = async (data) => {
    if (!user) throw new Error('Not authenticated');
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, data);
    if (data.displayName || data.photoURL) {
      const profileUpdate = {};
      if (data.displayName) profileUpdate.displayName = data.displayName;
      if (data.photoURL) profileUpdate.photoURL = data.photoURL;
      await updateProfile(user, profileUpdate);
    }
    await fetchUserData(user.uid);
  };

  const value = {
    user,
    userData,
    loading,
    login,
    register,
    loginWithGoogle,
    loginWithFacebook,
    loginWithGithub,
    logout,
    upgradeToSeller,
    updateUserProfile,
    fetchUserData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
