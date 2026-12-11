import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { getApiErrorMessage } from "../apiError";

const API = "/api/workspace";
const emptyTask = {
  title: "",
  description: "",
  assignedTo: "",
  priority: "Medium",
  dueDate: ""
};
const emptyAnnouncement = { title: "", message: "" };

const Workspaces = ({ user }) => {
  const [workspaces, setWorkspaces] = useState([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspace, setWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [task, setTask] = useState(emptyTask);
  const [announcement, setAnnouncement] = useState(emptyAnnouncement);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWorkspaces = useCallback(() => {
    axios.get(API)
      .then(({ data }) => {
        setWorkspaces(data.workspaces);
        setWorkspaceId((current) => current || data.workspaces[0]?._id || "");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  }, []);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("invite");
    if (!token) return;

    axios.post(`${API}/invitations/accept`, { token })
      .then(({ data }) => {
        window.history.replaceState({}, "", window.location.pathname);
        setWorkspaceId(data.workspace._id);
        setMessage("Invitation accepted. You have joined the workspace.");
        setError("");
        loadWorkspaces();
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  }, [loadWorkspaces]);

  useEffect(() => {
    if (!workspaceId) return;

    Promise.all([
      axios.get(`${API}/${workspaceId}`),
      axios.get(`${API}/${workspaceId}/tasks`),
      axios.get(`${API}/${workspaceId}/announcements`)
    ])
      .then(([workspaceResponse, taskResponse, announcementResponse]) => {
        setWorkspace(workspaceResponse.data.workspace);
        setMembers(workspaceResponse.data.members);
        setTasks(taskResponse.data.tasks);
        setAnnouncements(announcementResponse.data.announcements);
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return undefined;
    const token = sessionStorage.getItem("token");
    if (!token) return undefined;

    const socket = io({ auth: { token } });
    socket.on("announcement:published", (published) => {
      if (published.workspaceId !== workspaceId) return;
      setAnnouncements((current) => [
        published,
        ...current.filter((item) => item._id !== published._id)
      ]);
    });
    socket.on("connect_error", (socketError) => {
      setError(`Live updates unavailable: ${socketError.message}`);
    });

    return () => socket.disconnect();
  }, [workspaceId]);

  const createWorkspace = (event) => {
    event.preventDefault();
    axios.post(API, { name: workspaceName })
      .then(({ data }) => {
        setWorkspaceName("");
        setMessage("Workspace created.");
        setWorkspaceId(data.result._id);
        loadWorkspaces();
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  const inviteMember = (event) => {
    event.preventDefault();
    axios.post(`${API}/${workspaceId}/invitations`, { email: inviteEmail })
      .then(({ data }) => {
        setInviteEmail("");
        setMessage(data.message);
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  const createTask = (event) => {
    event.preventDefault();
    axios.post(`${API}/${workspaceId}/tasks`, task)
      .then(({ data }) => {
        setTasks((current) => [data.task, ...current]);
        setTask(emptyTask);
        setMessage("Task assigned.");
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  const createAnnouncement = (event) => {
    event.preventDefault();
    axios.post(`${API}/${workspaceId}/announcements`, announcement)
      .then(({ data }) => {
        setAnnouncements((current) => [data.announcement, ...current]);
        setAnnouncement(emptyAnnouncement);
        setMessage("Announcement saved as a draft.");
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  const publishAnnouncement = (announcementId) => {
    axios.post(`${API}/${workspaceId}/announcements/${announcementId}/publish`)
      .then(({ data }) => {
        setAnnouncements((current) => [
          data.announcement,
          ...current.filter((item) => item._id !== announcementId)
        ]);
        setMessage("Announcement published to workspace members.");
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  return (
    <section className="module-page workspace-page">
      <div className="page-heading">
        <div>
          <h1>Workspaces</h1>
          <p className="module-description">Create a team space, assign tasks, invite people, and publish announcements.</p>
        </div>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}
      {message && <p className="workspace-success" role="status">{message}</p>}

      <div className="workspace-columns">
        <aside className="workspace-list-card">
          <h2>Your workspaces</h2>
          {workspaces.map((item) => (
            <button
              key={item._id}
              className={`workspace-choice ${workspaceId === item._id ? "active" : ""}`}
              onClick={() => setWorkspaceId(item._id)}
              type="button"
            >
              {item.name}
            </button>
          ))}
          {!workspaces.length && <p className="muted-text">Create your first workspace.</p>}
          <form onSubmit={createWorkspace} className="workspace-form">
            <label htmlFor="workspace-name">New workspace</label>
            <input
              id="workspace-name"
              maxLength={100}
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              placeholder="Workspace name"
              required
            />
            <button className="button button-primary" type="submit">Create workspace</button>
          </form>
        </aside>

        {workspace ? (
          <div className="workspace-details">
            <div className="workspace-section-heading">
              <div>
                <h2>{workspace.name}</h2>
                <p className="muted-text">{members.length} member{members.length === 1 ? "" : "s"}</p>
              </div>
            </div>

            <div className="workspace-card">
              <h3>Invite people</h3>
              <form className="workspace-inline-form" onSubmit={inviteMember}>
                <input
                  type="email"
                  aria-label="Invite by email"
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  placeholder="person@example.com"
                  required
                />
                <button className="button button-primary" type="submit">Send invitation</button>
              </form>
              <div className="workspace-member-list">
                {members.map((member) => (
                  <span key={member._id}>
                    {member.userId?.name || member.userId?.email || "Member"}
                    {member.role === "owner" ? " · owner" : ""}
                  </span>
                ))}
              </div>
            </div>

            <div className="workspace-card">
              <h3>Assign a task</h3>
              <form className="workspace-form" onSubmit={createTask}>
                <label htmlFor="workspace-task-title">Task title</label>
                <input
                  id="workspace-task-title"
                  value={task.title}
                  onChange={(event) => setTask({ ...task, title: event.target.value })}
                  required
                />
                <label htmlFor="workspace-task-description">Description</label>
                <textarea
                  id="workspace-task-description"
                  value={task.description}
                  onChange={(event) => setTask({ ...task, description: event.target.value })}
                />
                <div className="workspace-form-row">
                  <label>
                    Assign to
                    <select
                      value={task.assignedTo || user.id}
                      onChange={(event) => setTask({ ...task, assignedTo: event.target.value })}
                    >
                      {members.map((member) => (
                        <option key={member.userId?._id} value={member.userId?._id}>
                          {member.userId?.name || member.userId?.email}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      value={task.priority}
                      onChange={(event) => setTask({ ...task, priority: event.target.value })}
                    >
                      {["Low", "Medium", "High"].map((priority) => (
                        <option key={priority}>{priority}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <button className="button button-primary" type="submit">Assign task</button>
              </form>
              <ul className="workspace-item-list">
                {tasks.map((item) => (
                  <li key={item._id}>
                    <strong>{item.title}</strong>
                    <span>{item.status} · {item.priority} · {item.assignedTo?.name || "Unassigned"}</span>
                  </li>
                ))}
                {!tasks.length && <li className="muted-text">No workspace tasks yet.</li>}
              </ul>
            </div>

            <div className="workspace-card">
              <h3>Announcements</h3>
              <form className="workspace-form" onSubmit={createAnnouncement}>
                <label htmlFor="announcement-title">Title</label>
                <input
                  id="announcement-title"
                  maxLength={120}
                  value={announcement.title}
                  onChange={(event) => setAnnouncement({ ...announcement, title: event.target.value })}
                  required
                />
                <label htmlFor="announcement-message">Message</label>
                <textarea
                  id="announcement-message"
                  maxLength={5000}
                  value={announcement.message}
                  onChange={(event) => setAnnouncement({ ...announcement, message: event.target.value })}
                  required
                />
                <button className="button button-primary" type="submit">Save announcement</button>
              </form>
              <ul className="workspace-item-list">
                {announcements.map((item) => (
                  <li key={item._id}>
                    <strong>{item.title}</strong>
                    <span>{item.message}</span>
                    {item.publishedAt ? (
                      <span className="announcement-status">Published</span>
                    ) : (
                      <button
                        className="text-button"
                        onClick={() => publishAnnouncement(item._id)}
                        type="button"
                      >
                        Publish live
                      </button>
                    )}
                  </li>
                ))}
                {!announcements.length && <li className="muted-text">No announcements yet.</li>}
              </ul>
            </div>
          </div>
        ) : (
          <div className="empty-state workspace-empty">
            Create or select a workspace to manage its team.
          </div>
        )}
      </div>
    </section>
  );
};

export default Workspaces;
