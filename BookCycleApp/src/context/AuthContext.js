// Keeps track of who is logged in. Any screen can call useAuth().
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setToken } from '../api/api';
import { initConfig } from '../config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while checking saved login

  // When the app opens, restore the saved server URL and login (if any)
  useEffect(() => {
    async function init() {
      await initConfig();
      const saved = await AsyncStorage.getItem('user');
      if (saved) {
        const u = JSON.parse(saved);
        setToken(u.token);
        setUser(u);
      }
    }
    init().finally(() => setLoading(false));
  }, []);

  async function saveUser(u) {
    setToken(u.token);
    setUser(u);
    await AsyncStorage.setItem('user', JSON.stringify(u));
  }

  async function login(email, password) {
    await saveUser(await api.login(email, password));
  }

  async function register(form) {
    await saveUser(await api.register(form));
  }

  async function logout() {
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem('user');
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
