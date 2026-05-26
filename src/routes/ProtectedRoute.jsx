import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import authService from '../services/authService';
import { getDashboardRoute } from '../utils/roleUtils';

/**
 * ProtectedRoute
 *
 * Usage:
 *   <ProtectedRoute allowedRoles={['HR', 'ADMIN']}>
 *     <SomePrivatePage />
 *   </ProtectedRoute>
 *
 * If `allowedRoles` is omitted, any authenticated user may access the route.
 */
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const location = useLocation();

  if (!authService.isAuthenticated()) {
    // Redirect to login, preserving the attempted URL
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const role = authService.getRole();
  const firstLogin = authService.getFirstLogin();

  if (firstLogin && location.pathname !== '/first-login') {
    return <Navigate to="/first-login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role?.toUpperCase())) {
    // Authenticated but unauthorised for this route — send to own dashboard
    return <Navigate to={getDashboardRoute(role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
