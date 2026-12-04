
import { useEffect, useState } from 'react';

import { HALLS } from '../../constants/halls';
import {
  getHallAdmins,
  updateHallAdminAssignment,
  removeHallAdminAccess,
} from '../../services/adminManagementService';

function HallAdminList() {
  const [admins, setAdmins] = useState([]);
  const [selectedHalls, setSelectedHalls] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAdmins() {
      try {
        const result = await getHallAdmins();

        if (!active) return;

        setAdmins(result);

        const assignments = {};

        result.forEach((admin) => {
          assignments[admin.id] = admin.hallAccess;
        });

        setSelectedHalls(assignments);
        setError('');
      } catch (err) {
        console.error('Failed to load Hall Administrators:', err);

        if (active) {
          setError('Unable to load Hall Administrators.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAdmins();

    return () => {
      active = false;
    };
  }, []);

  function handleHallChange(adminId, hall) {
    setSelectedHalls((previous) => ({
      ...previous,
      [adminId]: hall,
    }));
  }

  async function handleSave(admin) {
    const newHall = selectedHalls[admin.id];

    if (!newHall || newHall === admin.hallAccess) return;

    try {
      setSavingId(admin.id);
      setError('');
      setMessage('');

      await updateHallAdminAssignment(admin.id, newHall);

      setAdmins((previous) =>
        previous.map((item) =>
          item.id === admin.id
            ? { ...item, hallAccess: newHall }
            : item
        )
      );

      setMessage(`Hall assignment updated for ${admin.email}.`);
    } catch (err) {
      console.error('Failed to update hall assignment:', err);
      setError('Unable to update the hall assignment. Please check your permissions.');
    } finally {
      setSavingId(null);
    }
  }

  async function handleRemove(admin) {
    const confirmed = window.confirm(
      `Are you sure you want to remove administrator access for ${admin.email}?`
    );

    if (!confirmed) return;

    try {
      setRemovingId(admin.id);
      setError('');
      setMessage('');

      await removeHallAdminAccess(admin.id);

      setAdmins((previous) =>
        previous.filter((item) => item.id !== admin.id)
      );

      setMessage(`Administrator access removed for ${admin.email}.`);
    } catch (err) {
      console.error('Failed to remove Hall Administrator:', err);
      setError('Unable to remove administrator access. Please check your permissions.');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section>
      <h2>Hall Administrators</h2>

      <p>View and manage administrator hall assignments and access.</p>

      {loading && <p>Loading administrators...</p>}

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      {!loading && !error && admins.length === 0 && (
        <p>No Hall Administrators have been registered yet.</p>
      )}

      {!loading && admins.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Assigned dining hall</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {admins.map((admin) => (
              <tr key={admin.id}>
                <td>{admin.email}</td>

                <td>
                  <select
                    value={selectedHalls[admin.id] || ''}
                    onChange={(event) =>
                      handleHallChange(admin.id, event.target.value)
                    }
                    disabled={savingId === admin.id || removingId === admin.id}
                  >
                    {HALLS.map((hall) => (
                      <option key={hall} value={hall}>
                        {hall}
                      </option>
                    ))}
                  </select>
                </td>

                <td>
                  <button
                    onClick={() => handleSave(admin)}
                    disabled={
                      savingId === admin.id ||
                      removingId === admin.id ||
                      selectedHalls[admin.id] === admin.hallAccess
                    }
                  >
                    {savingId === admin.id ? 'Saving...' : 'Save'}
                  </button>

                  {' '}

                  <button
                    onClick={() => handleRemove(admin)}
                    disabled={savingId === admin.id || removingId === admin.id}
                  >
                    {removingId === admin.id ? 'Removing...' : 'Remove Access'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default HallAdminList;