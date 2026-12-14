import { createBrowserRouter } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import RegisterPage from "./pages/RegisterPage";
import RegisterStatusPage from "./pages/RegisterStatusPage";
import LoginPage from "./pages/LoginPage";
import UserProfilePage from "./pages/UserProfilePage";
import AdminPanelPage from "./pages/admin/AdminPanelPage";
import ErrorPage from "./pages/ErrorPage";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";

const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/register-status", element: <RegisterStatusPage /> },
      {
        element: <GuestRoute />,
        children: [
          { path: "/register", element: <RegisterPage /> },
          { path: "/login", element: <LoginPage /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/profile", element: <UserProfilePage /> },
          { path: "/profile/:id", element: <UserProfilePage /> },
        ],
      },
      {
        element: <ProtectedRoute adminOnly />,
        children: [{ path: "/adminPanel", element: <AdminPanelPage /> }],
      },
    ],
  },
]);

export default router;
