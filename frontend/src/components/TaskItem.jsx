const TaskItem = ({ task, onEdit, onDelete, onStatusChange }) => {
  const id = task._id || task.id;
  const status = task.status || "To do";
  const statusClass = status.toLowerCase().replace(" ", "-");

  return (
    <article className="task-card">
      <h2 title={task.title}>{task.title}</h2>
      <p className="task-card-description">{task.description || "No description"}</p>
      <div className="task-card-footer">
        <select
          aria-label={`Status for ${task.title}`}
          className={`task-status status-${statusClass}`}
          value={status}
          onChange={(event) => onStatusChange(task, event.target.value)}
        >
          <option>To do</option>
          <option>In progress</option>
          <option>Done</option>
        </select>
        <span className="task-priority">{task.priority || "Medium"}</span>
      </div>
      <div className="task-card-footer">
        <small>{task.dueDate ? `Due ${task.dueDate}` : "No due date"}</small>
        <div className="task-actions">
          <button className="text-button" onClick={() => onEdit(task)} type="button">Edit</button>
          <button className="text-button danger" onClick={() => onDelete(id)} type="button">Delete</button>
        </div>
      </div>
    </article>
  );
};

export default TaskItem;
