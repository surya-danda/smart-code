import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Editor from './pages/Editor';
import Dashboard from './pages/Dashboard';
import RepoScanner from './pages/RepoScanner';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      {user && <Navbar />}
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={user ? <Navigate to="/editor" replace /> : <Login />} />
        <Route path="/signup" element={user ? <Navigate to="/editor" replace /> : <Signup />} />

        {/* Protected Routes */}
        <Route path="/editor" element={<ProtectedRoute><Editor /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/repo-scanner" element={<ProtectedRoute><RepoScanner /></ProtectedRoute>} />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to={user ? '/editor' : '/login'} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
