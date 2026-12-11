import { useState } from "react";
import axios from "axios";
import { getApiErrorMessage } from "./apiError";
import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import Register from "./components/Register";

const App = () => {
  const [user, setUser] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = (email, password) => {
    setLoading(true);
    setAuthError("");
    setAuthMessage("");

    axios.post("/api/auth/login", { email, password })
      .then(({ data }) => {
        sessionStorage.setItem("token", data.token);
        axios.defaults.headers.common.Authorization = `Bearer ${data.token}`;
        setUser(data.user);
      })
      .catch((error) => setAuthError(getApiErrorMessage(error)))
      .finally(() => setLoading(false));
  };

  const handleRegister = (name, email, password) => {
    setLoading(true);
    setAuthError("");

    axios.post("/api/auth/register", { name, email, password })
      .then(() => {
        setRegistering(false);
        setAuthMessage("Account created. Sign in with your new account.");
      })
      .catch((error) => setAuthError(getApiErrorMessage(error)))
      .finally(() => setLoading(false));
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    delete axios.defaults.headers.common.Authorization;
    setUser(null);
    setAuthError("");
    setAuthMessage("");
  };

  if (user) return <Dashboard user={user} onLogout={handleLogout} />;

  if (registering) {
    return (
      <Register
        error={authError}
        loading={loading}
        onBack={() => {
          setRegistering(false);
          setAuthError("");
        }}
        onRegister={handleRegister}
      />
    );
  }

  return (
    <Login
      error={authError}
      success={authMessage}
      loading={loading}
      onLogin={handleLogin}
      onShowRegister={() => {
        setRegistering(true);
        setAuthError("");
        setAuthMessage("");
      }}
    />
  );
};

export default App;
