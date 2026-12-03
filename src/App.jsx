
import { useState } from 'react';

import Login from './pages/Login';
import Register from './pages/Register';
import MainAdminDashboard from './pages/dashboards/MainAdminDashboard';

import { useAuth } from './contexts/useAuth';
import { logoutUser } from './services/authService';

function App() {
  const [page, setPage] = useState('login');

  const {
    currentUser,
    profile,
    loading,
    profileError,
  } = useAuth();

  if (loading) {
    return <p>Loading Campus Food Voice...</p>;
  }

  // Authenticated account
  if (currentUser) {

    if (profileError) {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <p>{profileError}</p>

          <button onClick={logoutUser}>
            Logout
          </button>
        </main>
      );
    }

    // Wait until the Firestore profile is available.
    if (!profile) {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <p>Loading your account profile...</p>

          <button onClick={logoutUser}>
            Logout
          </button>
        </main>
      );
    }

    // Main Administrator Dashboard
    if (profile.role === 'main') {
      return (
        <MainAdminDashboard
          currentUser={currentUser}
          onLogout={logoutUser}
        />
      );
    }

    // Temporary screen for Students and Hall Admins
    const roleNames = {
      student: 'Student',
      hall: 'Hall Administrator',
      main: 'Main Administrator',
    };

    return (
      <main>
        <h1>Campus Food Voice</h1>

        <h2>Account information</h2>

        <p>Email: {currentUser.email}</p>

        <p>
          Account type: {roleNames[profile.role] || 'Unknown'}
        </p>

        {profile.role === 'student' && (
          <p>Dining hall: {profile.assignedHall}</p>
        )}

        {profile.role === 'hall' && (
          <p>Managed hall: {profile.hallAccess}</p>
        )}

        <button onClick={logoutUser}>
          Logout
        </button>
      </main>
    );
  }

  // Registration page
  if (page === 'register') {
    return (
      <main>
        <Register />

        <button onClick={() => setPage('login')}>
          Already have an account? Login
        </button>
      </main>
    );
  }

  // Login page
  return (
    <main>
      <Login />

      <button onClick={() => setPage('register')}>
        Don't have an account? Register
      </button>
    </main>
  );
}

export default App;
