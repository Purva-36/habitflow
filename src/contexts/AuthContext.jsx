import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sign Up function
  async function signup(email, password, displayName) {
    if (isFirebaseConfigured) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName });
      return userCredential.user;
    } else {
      // Mock Sign Up
      const mockUsers = JSON.parse(localStorage.getItem('habitflow_mock_users') || '[]');
      if (mockUsers.find(u => u.email === email)) {
        throw new Error("Email already in use");
      }
      const newUser = {
        uid: `mock_${Date.now()}`,
        email,
        displayName,
        createdAt: new Date().toISOString()
      };
      mockUsers.push(newUser);
      localStorage.setItem('habitflow_mock_users', JSON.stringify(mockUsers));
      localStorage.setItem('habitflow_current_user', JSON.stringify(newUser));
      setCurrentUser(newUser);
      return newUser;
    }
  }

  // Log In function
  async function login(email, password) {
    if (isFirebaseConfigured) {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } else {
      // Mock Log In
      const mockUsers = JSON.parse(localStorage.getItem('habitflow_mock_users') || '[]');
      const user = mockUsers.find(u => u.email === email);
      if (!user) {
        throw new Error("User not found");
      }
      localStorage.setItem('habitflow_current_user', JSON.stringify(user));
      setCurrentUser(user);
      return user;
    }
  }

  // Log Out function
  function logout() {
    if (isFirebaseConfigured) {
      return signOut(auth);
    } else {
      localStorage.removeItem('habitflow_current_user');
      setCurrentUser(null);
    }
  }

  // Subscribe to changes
  useEffect(() => {
    if (isFirebaseConfigured) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        setLoading(false);
      });
      return unsubscribe;
    } else {
      // Mock auth initialization
      const savedUser = localStorage.getItem('habitflow_current_user');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
      setLoading(false);
    }
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    logout,
    isFirebase: isFirebaseConfigured
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
