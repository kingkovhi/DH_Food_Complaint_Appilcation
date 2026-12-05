
import { test, describe, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';

// ==========================================
// CONFIGURATION
// ==========================================

const PROJECT_ID = 'dh-application';

const SK_HALL = 'Solomon Kalushi Mahlangu Hall';
const NM_HALL = 'Nelson Mandela Hall';

const currentDirectory = path.dirname(
  fileURLToPath(import.meta.url)
);

let testEnv;

let studentDb;
let peerStudentDb;
let hallAdminDb;
let mainAdminDb;
let unauthenticatedDb;
let unverifiedStudentDb;

// ==========================================
// TEST SETUP
// ==========================================

before(async () => {
  const rules = await readFile(
    path.join(currentDirectory, '..', 'firestore.rules'),
    'utf8'
  );

  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules,
    },
  });
});

function createStudentProfile(uid, hall) {
  return {
    uid,
    name: 'Test Student',
    email: `${uid}@example.com`,
    studentNumber: 'G2600001',
    assignedHall: hall,
    role: 'student',
    lastSubmissionTime: null,
    createdAt: new Date(),
  };
}

function createSubmission(id, hall, isDeleted = false) {
  const date = new Date('2026-01-01T12:00:00Z');

  return {
    id,
    hall,
    type: 'Concern',
    title: 'Food quality',
    description: 'Test feedback',
    timestamp: date,
    isSeen: false,
    isReviewed: false,
    adminResponse: '',
    isDeleted,
    deletedAt: isDeleted ? date : null,
  };
}

async function seedTestData() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const batch = writeBatch(db);

    // Student profiles
    batch.set(
      doc(db, 'users', 'student-sk'),
      createStudentProfile('student-sk', SK_HALL)
    );

    batch.set(
      doc(db, 'users', 'student-peer'),
      createStudentProfile('student-peer', SK_HALL)
    );

    batch.set(
      doc(db, 'users', 'student-nm'),
      createStudentProfile('student-nm', NM_HALL)
    );

    // Administrator profiles
    batch.set(doc(db, 'admins', 'main-admin'), {
      role: 'main',
    });

    batch.set(doc(db, 'admins', 'hall-admin-sk'), {
      role: 'hall',
      hallAccess: SK_HALL,
      email: 'halladminsk@example.com',
      createdAt: new Date(),
    });

    // Existing legacy spelling
    batch.set(doc(db, 'admins', 'hall-admin-nm'), {
      role: 'hall',
      hallAcess: NM_HALL,
    });

    // Public submissions
    batch.set(
      doc(db, 'submissions', 'sk-1'),
      createSubmission('sk-1', SK_HALL)
    );

    batch.set(
      doc(db, 'submissions', 'sk-deleted'),
      createSubmission('sk-deleted', SK_HALL, true)
    );

    batch.set(
      doc(db, 'submissions', 'nm-1'),
      createSubmission('nm-1', NM_HALL)
    );

    // Legacy submission containing identifying fields.
    // Students must not be able to read this record.
    batch.set(doc(db, 'submissions', 'sk-legacy'), {
      id: 'sk-legacy',
      hall: SK_HALL,
      type: 'Concern',
      title: 'Legacy food complaint',
      description: 'Historical feedback from the old application.',
      timestamp: new Date('2026-01-01T12:00:00Z'),
      isSeen: false,
      isReviewed: false,
      adminResponse: '',
      userId: 'student-sk',
      userDisplayName: 'Test Student',
    });

    // Private ownership records
    batch.set(doc(db, 'submissionPrivate', 'sk-1'), {
      submissionId: 'sk-1',
      ownerUid: 'student-sk',
      createdAt: new Date(),
    });

    batch.set(doc(db, 'submissionPrivate', 'sk-deleted'), {
      submissionId: 'sk-deleted',
      ownerUid: 'student-sk',
      createdAt: new Date(),
    });

    batch.set(doc(db, 'submissionPrivate', 'nm-1'), {
      submissionId: 'nm-1',
      ownerUid: 'student-nm',
      createdAt: new Date(),
    });

    await batch.commit();
  });
}

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedTestData();

  // Student accounts
  studentDb = testEnv.authenticatedContext('student-sk', {
  email_verified: true,
}).firestore();

