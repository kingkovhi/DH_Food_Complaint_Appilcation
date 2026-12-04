
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  updateDoc,
} from 'firebase/firestore';

import { db } from '../firebase/config';

// Get submissions belonging to the administrator's assigned hall
export async function getHallSubmissions(hallAccess) {
  if (!hallAccess) {
    throw new Error('A dining hall assignment is required.');
  }

  const submissionsQuery = query(
    collection(db, 'submissions'),
    where('hall', '==', hallAccess),
    orderBy('timestamp', 'desc')
  );

  const snapshot = await getDocs(submissionsQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// Mark a submission as seen or unseen
export async function updateSubmissionSeen(submissionId, isSeen) {
  const submissionRef = doc(db, 'submissions', submissionId);

  await updateDoc(submissionRef, {
    isSeen,
  });
}

// Mark a submission as reviewed or not reviewed
export async function updateSubmissionReviewed(submissionId, isReviewed) {
  const submissionRef = doc(db, 'submissions', submissionId);

  await updateDoc(submissionRef, {
    isReviewed,
  });
}

// Add or update an administrative response
export async function updateSubmissionResponse(submissionId, adminResponse) {
  const submissionRef = doc(db, 'submissions', submissionId);

  await updateDoc(submissionRef, {
    adminResponse: adminResponse.trim(),
  });
}