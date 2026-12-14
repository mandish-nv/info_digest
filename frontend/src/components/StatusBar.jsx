import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMe } from "../api/auth";
import useSession from "../hooks/useSession";
import { clearSession, updateUser } from "../utils/session";
import "../styles/StatusBar.css";

export default function StatusBar() {
  const { isLoggedIn, isAdmin, user } = useSession();
  const loggedInUser = isLoggedIn;
  const adminAccessFlag = isAdmin;
  const userName = user?.userName || "User";
  const navigate = useNavigate();

  // Refresh the stored user (e.g. admin access may have changed since login).
  useEffect(() => {
    if (!isLoggedIn) return;
    getMe()
      .then(updateUser)
      .catch((err) => console.error("Failed to refresh user:", err));
  }, [isLoggedIn]);

  const logOut = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className="status-bar">
      <h1>
        <Link to="/">InfoDigest</Link>
      </h1>

      <div className="status-bar-links">
        {adminAccessFlag && (
          <Link to="/adminPanel">Admin Panel</Link>
        )}
        {/* {loggedInUser && (
          <Link to="/profile">User Profile</Link>
        )} */}
      </div>

      <div className="status-bar-user-status">
        <div className="status-bar-logout-section" style={{ display: loggedInUser ? "flex" : "none" }}>
          <p>Welcome, <Link to="/profile" style={{color:"white"}}>{userName}</Link></p>
          <button onClick={logOut}>Log out</button>
        </div>

        <div className="status-bar-logout-section" style={{ display: loggedInUser ? "none" : "flex" }}>
          <p>Guest</p>
        </div>

        <div className="status-bar-auth-links" style={{ display: loggedInUser ? "none" : "flex"}}>
          <div><Link to={"/register"}>Register</Link></div>
          <div><Link to={"/login"}>Log in</Link></div>
        </div>
      </div>
    </div>
  );
}