peerStudentDb = testEnv.authenticatedContext('student-peer', {
  email_verified: true,
}).firestore();

unverifiedStudentDb = testEnv.authenticatedContext('student-sk', {
  email_verified: false,
}).firestore();

  // Administrator accounts
  hallAdminDb = testEnv
    .authenticatedContext('hall-admin-sk')
    .firestore();

  mainAdminDb = testEnv
    .authenticatedContext('main-admin')
    .firestore();

  unauthenticatedDb = testEnv
    .unauthenticatedContext()
    .firestore();
});

after(async () => {
  await testEnv.cleanup();
});

// ==========================================
// STUDENT ACCESS TESTS
// ==========================================

test('Student can read submissions from their own hall', async () => {
  await assertSucceeds(
    getDoc(doc(studentDb, 'submissions', 'sk-1'))
  );
});

test('Student cannot read submissions from another hall', async () => {
  await assertFails(
    getDoc(doc(studentDb, 'submissions', 'nm-1'))
  );
});

test('Student cannot read soft-deleted submissions', async () => {
  await assertFails(
    getDoc(doc(studentDb, 'submissions', 'sk-deleted'))
  );
});

test('Student hall feed query must include the hall and deletion filters', async () => {
  const feedQuery = query(
    collection(studentDb, 'submissions'),
    where('hall', '==', SK_HALL),
    where('isDeleted', '==', false)
  );

  const result = await assertSucceeds(
    getDocs(feedQuery)
  );

  assert.equal(result.size, 1);

  // An unrestricted query must be rejected.
  await assertFails(
    getDocs(collection(studentDb, 'submissions'))
  );
});

test('Student cannot read legacy submissions containing identity fields', async () => {
  await assertFails(
    getDoc(doc(studentDb, 'submissions', 'sk-legacy'))
  );
});

test('Hall Admin can still read legacy submissions for record keeping', async () => {
  await assertSucceeds(
    getDoc(doc(hallAdminDb, 'submissions', 'sk-legacy'))
  );
});

// ==========================================
// PROFILE AND PRIVACY TESTS
// ==========================================

test('Student can read their own profile', async () => {
  await assertSucceeds(
    getDoc(doc(studentDb, 'users', 'student-sk'))
  );
});

test('Student cannot read another student profile', async () => {
  await assertFails(
    getDoc(doc(studentDb, 'users', 'student-peer'))
  );
});

test('Student can read their own private ownership record', async () => {
  await assertSucceeds(
    getDoc(doc(studentDb, 'submissionPrivate', 'sk-1'))
  );
});

test('Student cannot read another students private ownership record', async () => {
  await assertFails(
    getDoc(doc(peerStudentDb, 'submissionPrivate', 'sk-1'))
  );
});

test('Student can view another students public feedback without seeing their identity', async () => {
  const result = await assertSucceeds(
    getDoc(doc(peerStudentDb, 'submissions', 'sk-1'))
  );

  const submission = result.data();

  assert.equal(submission.title, 'Food quality');
  assert.equal('userId' in submission, false);
  assert.equal('userDisplayName' in submission, false);

  await assertFails(
    getDoc(doc(peerStudentDb, 'submissionPrivate', 'sk-1'))
  );
});

// ==========================================
// STUDENT SUBMISSION CONTROL
// ==========================================

test('Student cannot edit an existing submission', async () => {
  await assertFails(
    updateDoc(doc(studentDb, 'submissions', 'sk-1'), {
      title: 'Changed title',
    })
  );
});

