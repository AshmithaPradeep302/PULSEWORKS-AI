import { useState } from "react";

const Settings = () => {
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [timezone, setTimezone] = useState("Asia/Kolkata");

  return (
    <section className="module-page">
      <h1>Settings</h1>
      <p className="module-description">Manage your workspace preferences.</p>
      <div className="settings-card">
        <h2>Workspace</h2>
        <label htmlFor="workspace-name">Workspace name</label>
        <input id="workspace-name" value="PulseWorks AI" readOnly />
        <label htmlFor="timezone">Time zone</label>
        <select id="timezone" value={timezone} onChange={(event) => setTimezone(event.target.value)}>
          <option value="Asia/Kolkata">India Standard Time (UTC+05:30)</option>
          <option value="UTC">Coordinated Universal Time (UTC)</option>
          <option value="America/New_York">Eastern Time (UTC-05:00)</option>
        </select>
      </div>
      <div className="settings-card">
        <h2>Notifications</h2>
        <label className="setting-toggle">
          <input
            type="checkbox"
            checked={emailUpdates}
            onChange={(event) => setEmailUpdates(event.target.checked)}
          />
          Receive email updates about tasks
        </label>
      </div>
      <p className="module-description">Preferences apply for this visit.</p>
    </section>
  );
};

export default Settings;
