
import { useEffect, useState } from 'react';

import AuthContext from './AuthContext';
import { subscribeToAuthChanges } from '../services/authService';
import { getAccountProfile } from '../services/userService';

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);

  // Listen for Firebase Authentication changes.
  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  // Load the corresponding Firestore profile.
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!currentUser) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setProfileError(null);

      try {
        const accountProfile = await getAccountProfile(
          currentUser.uid
        );

        if (!active) return;

        setProfile(accountProfile);

        if (!accountProfile) {
          setProfileError(
            'No Campus Food Voice profile was found for this account.'
          );
        }
      } catch (error) {
        console.error('Profile loading failed:', error);

        if (!active) return;

        setProfile(null);
        setProfileError(
          'Unable to load your account profile. Please try again.'
        );
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [currentUser]);

  const value = {
    currentUser,
    profile,
    authLoading,
    profileLoading,
    profileError,
    loading: authLoading || profileLoading,
    isAuthenticated: currentUser !== null,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
