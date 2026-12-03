
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  onAuthStateChanged,
} from 'firebase/auth';

import { auth } from '../firebase/config';

// Register a new user
// Register a new user
export function registerUser(email, password) {
  return createUserWithEmailAndPassword(auth, email, password);
}



// Log in an existing user
export function loginUser(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

// Log out the current user
export function logoutUser() {
  return signOut(auth);
}

// Send a password reset email
export function resetUserPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

// Resend email verification
export function resendVerificationEmail(user) {
  return sendEmailVerification(user);
}

// Listen for authentication state changes
export function subscribeToAuthChanges(callback) {
  return onAuthStateChanged(auth, callback);
}
