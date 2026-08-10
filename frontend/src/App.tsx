import { Routes, Route } from 'react-router-dom';
import { ThemeContextProvider } from './context/ThemeContext';
import { AlertProvider } from './context/AlertContext';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Otp from './pages/Otp';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Users from './pages/Users';
import AuditLogs from './pages/AuditLogs';
import Unauthorized from './pages/Unauthorized';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';

export default function App() {
  return (
    <ThemeContextProvider>
      <AlertProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-otp" element={<Otp />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
                <Route element={<RoleRoute permission="VIEW_USERS" />}>
                  <Route path="/users" element={<Users />} />
                </Route>
                <Route element={<RoleRoute permission="VIEW_AUDIT_LOGS" />}>
                  <Route path="/audit" element={<AuditLogs />} />
                </Route>
                <Route element={<RoleRoute permission="VIEW_PROJECTS" />}>
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/projects/:projectId" element={<ProjectDetails />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Home />} />
          </Routes>
        </AuthProvider>
      </AlertProvider>
    </ThemeContextProvider>
  );
}
