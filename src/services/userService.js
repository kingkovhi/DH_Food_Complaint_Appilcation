
import {
  doc,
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