test('Student cannot permanently delete a submission', async () => {
  await assertFails(
    deleteDoc(doc(studentDb, 'submissions', 'sk-1'))
  );
});

test('Student can soft-delete their own submission', async () => {
  await assertSucceeds(
    updateDoc(doc(studentDb, 'submissions', 'sk-1'), {
      isDeleted: true,
      deletedAt: serverTimestamp(),
    })
  );

  // The student should no longer see it.
  await assertFails(
    getDoc(doc(studentDb, 'submissions', 'sk-1'))
  );

  // The Hall Admin should still see the record.
  await assertSucceeds(
    getDoc(doc(hallAdminDb, 'submissions', 'sk-1'))
  );
});

test('Student cannot soft-delete another students submission', async () => {
  await assertFails(
    updateDoc(doc(peerStudentDb, 'submissions', 'sk-1'), {
      isDeleted: true,
      deletedAt: serverTimestamp(),
    })
  );
});

// ==========================================
// ADMINISTRATOR PERMISSION TESTS
// ==========================================

test('Hall Admin can update submissions in their assigned hall', async () => {
  await assertSucceeds(
    updateDoc(doc(hallAdminDb, 'submissions', 'sk-1'), {
      isSeen: true,
      isReviewed: true,
      adminResponse: 'Thank you for your feedback.',
    })
  );
});

test('Hall Admin cannot update submissions from another hall', async () => {
  await assertFails(
    updateDoc(doc(hallAdminDb, 'submissions', 'nm-1'), {
      isSeen: true,
    })
  );
});

test('Main Admin can update submissions from any hall', async () => {
  await assertSucceeds(
    updateDoc(doc(mainAdminDb, 'submissions', 'nm-1'), {
      isSeen: true,
      isReviewed: true,
      adminResponse: 'Under investigation.',
    })
  );
});

test('Hall Admin can read private records in their assigned hall', async () => {
  await assertSucceeds(
    getDoc(doc(hallAdminDb, 'submissionPrivate', 'sk-1'))
  );

  await assertFails(
    getDoc(doc(hallAdminDb, 'submissionPrivate', 'nm-1'))
  );
});

// ==========================================
// HALL ADMIN ACCOUNT SECURITY TESTS
// ==========================================

test('Main Admin can create a valid Hall Admin profile', async () => {
  await assertSucceeds(
    setDoc(doc(mainAdminDb, 'admins', 'new-hall-admin'), {
      role: 'hall',
      hallAccess: SK_HALL,
      email: 'newadmin@example.com',
      createdAt: serverTimestamp(),
    })
  );
});

test('Main Admin cannot create another Main Admin', async () => {
  await assertFails(
    setDoc(doc(mainAdminDb, 'admins', 'second-main-admin'), {
      role: 'main',
    })
  );
});

test('Main Admin cannot assign an invalid dining hall', async () => {
  await assertFails(
    setDoc(doc(mainAdminDb, 'admins', 'invalid-hall-admin'), {
      role: 'hall',
      hallAccess: 'Invalid Dining Hall',
      email: 'invalid@example.com',
      createdAt: serverTimestamp(),
    })
  );
});

test('Student cannot create a Hall Admin profile', async () => {
  await assertFails(
    setDoc(doc(studentDb, 'admins', 'fake-hall-admin'), {
      role: 'hall',
      hallAccess: SK_HALL,
      email: 'fakeadmin@example.com',
      createdAt: serverTimestamp(),
    })
  );
});

test('Hall Admin cannot create another administrator', async () => {
  await assertFails(
    setDoc(doc(hallAdminDb, 'admins', 'another-admin'), {
      role: 'hall',
      hallAccess: SK_HALL,
      email: 'anotheradmin@example.com',
      createdAt: serverTimestamp(),
    })
  );
});

test('Main Admin can update an existing Hall Admin profile', async () => {
  await assertSucceeds(
    updateDoc(doc(mainAdminDb, 'admins', 'hall-admin-sk'), {
      hallAccess: NM_HALL,
    })
  );
});

