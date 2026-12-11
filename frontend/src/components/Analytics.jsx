import { useEffect, useState } from "react";
import axios from "axios";
import { getApiErrorMessage } from "../apiError";

const API = "/api/tasks";
const statuses = ["To do", "In progress", "Done"];

const Analytics = () => {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    axios.get(API)
      .then(({ data }) => setTasks(data))
      .catch((requestError) => {
        setError(getApiErrorMessage(requestError));
      });
  }, []);

  return (
    <section className="module-page">
      <h1>Analytics</h1>
      <p className="module-description">A quick overview of tasks in your workspace.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="analytics-grid">
        <article className="analytics-card">
          <span>Total tasks</span>
          <strong>{tasks.length}</strong>
        </article>
        {statuses.map((status) => (
          <article className="analytics-card" key={status}>
            <span>{status}</span>
            <strong>{tasks.filter((task) => task.status === status).length}</strong>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Analytics;
