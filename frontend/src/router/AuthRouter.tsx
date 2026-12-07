import { Routes, Route, Navigate, matchPath, useLocation } from 'react-router-dom';

import Login from '@/pages/Login';
import Setup from '@/pages/Setup';
import NotFound from '@/pages/NotFound';

import ForgetPassword from '@/pages/ForgetPassword';
import ResetPassword from '@/pages/ResetPassword';

import routes from './routes';

export default function AuthRouter() {
  const { pathname } = useLocation();
  const requiresLogin = routes.default.some(({ path }: { path: string }) =>
    path !== '*' && matchPath({ path, end: true }, pathname)
  );

  return (
    <Routes>
      <Route element={<Login />} path="/" />
      <Route element={<Login />} path="/login" />
      <Route element={<Setup />} path="/setup" />
      <Route element={<Navigate to="/login" replace />} path="/logout" />
      <Route element={<ForgetPassword />} path="/forgetpassword" />
      <Route element={<ResetPassword />} path="/resetpassword/:userId/:resetToken" />
      <Route path="*" element={requiresLogin ? <Navigate to="/login" replace /> : <NotFound />} />
    </Routes>
  );
}