test('Main Admin can delete a Hall Admin profile', async () => {
  await assertSucceeds(
    deleteDoc(doc(mainAdminDb, 'admins', 'hall-admin-sk'))
  );
});

test('Main Admin cannot delete their own administrator profile', async () => {
  await assertFails(
    deleteDoc(doc(mainAdminDb, 'admins', 'main-admin'))
  );
});

// ==========================================
// REGISTRATION TESTS
// ==========================================

test('New student can create a valid student profile', async () => {
  const newStudentDb = testEnv
    .authenticatedContext('new-student', {
      email: 'newstudent@example.com',
    })
    .firestore();

  await assertSucceeds(
    setDoc(doc(newStudentDb, 'users', 'new-student'), {
      uid: 'new-student',
      name: 'New Student',
      email: 'newstudent@example.com',
      studentNumber: 'G2699999',
      assignedHall: SK_HALL,
      role: 'student',
      lastSubmissionTime: null,
      createdAt: serverTimestamp(),
    })
  );
});

test('Student cannot register with an administrator role', async () => {
  const attackerDb = testEnv
    .authenticatedContext('attacker', {
      email: 'attacker@example.com',
    })
    .firestore();

  await assertFails(
    setDoc(doc(attackerDb, 'users', 'attacker'), {
      uid: 'attacker',
      name: 'Attacker',
      email: 'attacker@example.com',
      studentNumber: 'G2600000',
      assignedHall: SK_HALL,
      role: 'main',
      lastSubmissionTime: null,
      createdAt: serverTimestamp(),
    })
  );
});

// ==========================================
// ATOMIC SUBMISSION CREATION
// ==========================================

test('Student can create public and private records together', async () => {
  const batch = writeBatch(studentDb);

  batch.set(doc(studentDb, 'submissions', 'new-submission'), {
    id: 'new-submission',
    hall: SK_HALL,
    type: 'Concern',
    title: 'Food temperature',
    description: 'The food was cold.',
    timestamp: serverTimestamp(),
    isSeen: false,
    isReviewed: false,
    adminResponse: '',
    isDeleted: false,
    deletedAt: null,
  });

  batch.set(
    doc(studentDb, 'submissionPrivate', 'new-submission'),
    {
      submissionId: 'new-submission',
      ownerUid: 'student-sk',
      createdAt: serverTimestamp(),
    }
  );

  await assertSucceeds(batch.commit());
});

test('Student cannot include identifying information in public submissions', async () => {
  const batch = writeBatch(studentDb);

  batch.set(doc(studentDb, 'submissions', 'identity-attempt'), {
    id: 'identity-attempt',
    hall: SK_HALL,
    type: 'Concern',
    title: 'Test complaint',
    description: 'Testing privacy protection.',
    timestamp: serverTimestamp(),
    isSeen: false,
    isReviewed: false,
    adminResponse: '',
    isDeleted: false,
    deletedAt: null,
    userId: 'student-sk',
    userDisplayName: 'Test Student',
  });

  batch.set(
    doc(studentDb, 'submissionPrivate', 'identity-attempt'),
    {
      submissionId: 'identity-attempt',
      ownerUid: 'student-sk',
      createdAt: serverTimestamp(),
    }
  );

  await assertFails(batch.commit());
});


// ==========================================
// ADDITIONAL SECURITY TESTS
// ==========================================

test('Hall Admin cannot read private records from another hall', async () => {
  await assertFails(
    getDoc(doc(hallAdminDb, 'submissionPrivate', 'nm-1'))
  );
});

