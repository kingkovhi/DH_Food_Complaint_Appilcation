
import { useEffect, useState } from 'react';

import {
  createStudentSubmission,
  getStudentFeed,
  getMySubmissionIds,
  deleteStudentSubmission,
} from '../../services/studentService';

function StudentDashboard({ currentUser, profile, onLogout }) {
  const [submissions, setSubmissions] = useState([]);
  const [mySubmissionIds, setMySubmissionIds] = useState([]);

  const [type, setType] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Load feedback for the student's assigned dining hall
  useEffect(() => {
    let active = true;

    async function loadStudentData() {
      try {
        const [feed, submissionIds] = await Promise.all([
          getStudentFeed(profile.assignedHall),
          getMySubmissionIds(currentUser.uid),
        ]);

        if (!active) return;

        setSubmissions(feed);
        setMySubmissionIds(submissionIds);
        setError('');
      } catch (err) {
        console.error('Failed to load student feedback:', err);

        if (active) {
          setError('Unable to load student feedback. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStudentData();

    return () => {
      active = false;
    };
  }, [profile.assignedHall, currentUser.uid]);

  // Submit new feedback
  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    if (!type.trim() || !title.trim() || !description.trim()) {
      setError('Please complete all feedback fields.');
      return;
    }

    try {
      setSubmitting(true);

      await createStudentSubmission(
        currentUser.uid,
        profile.assignedHall,
        type.trim(),
        title.trim(),
        description.trim()
      );

      setType('');
      setTitle('');
      setDescription('');

      setMessage('Your feedback has been submitted successfully.');

      // Refresh the feedback feed after successful submission
      try {
        const [feed, submissionIds] = await Promise.all([
          getStudentFeed(profile.assignedHall),
          getMySubmissionIds(currentUser.uid),
        ]);

        setSubmissions(feed);
        setMySubmissionIds(submissionIds);
      } catch (refreshError) {
        console.error('Feedback submitted, but refresh failed:', refreshError);

        setMessage(
          'Your feedback was submitted, but the feed could not be refreshed.'
        );
      }
    } catch (err) {
      console.error('Failed to submit feedback:', err);
      setError('Unable to submit your feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // Soft-delete one of the student's own submissions
  async function handleDelete(submission) {
    const confirmed = window.confirm(
      'Are you sure you want to remove this submission from your feed?'
    );

    if (!confirmed) return;

    try {
      setDeletingId(submission.id);
      setError('');
      setMessage('');

      await deleteStudentSubmission(submission.id);

      // Remove it from the active feed without permanently deleting it
      setSubmissions((previous) =>
        previous.filter((item) => item.id !== submission.id)
      );

      setMessage('Your submission has been removed from the feed.');
    } catch (err) {
      console.error('Failed to delete submission:', err);
      setError('Unable to remove your submission. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main>
      <header>
  <h1>Campus Food Voice</h1>
  <p>Student Dashboard</p>

  <button onClick={onLogout}>
    Logout
  </button>
</header>

      <section>
        <h2>Welcome, {profile.name}</h2>

        <p>
          <strong>Account:</strong> {currentUser.email}
        </p>

        <p>
          <strong>Dining hall:</strong> {profile.assignedHall}
        </p>
      </section>

      <hr />

      <section>
        <h2>Submit Feedback</h2>

        <p>
          Share your experience and help improve your dining hall.
        </p>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="feedback-type">
              Feedback type
            </label>

            <br />

            <input
              id="feedback-type"
              type="text"
              value={type}
              onChange={(event) => setType(event.target.value)}
              placeholder="e.g. Food quality"
              required
              disabled={submitting}
            />
          </div>

          <div>
            <label htmlFor="feedback-title">
              Title
            </label>

            <br />

            <input
              id="feedback-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Give your feedback a title"
              required
              disabled={submitting}
            />
          </div>

          <div>
            <label htmlFor="feedback-description">
              Description
            </label>

            <br />

            <textarea
              id="feedback-description"
              rows={5}
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Describe your experience..."
              required
              disabled={submitting}
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </section>

      <hr />

      <section>
        <h2>Dining Hall Feedback</h2>

        <p>
          View feedback submitted by students assigned to your dining hall.
        </p>

        {loading && <p>Loading feedback...</p>}

        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}

        {!loading && !error && submissions.length === 0 && (
          <p>No active feedback has been submitted yet.</p>
        )}

        {!loading && submissions.length > 0 && (
          <div>
            {submissions.map((submission) => {
              const isMine = mySubmissionIds.includes(submission.id);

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

                  {isMine && (
                    <p><strong>Your submission</strong></p>
                  )}

                  <p>
                    <strong>Type:</strong> {submission.type}
                  </p>

                  <p>{submission.description}</p>

                  <p>
                    <strong>Submitted:</strong>{' '}
                    {submission.timestamp?.toDate
                      ? submission.timestamp.toDate().toLocaleString()
                      : 'Date unavailable'}
                  </p>

                  {submission.adminResponse && (
                    <section>
                      <h4>Administrator Response</h4>
                      <p>{submission.adminResponse}</p>
                    </section>
                  )}

                  {isMine && (
                    <button
                      onClick={() => handleDelete(submission)}
                      disabled={deletingId === submission.id}
                    >
                      {deletingId === submission.id
                        ? 'Removing...'
                        : 'Delete My Submission'}
                    </button>
                  )}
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

export default StudentDashboard;
