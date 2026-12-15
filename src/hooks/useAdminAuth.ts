
import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import type { User } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';

interface UseAdminAuthProps {
  setAdminLoading: Dispatch<SetStateAction<boolean>>;
  setAdminMessage: Dispatch<SetStateAction<string>>;
  setAdminError: Dispatch<SetStateAction<string>>;
  setShowAdminPanel: Dispatch<SetStateAction<boolean>>;
}

export function useAdminAuth({
  setAdminLoading,
  setAdminMessage,
  setAdminError,
  setShowAdminPanel,
}: UseAdminAuthProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Check Supabase session and listen for authentication changes.
  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;
        if (!active) return;

        const currentUser = data.session?.user ?? null;

        setUser(currentUser);
        setIsAdmin(
          currentUser?.app_metadata?.role === 'admin'
        );
      } catch (error) {
        console.error('Supabase session error:', error);
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    };

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;

      setUser(currentUser);
      setIsAdmin(
        currentUser?.app_metadata?.role === 'admin'
      );
      setAuthChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Admin login.
  const handleAdminLogin = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setAdminError('');
    setAdminMessage('');
    setAdminLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (error) throw error;

      if (data.user?.app_metadata?.role !== 'admin') {
        await supabase.auth.signOut();

        throw new Error(
          'Access denied. This account is not a Sonexa admin.'
        );
      }

      setUser(data.user);
      setIsAdmin(true);
      setPassword('');
      setAdminMessage('Welcome to Sonexa Admin!');
    } catch (error) {
      setAdminError(
        error instanceof Error
          ? error.message
          : 'Login failed.'
      );
    } finally {
      setAdminLoading(false);
    }
  };

  // Admin logout.
  const handleAdminLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setAdminError(error.message);
      return;
    }

    setUser(null);
    setIsAdmin(false);
    setShowAdminPanel(false);
    setAdminMessage('');
    setAdminError('');
    setPassword('');
  };

  return {
    user,
    isAdmin,
    authChecking,
    email,
    password,
    setEmail,
    setPassword,
    handleAdminLogin,
    handleAdminLogout,
  };
}
