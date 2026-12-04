
import { useState } from 'react';

import Login from './pages/Login';
import Register from './pages/Register';

import MainAdminDashboard from './pages/dashboards/MainAdminDashboard';
import HallAdminDashboard from './pages/dashboards/HallAdminDashboard';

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

  // Authenticated users
  if (currentUser) {
    if (profileError) {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <p>{profileError}</p>
          <button onClick={logoutUser}>Logout</button>
        </main>
      );
    }

    if (!profile) {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <p>Loading your account profile...</p>
          <button onClick={logoutUser}>Logout</button>
        </main>
      );
    }

    // Main Administrator
    if (profile.role === 'main') {
      return (
        <MainAdminDashboard
          currentUser={currentUser}
          onLogout={logoutUser}
        />
      );
    }

    // Hall Administrator
    if (profile.role === 'hall') {
      return (
        <HallAdminDashboard
          currentUser={currentUser}
          profile={profile}
          onLogout={logoutUser}
        />
      );
    }

    // Student
    if (profile.role === 'student') {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <h2>Student Dashboard</h2>

          <p>Email: {currentUser.email}</p>
          <p>Dining hall: {profile.assignedHall}</p>

          <button onClick={logoutUser}>Logout</button>
        </main>
      );
    }

    return (
      <main>
        <h1>Campus Food Voice</h1>
        <p>Unknown account type.</p>
        <button onClick={logoutUser}>Logout</button>
      </main>
    );
  }

  // Registration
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

  // Login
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
