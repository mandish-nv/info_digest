import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login as loginRequest } from "../api/auth";
import { saveSession } from "../utils/session";
import "../styles/Login.css";
import StatusBar from "../components/StatusBar";
import Footer from "../components/Footer";

export default function LoginPage() {
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loginInfo, setLoginInfo] = useState({ userName: "", password: "" });
  // "Remember me" is on by default (the checkbox below is currently hidden),
  // matching the previous behaviour of staying logged in across browser restarts.
  // eslint-disable-next-line no-unused-vars -- setCheck is used by the hidden checkbox
  const [check, setCheck] = useState(true);
  const navigate = useNavigate();

  const handleChange = (event, name) => {
    setLoginInfo({ ...loginInfo, [name]: event.target.value });
    setFormErrors({ ...formErrors, [name]: "" });
  };

  const validateFields = () => {
    const errors = {};
    if (!loginInfo.userName.trim()) errors.userName = "Username is required.";
    if (!loginInfo.password.trim()) errors.password = "Password is required.";
    return errors;
  };

  const login = async (event) => {
    event.preventDefault();
    const errors = validateFields();

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
    } else {
      try {
        const { token, user } = await loginRequest(loginInfo);
        saveSession({ token, user }, check);
        navigate("/");
      } catch (err) {
        const message = err.response?.data?.message;
        if (message === "User not found.") {
          setFormErrors((prevErrors) => ({ ...prevErrors, userName: message }));
        } else if (message === "Incorrect password.") {
          setFormErrors((prevErrors) => ({ ...prevErrors, password: message }));
        } else {
          alert("Error occured");
        }
      }
    }
  };

  return (
    <div>
    <div className="login-container">
      <StatusBar/>
      <form onSubmit={login} className="login-form">
        <h1 className="form-title">Login</h1>
        <div className="form-group">
          <label htmlFor="username">Username or Email:</label>
          <input
            type="text"
            id="username"
            name="username"
            className="form-input"
            value={loginInfo.userName}
            placeholder="Enter Username or Email"
            onChange={(event) => handleChange(event, "userName")}
            style={{width:"470px"}}
          />
          <div className="error-message">{formErrors.userName}</div>
        </div>
        <div className="form-group">
          <label htmlFor="password">Password:</label>
          <div className="password-input-group">
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              className="form-input"
              value={loginInfo.password}
              onChange={(e) => handleChange(e, "password")}
            />
            <button
              type="button"
              className="show-password-btn"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <div className="error-message">{formErrors.password}</div>
        </div>
        {/* 
        <div className="form-group remember-me-group">
          <input
            type="checkbox"
            id="rememberMe"
            name="remember"
            checked={check}
            onChange={() => setCheck(!check)}
          />
          <label htmlFor="rememberMe" className="login-text">Remember Me</label>
        </div> */}
        <button type="submit" className="submit-btn">
          Submit
        </button>
        <p className="register-prompt">Don't have an account?</p>
        <Link to={"/register"} className="register-link">
          Register
        </Link>
      </form>
      </div>
      <Footer/>
    </div>
  );
}