test('Hall Admin cannot change original feedback content', async () => {
  await assertFails(
    updateDoc(doc(hallAdminDb, 'submissions', 'sk-1'), {
      title: 'Altered feedback title',
    })
  );

  await assertFails(
    updateDoc(doc(hallAdminDb, 'submissions', 'sk-1'), {
      description: 'Altered feedback description',
    })
  );

  await assertFails(
    updateDoc(doc(hallAdminDb, 'submissions', 'sk-1'), {
      hall: NM_HALL,
    })
  );
});

test('Hall Admin cannot permanently delete a submission', async () => {
  await assertFails(
    deleteDoc(doc(hallAdminDb, 'submissions', 'sk-1'))
  );
});

test('Main Admin cannot permanently delete a submission', async () => {
  await assertFails(
    deleteDoc(doc(mainAdminDb, 'submissions', 'sk-1'))
  );
});

test('Student cannot modify their protected profile', async () => {
  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-sk'), {
      assignedHall: NM_HALL,
    })
  );

  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-sk'), {
      role: 'main',
    })
  );

  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-sk'), {
      studentNumber: 'G2699999',
    })
  );
});

test('Student cannot change administrative moderation fields', async () => {
  await assertFails(
    updateDoc(doc(studentDb, 'submissions', 'sk-1'), {
      isSeen: true,
    })
  );

  await assertFails(
    updateDoc(doc(studentDb, 'submissions', 'sk-1'), {
      isReviewed: true,
    })
  );

  await assertFails(
    updateDoc(doc(studentDb, 'submissions', 'sk-1'), {
      adminResponse: 'Fake administrator response',
    })
  );
});

test('Student cannot forge another students ownership record', async () => {
  const batch = writeBatch(studentDb);

  batch.set(doc(studentDb, 'submissions', 'forged-owner'), {
    id: 'forged-owner',
    hall: SK_HALL,
    type: 'Concern',
    title: 'Test submission',
    description: 'Testing ownership protection.',
    timestamp: serverTimestamp(),
    isSeen: false,
    isReviewed: false,
    adminResponse: '',
    isDeleted: false,
    deletedAt: null,
  });

  batch.set(
    doc(studentDb, 'submissionPrivate', 'forged-owner'),
    {
      submissionId: 'forged-owner',
      ownerUid: 'student-peer',
      createdAt: serverTimestamp(),
    }
  );

  await assertFails(batch.commit());
});

test('Student cannot submit feedback to another dining hall', async () => {
  const batch = writeBatch(studentDb);

  batch.set(doc(studentDb, 'submissions', 'wrong-hall'), {
    id: 'wrong-hall',
    hall: NM_HALL,
    type: 'Concern',
    title: 'Wrong hall submission',
    description: 'Testing dining hall restrictions.',
    timestamp: serverTimestamp(),
    isSeen: false,
    isReviewed: false,
    adminResponse: '',
    isDeleted: false,
    deletedAt: null,
  });

  batch.set(
    doc(studentDb, 'submissionPrivate', 'wrong-hall'),
    {
      submissionId: 'wrong-hall',
      ownerUid: 'student-sk',
      createdAt: serverTimestamp(),
    }
  );

  await assertFails(batch.commit());
});



test('Student cannot claim an existing public submission without an ownership record', async () => {
  // Create an orphaned public submission using
  // the rules-disabled test environment.
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();

    await setDoc(
      doc(db, 'submissions', 'orphan-submission'),
      createSubmission('orphan-submission', SK_HALL)
    );
  });

  // A student must not be allowed to claim it.
  await assertFails(
    setDoc(
      doc(studentDb, 'submissionPrivate', 'orphan-submission'),
      {
        submissionId: 'orphan-submission',
        ownerUid: 'student-sk',
        createdAt: serverTimestamp(),
      }
    )
  );
});


test('Hall Admin cannot read another administrator profile', async () => {
  await assertFails(
    getDoc(doc(hallAdminDb, 'admins', 'main-admin'))
  );

  await assertFails(
    getDoc(doc(hallAdminDb, 'admins', 'hall-admin-nm'))
  );
});

