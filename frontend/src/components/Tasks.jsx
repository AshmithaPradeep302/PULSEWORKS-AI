import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { getApiErrorMessage } from "../apiError";
import TaskForm from "./TaskForm";
import TaskItem from "./TaskItem";

const API = "/api/tasks";
const emptyTask = {
  title: "",
  description: "",
  status: "To do",
  priority: "Medium",
  dueDate: ""
};
const filters = ["All", "To do", "In progress", "Done"];

const Tasks = ({ search = "" }) => {
  const [tasks, setTasks] = useState([]);
  const [task, setTask] = useState(emptyTask);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(() => {
    axios.get(API)
      .then(({ data }) => {
        setTasks(data);
        setError("");
      })
      .catch((requestError) => {
        setError(getApiErrorMessage(requestError));
      });
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const closeForm = () => {
    setShowForm(false);
    setEditId(null);
    setTask(emptyTask);
  };

  const handleSave = (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    const data = { ...task, title: task.title.trim(), owner: "Admin" };
    const request = editId
      ? axios.put(`${API}/${editId}`, data)
      : axios.post(API, data);

    request
      .then((response) => {
        setTasks((currentTasks) => editId
          ? currentTasks.map((item) => (item._id || item.id) === editId ? response.data : item)
          : [response.data, ...currentTasks]);
        closeForm();
      })
      .catch((requestError) => {
        setError(getApiErrorMessage(requestError));
      })
      .finally(() => setSaving(false));
  };

  const handleStatusChange = (currentTask, status) => {
    const id = currentTask._id || currentTask.id;
    axios.put(`${API}/${id}`, { ...currentTask, status })
      .then(({ data }) => {
        setTasks((items) => items.map((item) => (item._id || item.id) === id ? data : item));
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  const handleDelete = (id) => {
    axios.delete(`${API}/${id}`)
      .then(() => {
        setTasks((items) => items.filter((item) => (item._id || item.id) !== id));
        setError("");
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)));
  };

  const handleEdit = (currentTask) => {
    setTask({
      ...emptyTask,
      ...currentTask,
      dueDate: currentTask.dueDate ? currentTask.dueDate.slice(0, 10) : ""
    });
    setEditId(currentTask._id || currentTask.id);
    setError("");
    setShowForm(true);
  };

  const visibleTasks = tasks.filter((item) => {
    const matchesStatus = filter === "All" || item.status === filter;
    const matchesSearch = item.title.toLowerCase().includes(search.trim().toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="workspace">
      <section className="tasks-page">
        <div className="page-heading">
          <h1>Tasks</h1>
          <button
            className="button button-primary"
            onClick={() => {
              setTask(emptyTask);
              setEditId(null);
              setError("");
              setShowForm(true);
            }}
            type="button"
          >
            + New Task
          </button>
        </div>
        <div className="filters" aria-label="Filter tasks by status">
          {filters.map((item) => (
            <button
              key={item}
              className={`filter-button ${filter === item ? "active" : ""}`}
              onClick={() => setFilter(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        {error && <p className="error-message" role="alert">{error}</p>}
        <div className="task-grid">
          {visibleTasks.length > 0 ? visibleTasks.map((item) => (
            <TaskItem
              key={item._id || item.id}
              task={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onStatusChange={handleStatusChange}
            />
          )) : (
            <div className="empty-state">
              {tasks.length ? "No tasks match your search." : "No tasks yet. Create your first task."}
            </div>
          )}
        </div>
      </section>
      {showForm && (
        <TaskForm
          task={task}
          setTask={setTask}
          onSubmit={handleSave}
          onCancel={closeForm}
          error={error}
          isEditing={Boolean(editId)}
          saving={saving}
        />
      )}
    </div>
  );
};

export default Tasks;
