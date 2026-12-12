import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setToken, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);
const KEY = 'bookcycle.session';

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null });

  const startSession = useCallback(async ({ token, user }) => {
    setToken(token);
    await AsyncStorage.setItem(KEY, JSON.stringify({ token, user }));
    setState({ loading: false, user });
  }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    await AsyncStorage.removeItem(KEY);
    setState({ loading: false, user: null });
  }, []);

  // Restore a saved login when the app opens
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          setToken(saved.token);
          setState({ loading: false, user: saved.user });
          return;
        }
      } catch (e) {
        // ignore and fall through to logged-out state
      }
      setState({ loading: false, user: null });
    })();
  }, []);

  // If the server says the token expired, log out automatically
  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  const value = useMemo(
    () => ({
      ...state,
      signIn: async (email, password) => startSession(await api.post('/auth/login', { email, password })),
      signUp: async (form) => startSession(await api.post('/auth/register', form)),
      signOut,
    }),
    [state, startSession, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
