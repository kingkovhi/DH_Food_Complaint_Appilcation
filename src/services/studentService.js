
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  writeBatch,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase/config';

// Submit new feedback
export async function createStudentSubmission(
  uid,
  assignedHall,
  type,
  title,
  description
) {
  if (!uid || !assignedHall) {
    throw new Error('Student account and dining hall are required.');
  }

  const batch = writeBatch(db);

  // Generate a new submission ID
  const submissionRef = doc(collection(db, 'submissions'));

  // Public feedback document
  batch.set(submissionRef, {
    id: submissionRef.id,
    hall: assignedHall,
    type,
    title: title.trim(),
    description: description.trim(),
    timestamp: serverTimestamp(),
    isSeen: false,
    isReviewed: false,
    adminResponse: '',
    isDeleted: false,
    deletedAt: null,
  });

  // Private ownership document
  const privateRef = doc(
    db,
    'submissionPrivate',
    submissionRef.id
  );

  batch.set(privateRef, {
    submissionId: submissionRef.id,
    ownerUid: uid,
    createdAt: serverTimestamp(),
  });

  // Both documents are created atomically
  await batch.commit();

  return submissionRef.id;
}

// Get active submissions for the student's dining hall
export async function getStudentFeed(assignedHall) {
  if (!assignedHall) {
    throw new Error('A dining hall assignment is required.');
  }

  const submissionsQuery = query(
    collection(db, 'submissions'),
    where('hall', '==', assignedHall),
    where('isDeleted', '==', false),
    orderBy('timestamp', 'desc')
  );

  const snapshot = await getDocs(submissionsQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// Get IDs of submissions belonging to the current student
export async function getMySubmissionIds(uid) {
  const ownershipQuery = query(
    collection(db, 'submissionPrivate'),
    where('ownerUid', '==', uid)
  );

  const snapshot = await getDocs(ownershipQuery);

  return snapshot.docs.map((document) => document.id);
}

// Soft-delete a student's own submission
export async function deleteStudentSubmission(submissionId) {
  const submissionRef = doc(db, 'submissions', submissionId);

  await updateDoc(submissionRef, {
    isDeleted: true,
    deletedAt: serverTimestamp(),
  });
}
