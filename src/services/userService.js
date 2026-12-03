
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase/config';
import { HALLS } from '../constants/halls';

// Create a student profile
export async function createUserProfile(user, profileData) {
  const assignedHall = profileData.assignedHall;

  if (!HALLS.includes(assignedHall)) {
    throw new Error('Invalid dining hall selected.');
  }

  const userRef = doc(db, 'users', user.uid);

  const profile = {
    uid: user.uid,
    name: profileData.fullName.trim(),
    studentNumber: profileData.studentNumber.trim(),
    email: user.email,
    assignedHall,
    role: 'student',
    lastSubmissionTime: null,
    createdAt: serverTimestamp(),
  };

  await setDoc(userRef, profile);

  return profile;
}



// Retrieve the profile and role of an authenticated account.
export async function getAccountProfile(uid) {
  // Check whether this account has a student profile.
  const userRef = doc(db, 'users', uid);
  const userSnapshot = await getDoc(userRef);

  if (userSnapshot.exists()) {
    return {
      ...userSnapshot.data(),
      role: 'student',
    };
  }

  // If no student profile exists, check administrators.
  const adminRef = doc(db, 'admins', uid);
  const adminSnapshot = await getDoc(adminRef);

  if (!adminSnapshot.exists()) {
    return null;
  }

  const adminData = adminSnapshot.data();

  // Main Administrator
  if (adminData.role === 'main') {
    return {
      ...adminData,
      role: 'main',
    };
  }

  // Hall Administrator
  if (adminData.role === 'hall') {
    // Support the old hallAcess spelling temporarily.
    const hallAccess =
      adminData.hallAccess ?? adminData.hallAcess;

    if (typeof hallAccess !== 'string' || !hallAccess.trim()) {
      throw new Error('Hall Admin account has no valid hall assignment.');
    }

    return {
      ...adminData,
      role: 'hall',
      hallAccess,
    };
  }

  throw new Error('This account has an unsupported administrator role.');
}
