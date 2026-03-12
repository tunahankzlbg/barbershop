import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import * as SecureStore from 'expo-secure-store';
import { signInWithEmailAndPassword } from 'firebase/auth';

type UserRole = 'customer' | 'barber' | null;

export interface UserData {
  uid: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  visits?: number;
  views?: number;
  reviewCount?: number;
  rating?: number;
  [key: string]: any;
}

export interface ShopData {
  shopName: string;
  address: string;
  barber_uid: string;
  rating?: number;
  reviewCount?: number;
  views?: number;
  [key: string]: any;
}

export interface SavedAccount {
  email: string;
  password?: string; // Stored securely for fast-switch (Note: In production use SecureStore, using AsyncStorage for demo)
  name: string;
  role: UserRole;
  avatar?: string;
  shopName?: string;
}

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  shopData: ShopData | null;
  role: UserRole;
  mockRole: 'owner' | 'employee'; // For RBAC
  setMockRole: (role: 'owner' | 'employee') => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  savedAccounts: SavedAccount[];
  setRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  addSavedAccount: (account: SavedAccount) => Promise<void>;
  removeSavedAccount: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [shopData, setShopData] = useState<ShopData | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [mockRole, setMockRole] = useState<'owner' | 'employee'>('owner'); // Default
  const [isLoading, setIsLoading] = useState(true);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);

  // Load saved accounts on mount
  useEffect(() => {
    const loadSavedAccounts = async () => {
      try {
        const stored = await SecureStore.getItemAsync('barbershop_saved_accounts');
        if (stored) {
          setSavedAccounts(JSON.parse(stored));
        }
      } catch (e) {
        console.error("Failed to load saved accounts", e);
      }
    };
    loadSavedAccounts();
  }, []);

  useEffect(() => {
    // onAuthStateChanged sets up the inner onSnapshot listeners
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser && firebaseUser.email) {
        const email = firebaseUser.email.toLowerCase();

        // Real-time listener for user document
        const userDocRef = doc(db, 'users', email);
        const unsubscribeUser = onSnapshot(userDocRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserData;
            setUserData(data);
            setRole(data.role);
            setIsLoading(false);
          } else {
            console.warn('User document not found in Firestore.');
            setUserData(null);
            setRole(null);
            setIsLoading(false);
          }
        }, (error) => {
          console.error('User snapshot error:', error);
          setIsLoading(false);
        });

        // Real-time listener for shop document (always set up; ignores if not barber)
        const shopDocRef = doc(db, 'shops', email);
        const unsubscribeShop = onSnapshot(shopDocRef, (snap) => {
          if (snap.exists()) {
            setShopData(snap.data() as ShopData);
          } else {
            setShopData(null);
          }
        }, () => {
          setShopData(null);
        });

        // Return cleanup for inner listeners — but we attach them to auth cleanup below
        return () => {
          unsubscribeUser();
          unsubscribeShop();
        };
      } else {
        setUserData(null);
        setShopData(null);
        setRole(null);
        setIsLoading(false);
      }
    });

    return unsubscribeAuth;
  }, []);

  const logout = async () => {
    await signOut(auth);
    setUserData(null);
    setShopData(null);
    setRole(null);
  };

  const addSavedAccount = async (account: SavedAccount) => {
    try {
      const existing = savedAccounts.filter(a => a.email.toLowerCase() !== account.email.toLowerCase());
      const updated = [...existing, account];
      setSavedAccounts(updated);
      await SecureStore.setItemAsync('barbershop_saved_accounts', JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to save account", e);
    }
  };

  const removeSavedAccount = async (email: string) => {
    try {
      const updated = savedAccounts.filter(a => a.email.toLowerCase() !== email.toLowerCase());
      setSavedAccounts(updated);
      await SecureStore.setItemAsync('barbershop_saved_accounts', JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to remove account", e);
    }
  };

  const value = {
    user,
    userData,
    shopData,
    role,
    mockRole,
    setMockRole,
    isAuthenticated: !!user && role !== null,
    isLoading,
    savedAccounts,
    setRole,
    logout,
    addSavedAccount,
    removeSavedAccount
  };

  return (
    <AuthContext.Provider value={value}>
      {!isLoading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
