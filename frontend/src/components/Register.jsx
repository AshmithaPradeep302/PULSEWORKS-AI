import { useState } from "react";

const Register = ({ error, loading, onBack, onRegister }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setPasswordError("");
    onRegister(name.trim(), email.trim(), password);
  };

  return (
    <div className="login-page">
      <div className="login-banner">
        <span>SystemBanner: PulseWorks AI | development</span>
        <span>FM1</span>
      </div>
      <section className="login-card">
        <div className="login-logo">P</div>
        <h1>Create a workspace</h1>
        <p>Register your PulseWorks account</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="register-name">Name</label>
          <input
            id="register-name"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@college.edu"
            required
          />
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <label htmlFor="register-confirm-password">Confirm password</label>
          <input
            id="register-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          {(error || passwordError) && (
            <p className="login-error" role="alert">{passwordError || error}</p>
          )}
          <button className="button button-primary login-button" disabled={loading} type="submit">
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>
        <button className="text-button register-link" onClick={onBack} type="button">
          Already have an account? Sign in
        </button>
      </section>
    </div>
  );
};

export default Register;
