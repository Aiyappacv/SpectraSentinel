import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface RoleRouteProps {
  permission?: string;
  role?: string;
}

export default function RoleRoute({ permission, role }: RoleRouteProps) {
  const { user, hasPermission, hasRole } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if ((permission && !hasPermission(permission)) || (role && !hasRole(role))) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
