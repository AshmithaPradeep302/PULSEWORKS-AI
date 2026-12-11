
import { useState } from "react";

const Login = ({ error, success, loading, onLogin, onShowRegister }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    onLogin(email, password);
  };

  return (
    <div className="login-page">
      <div className="login-banner">
        <span>SystemBanner: PulseWorks AI | development</span>
        <span>FM1</span>
      </div>

      <section className="login-card">
        <div className="login-logo">P</div>

        <h1>PulseWorks AI</h1>
        <p>Sign in to manage your workspace</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email</label>

          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@college.edu"
            required
          />

          <label htmlFor="login-password">Password</label>

          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
            required
          />

          {error && <p className="login-error" role="alert">{error}</p>}

          {success && <p className="login-success" role="status">{success}</p>}

          <button
            className="button button-primary login-button"
            disabled={loading}
            type="submit"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <button
          className="text-button register-link"
          onClick={onShowRegister}
          type="button"
        >
          New here? Create a workspace
        </button>
      </section>
    </div>
  );
};

export default Login;
