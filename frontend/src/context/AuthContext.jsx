import { createContext, useContext, useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { firebaseConfig } from '../firebaseConfig';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  /** Sign up with email/password */
  const signup = (email, password) => createUserWithEmailAndPassword(auth, email, password);

  /** Sign in with email/password */
  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);

  /** Sign in with Google */
  const loginWithGoogle = () => signInWithPopup(auth, googleProvider);

  /** Sign out */
  const logout = () => signOut(auth);

  /** Get the current user's Firebase ID token (for API requests) */
  const getIdToken = async () => {
    if (!user) throw new Error('Not authenticated');
    return user.getIdToken();
  };

  const value = { user, loading, signup, login, loginWithGoogle, logout, getIdToken };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
