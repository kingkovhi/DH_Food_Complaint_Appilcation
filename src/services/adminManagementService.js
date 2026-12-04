import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';

import { db } from '../firebase/config';

// Get all Hall Administrator accounts
export async function getHallAdmins() {
  const snapshot = await getDocs(collection(db, 'admins'));

  return snapshot.docs
    .map((document) => ({
      id: document.id,
      ...document.data(),
    }))
    .filter((admin) => admin.role === 'hall');
}

// Change the dining hall assigned to a Hall Administrator
export async function updateHallAdminAssignment(adminId, hallAccess) {
  const adminRef = doc(db, 'admins', adminId);

  await updateDoc(adminRef, {
    hallAccess,
  });
}

// Remove a Hall Administrator's application access
export async function removeHallAdminAccess(adminId) {
  const adminRef = doc(db, 'admins', adminId);

  await deleteDoc(adminRef);
}