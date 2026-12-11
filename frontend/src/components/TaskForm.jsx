const TaskForm = ({ task, setTask, onSubmit, onCancel, error, isEditing, saving }) => (
  <div className="modal-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) onCancel();
  }}>
    <form className="task-form" onSubmit={onSubmit}>
      <h2>{isEditing ? "Edit task" : "New task"}</h2>
      <label htmlFor="task-title">Title</label>
      <input
        id="task-title"
        value={task.title}
        onChange={(event) => setTask({ ...task, title: event.target.value })}
        minLength={3}
        maxLength={120}
        required
      />
      <label htmlFor="task-description">Description</label>
      <textarea
        id="task-description"
        value={task.description}
        onChange={(event) => setTask({ ...task, description: event.target.value })}
      />
      <div className="form-row">
        <div>
          <label htmlFor="task-status">Status</label>
          <select
            id="task-status"
            value={task.status}
            onChange={(event) => setTask({ ...task, status: event.target.value })}
          >
            <option>To do</option>
            <option>In progress</option>
            <option>Done</option>
          </select>
        </div>
        <div>
          <label htmlFor="task-priority">Priority</label>
          <select
            id="task-priority"
            value={task.priority}
            onChange={(event) => setTask({ ...task, priority: event.target.value })}
          >
            <option>Medium</option>
            <option>Low</option>
            <option>High</option>
          </select>
        </div>
        <div>
          <label htmlFor="task-due-date">Due date</label>
          <input
            id="task-due-date"
            type="date"
            value={task.dueDate}
            onChange={(event) => setTask({ ...task, dueDate: event.target.value })}
          />
        </div>
      </div>
      {error && <p className="error-message form-error">{error}</p>}
      <div className="form-actions">
        <button className="button button-secondary" onClick={onCancel} type="button">
          Cancel
        </button>
        <button className="button button-primary" disabled={saving} type="submit">
          {saving ? "Saving..." : isEditing ? "Update task" : "Save task"}
        </button>
      </div>
    </form>
  </div>
);

export default TaskForm;
