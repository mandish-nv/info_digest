import { Navigate, Outlet } from "react-router-dom";
import useSession from "../hooks/useSession";

/** Login/register pages: redirect home when already logged in. */
export default function GuestRoute() {
  const { isLoggedIn } = useSession();
  return isLoggedIn ? <Navigate to="/" replace /> : <Outlet />;
}