test('Hall Admin cannot change their own hall assignment', async () => {
  await assertFails(
    updateDoc(doc(hallAdminDb, 'admins', 'hall-admin-sk'), {
      hallAccess: NM_HALL,
    })
  );
});

test('Hall Admin cannot promote themselves to Main Admin', async () => {
  await assertFails(
    updateDoc(doc(hallAdminDb, 'admins', 'hall-admin-sk'), {
      role: 'main',
    })
  );
});

test('Hall Admin cannot delete their own administrator profile', async () => {
  await assertFails(
    deleteDoc(doc(hallAdminDb, 'admins', 'hall-admin-sk'))
  );
});

test('Main Admin cannot promote a Hall Admin to Main Admin', async () => {
  await assertFails(
    updateDoc(doc(mainAdminDb, 'admins', 'hall-admin-sk'), {
      role: 'main',
    })
  );
});

test('Main Admin cannot change protected Hall Admin account details', async () => {
  await assertFails(
    updateDoc(doc(mainAdminDb, 'admins', 'hall-admin-sk'), {
      email: 'changed@example.com',
    })
  );

  await assertFails(
    updateDoc(doc(mainAdminDb, 'admins', 'hall-admin-sk'), {
      createdAt: serverTimestamp(),
    })
  );
});

test('Main Admin cannot modify their own administrator profile', async () => {
  await assertFails(
    updateDoc(doc(mainAdminDb, 'admins', 'main-admin'), {
      role: 'hall',
    })
  );
});


// ==========================================
// AUTHENTICATION TEST
// ==========================================

test('Unauthenticated user cannot read submissions', async () => {
  await assertFails(
    getDoc(doc(unauthenticatedDb, 'submissions', 'sk-1'))
  );
});





describe('Email verification security', () => {
  const SK_HALL = 'Solomon Kalushi Mahlangu Hall';

  test('unverified students can still read their own profile', async () => {
    await assertSucceeds(
      getDoc(doc(unverifiedStudentDb, 'users/student-sk'))
    );
  });

  test('unverified students cannot read public submissions', async () => {
    await assertFails(
      getDoc(doc(unverifiedStudentDb, 'submissions/sk-1'))
    );
  });

  test('unverified students cannot query the hall feed', async () => {
    await assertFails(
      getDocs(
        query(
          collection(unverifiedStudentDb, 'submissions'),
          where('hall', '==', SK_HALL),
          where('isDeleted', '==', false)
        )
      )
    );
  });

  test('unverified students cannot read private ownership records', async () => {
    await assertFails(
      getDoc(
        doc(unverifiedStudentDb, 'submissionPrivate/sk-1')
      )
    );
  });

  test('unverified students cannot create submissions', async () => {
    const batch = writeBatch(unverifiedStudentDb);

    batch.set(doc(unverifiedStudentDb, 'submissions/unverified-test'), {
      hall: SK_HALL,
      type: 'Food quality',
      description: 'Testing unverified submission access',
      createdAt: serverTimestamp(),
      isDeleted: false,
      deletedAt: null,
    });

    batch.set(
      doc(unverifiedStudentDb, 'submissionPrivate/unverified-test'),
      {
        submissionId: 'unverified-test',
        ownerUid: 'student-sk',
        createdAt: serverTimestamp(),
      }
    );

    await assertFails(batch.commit());
  });

  test('unverified students cannot soft-delete submissions', async () => {
    await assertFails(
      updateDoc(
        doc(unverifiedStudentDb, 'submissions/sk-1'),
        {
          isDeleted: true,
          deletedAt: serverTimestamp(),
        }
      )
    );
  });

  test('administrators can still access submissions without verified email claims', async () => {
    await assertSucceeds(
      getDoc(doc(hallAdminDb, 'submissions/sk-1'))
    );

    await assertSucceeds(
      getDoc(doc(mainAdminDb, 'users/student-sk'))
    );
  });
});
