import { Navigate, Outlet } from "react-router-dom";
import useSession from "../hooks/useSession";

/** Renders child routes only for logged-in users (and only admins when `adminOnly`). */
export default function ProtectedRoute({ adminOnly = false }) {
  const { isLoggedIn, isAdmin } = useSession();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
