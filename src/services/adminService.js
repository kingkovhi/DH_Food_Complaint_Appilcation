
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { firebaseConfig, auth, db } from '../firebase/config';

function generateTemporaryPassword() {
  const randomValues = new Uint8Array(32);
  crypto.getRandomValues(randomValues);

  return Array.from(randomValues)
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('') + 'Aa1!';
}

export async function createHallAdmin(email, hallAccess) {
  let secondaryApp;
  let secondaryUser;
  let profileCreated = false;

  try {
    secondaryApp = initializeApp(
      firebaseConfig,
      `hall-admin-creator-${crypto.randomUUID()}`
    );

    const secondaryAuth = getAuth(secondaryApp);

    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      generateTemporaryPassword()
    );

    secondaryUser = userCredential.user;

    await setDoc(doc(db, 'admins', secondaryUser.uid), {
      role: 'hall',
      hallAccess,
      email: secondaryUser.email,
      createdAt: serverTimestamp(),
    });

    profileCreated = true;

    // Email failure must not remove an otherwise valid account.
    let passwordResetEmailSent = true;

    try {
      await sendPasswordResetEmail(auth, email);
    } catch (emailError) {
      console.error('Password-reset email failed:', emailError);
      passwordResetEmailSent = false;
    }

    return {
      uid: secondaryUser.uid,
      email: secondaryUser.email,
      hallAccess,
      passwordResetEmailSent,
    };
  } catch (error) {
    // Only remove the Auth account if its Firestore profile
    // was not successfully created.
    if (secondaryUser && !profileCreated) {
      try {
        await deleteUser(secondaryUser);
      } catch (cleanupError) {
        console.error('Unable to clean up the new Auth account:', cleanupError);
      }
    }

    throw error;
  } finally {
    if (secondaryApp) {
      try {
        await deleteApp(secondaryApp);
      } catch (cleanupError) {
        console.error('Unable to close secondary Firebase app:', cleanupError);
      }
    }
  }
}
