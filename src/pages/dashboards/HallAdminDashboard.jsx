
import { useEffect, useState } from 'react';

import {
  getHallSubmissions,
  updateSubmissionSeen,
  updateSubmissionReviewed,
  updateSubmissionResponse,
} from '../../services/submissionService';

function HallAdminDashboard({ currentUser, profile, onLogout }) {
  const [submissions, setSubmissions] = useState([]);
  const [responseDrafts, setResponseDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [responseSavingId, setResponseSavingId] = useState(null);

  // Load submissions for the administrator's assigned hall
  useEffect(() => {
    let active = true;

    async function loadSubmissions() {
      try {
        const result = await getHallSubmissions(profile.hallAccess);

        if (active) {
          setSubmissions(result);

          const drafts = {};

          result.forEach((submission) => {
            drafts[submission.id] = submission.adminResponse || '';
          });

          setResponseDrafts(drafts);
          setError('');
        }
      } catch (err) {
        console.error('Failed to load submissions:', err);

        if (active) {
          setError('Unable to load feedback for this dining hall.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSubmissions();

    return () => {
      active = false;
    };
  }, [profile.hallAccess]);

  // Change the response draft for a submission
  function handleResponseChange(submissionId, value) {
    setResponseDrafts((previous) => ({
      ...previous,
      [submissionId]: value,
    }));
  }

  // Mark a submission as seen or unseen
  async function handleSeenChange(submission) {
    try {
      setUpdatingId(submission.id);
      setError('');
      setMessage('');

      await updateSubmissionSeen(submission.id, !submission.isSeen);

      setSubmissions((previous) =>
        previous.map((item) =>
          item.id === submission.id
            ? { ...item, isSeen: !item.isSeen }
            : item
        )
      );
    } catch (err) {
      console.error('Failed to update seen status:', err);
      setError('Unable to update the submission status.');
    } finally {
      setUpdatingId(null);
    }
  }

  // Mark a submission as reviewed or not reviewed
  async function handleReviewedChange(submission) {
    try {
      setUpdatingId(submission.id);
      setError('');
      setMessage('');

      await updateSubmissionReviewed(
        submission.id,
        !submission.isReviewed
      );

      setSubmissions((previous) =>
        previous.map((item) =>
          item.id === submission.id
            ? { ...item, isReviewed: !item.isReviewed }
            : item
        )
      );
    } catch (err) {
      console.error('Failed to update review status:', err);
      setError('Unable to update the review status.');
    } finally {
      setUpdatingId(null);
    }
  }

  // Save an administrative response
  async function handleResponseSave(submission) {
    const response = (
      responseDrafts[submission.id] || ''
    ).trim();

    if (!response) {
      setError('Please enter a response before saving.');
      setMessage('');
      return;
    }

    try {
      setResponseSavingId(submission.id);
      setError('');
      setMessage('');

      await updateSubmissionResponse(submission.id, response);

      setSubmissions((previous) =>
        previous.map((item) =>
          item.id === submission.id
            ? { ...item, adminResponse: response }
            : item
        )
      );

      setResponseDrafts((previous) => ({
        ...previous,
        [submission.id]: response,
      }));

      setMessage(
        `Response saved for "${submission.title}".`
      );
    } catch (err) {
      console.error('Failed to save administrative response:', err);
      setError('Unable to save the response. Please check your permissions.');
    } finally {
      setResponseSavingId(null);
    }
  }

  return (
    <main>
      <header>
        <h1>Campus Food Voice</h1>
        <p>Hall Administrator Dashboard</p>
      </header>

      <section>
        <h2>Welcome</h2>

        <p>
          <strong>Administrator:</strong> {currentUser.email}
        </p>

        <p>
          <strong>Assigned dining hall:</strong> {profile.hallAccess}
        </p>
      </section>

      <hr />

      <section>
        <h2>Student Feedback</h2>

        <p>
          Review feedback submitted by students assigned to your dining hall.
        </p>

        {loading && <p>Loading submissions...</p>}

        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}

        {!loading && !error && submissions.length === 0 && (
          <p>No submissions have been received for this dining hall.</p>
        )}

        {!loading && submissions.length > 0 && (
          <div>
            {submissions.map((submission) => {
              const isBusy =
                updatingId === submission.id ||
                responseSavingId === submission.id;

              return (
                <article
                  key={submission.id}
                  style={{
                    border: '1px solid #ccc',
                    padding: '16px',
                    marginBottom: '16px',
                  }}
                >
                  <h3>{submission.title}</h3>

                  <p>
                    <strong>Type:</strong> {submission.type}
                  </p>

                  <p>
                    <strong>Dining hall:</strong> {submission.hall}
                  </p>

                  <p>{submission.description}</p>

                  <p>
                    <strong>Submitted:</strong>{' '}
                    {submission.timestamp?.toDate
                      ? submission.timestamp.toDate().toLocaleString()
                      : 'Date unavailable'}
                  </p>

                  <p>
                    <strong>Visibility:</strong>{' '}
                    {submission.isDeleted
                      ? 'Deleted by student'
                      : 'Active'}
                  </p>

                  <p>
                    <strong>Status:</strong>{' '}
                    {submission.isSeen ? 'Seen' : 'Not seen'}
                    {' | '}
                    {submission.isReviewed
                      ? 'Reviewed'
                      : 'Not reviewed'}
                  </p>

                  <button
                    onClick={() => handleSeenChange(submission)}
                    disabled={isBusy || submission.isDeleted}
                  >
                    {submission.isSeen
                      ? 'Mark as Unseen'
                      : 'Mark as Seen'}
                  </button>

                  {' '}

                  <button
                    onClick={() => handleReviewedChange(submission)}
                    disabled={isBusy || submission.isDeleted}
                  >
                    {submission.isReviewed
                      ? 'Mark as Not Reviewed'
                      : 'Mark as Reviewed'}
                  </button>

                  <hr />

                  <section>
                    <h4>Administrative Response</h4>

                    {submission.adminResponse ? (
                      <p>
                        <strong>Previously saved response:</strong>{' '}
                        {submission.adminResponse}
                      </p>
                    ) : (
                      <p>No response has been saved yet.</p>
                    )}

                    <label htmlFor={`response-${submission.id}`}>
                      Write or update your response
                    </label>

                    <br />

                    <textarea
                      id={`response-${submission.id}`}
                      rows={4}
                      value={responseDrafts[submission.id] || ''}
                      onChange={(event) =>
                        handleResponseChange(
                          submission.id,
                          event.target.value
                        )
                      }
                      placeholder="Write an official response to this feedback..."
                      disabled={isBusy || submission.isDeleted}
                    />

                    <br />

                    <button
                      onClick={() => handleResponseSave(submission)}
                      disabled={isBusy || submission.isDeleted}
                    >
                      {responseSavingId === submission.id
                        ? 'Saving Response...'
                        : submission.adminResponse
                          ? 'Update Response'
                          : 'Save Response'}
                    </button>
                  </section>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <hr />

      <button onClick={onLogout}>Logout</button>
    </main>
  );
}

export default HallAdminDashboard;
