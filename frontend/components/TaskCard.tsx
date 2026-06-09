"use client";
import { Task, TaskStatus } from "@/types";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth-context";

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const PRIORITY_COLORS = {
  low: "bg-green-100 text-green-700 border-green-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  high: "bg-red-100 text-red-700 border-red-200",
};

const STATUS_COLORS: Record<TaskStatus, string> = {
  todo: "bg-gray-100 text-gray-600",
  in_progress: "bg-blue-100 text-blue-700",
  done: "bg-green-100 text-green-700",
};

interface Props {
  task: Task;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onDelete: (taskId: string) => void;
  onEdit: (task: Task) => void;
}

export default function TaskCard({ task, onStatusChange, onDelete, onEdit }: Props) {
  const { user } = useAuth();
  const isCreator = user?.id === task.creator_id;

  const nextStatus: Record<TaskStatus, TaskStatus> = {
    todo: "in_progress",
    in_progress: "done",
    done: "todo",
  };

  const nextStatusLabel: Record<TaskStatus, string> = {
    todo: "→ Start",
    in_progress: "→ Complete",
    done: "↺ Reopen",
  };

  return (
    <div className={`glass rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 fade-in group ${task.status === "done" ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className={`font-semibold text-gray-800 text-sm leading-snug flex-1 ${task.status === "done" ? "line-through text-gray-400" : ""}`}>
          {task.title}
        </h3>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[task.priority]}`}>
            {task.priority}
          </span>
        </div>
      </div>

      {task.description && (
        <p className="text-xs text-gray-500 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className={`text-xs font-medium px-2 py-1 rounded-lg ${STATUS_COLORS[task.status]}`}>
          {STATUS_LABELS[task.status]}
        </span>
        {task.due_date && (
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M8 7V3m8 4V3M3 11h18M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
            {format(new Date(task.due_date), "MMM d")}
          </span>
        )}
      </div>

      {/* Assignee */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white text-xs font-bold overflow-hidden">
          {task.assignee?.avatar_url
            ? <img src={task.assignee.avatar_url} alt="" className="w-full h-full object-cover" />
            : task.assignee?.name?.[0]?.toUpperCase() ?? "?"}
        </div>
        <span className="text-xs text-gray-500 truncate">
          {task.assignee?.name ?? "Unassigned"}
        </span>
        {task.creator && task.creator.id !== task.assignee?.id && (
          <span className="text-xs text-gray-400 ml-auto">by {task.creator.name}</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => onStatusChange(task.id, nextStatus[task.status])}
          className="flex-1 text-xs font-semibold py-2 px-3 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
        >
          {nextStatusLabel[task.status]}
        </button>
        {isCreator && (
          <>
            <button
              onClick={() => onEdit(task)}
              className="p-2 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-xl transition-colors"
              title="Edit"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
              </svg>
            </button>
            <button
              onClick={() => onDelete(task.id)}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
              title="Delete"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
