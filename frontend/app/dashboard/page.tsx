"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import api from "@/lib/api";
import { Task, TaskStatus, User } from "@/types";
import Navbar from "@/components/Navbar";
import TaskCard from "@/components/TaskCard";
import TaskForm from "@/components/TaskForm";

const COLUMNS: { id: TaskStatus; label: string; color: string; dot: string }[] = [
  { id: "todo",        label: "To Do",       color: "bg-gray-50 border-gray-200",    dot: "bg-gray-400"   },
  { id: "in_progress", label: "In Progress",  color: "bg-blue-50 border-blue-200",    dot: "bg-blue-500"   },
  { id: "done",        label: "Done",         color: "bg-green-50 border-green-200",  dot: "bg-green-500"  },
];

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<"all" | "mine" | "assigned">("all");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [user, authLoading, router]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get("/api/tasks/");
      setTasks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTasks(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await api.get("/api/users/");
      setUsers(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchTasks();
      fetchUsers();
    }
  }, [user, fetchTasks, fetchUsers]);

  const handleCreate = async (data: Partial<Task>) => {
    try {
      await api.post("/api/tasks/", data);
      await fetchTasks();
      setShowForm(false);
      showToast("✅ Task created! Email notification sent.");
    } catch (e) {
      console.error(e);
    }
  };

  const handleEdit = async (data: Partial<Task>) => {
    if (!editTask) return;
    try {
      await api.put(`/api/tasks/${editTask.id}`, data);
      await fetchTasks();
      setEditTask(null);
      showToast("✏️ Task updated!");
    } catch (e) {
      console.error(e);
    }
  };

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { status });
      await fetchTasks();
      if (status === "done") showToast("🎉 Task completed! Creator notified.");
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!confirm("Delete this task?")) return;
    try {
      await api.delete(`/api/tasks/${taskId}`);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      showToast("🗑️ Task deleted.");
    } catch (e) {
      console.error(e);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === "mine") return t.creator_id === user?.id;
    if (filter === "assigned") return t.assignee_id === user?.id && t.creator_id !== user?.id;
    return true;
  });

  const tasksByStatus = (status: TaskStatus) => filteredTasks.filter(t => t.status === status);

  if (authLoading) return null;

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-indigo-600 text-white px-5 py-3 rounded-2xl text-sm font-medium shadow-lg fade-in">
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-indigo-950">
              Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {user?.name?.split(" ")[0]} 👋
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {tasks.length} total task{tasks.length !== 1 ? "s" : ""} · {tasksByStatus("done").length} completed
            </p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-semibold text-sm shadow-lg hover:opacity-90 transition-opacity"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path d="M12 4v16m8-8H4"/>
            </svg>
            New Task
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {[["all", "All Tasks"], ["mine", "Created by Me"], ["assigned", "Assigned to Me"]].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilter(val as typeof filter)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                filter === val
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-white/80 text-gray-500 border border-indigo-100 hover:border-indigo-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Kanban Board */}
        {loadingTasks ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {COLUMNS.map(col => {
              const colTasks = tasksByStatus(col.id);
              return (
                <div key={col.id} className={`rounded-3xl border-2 ${col.color} p-4`}>
                  {/* Column header */}
                  <div className="flex items-center gap-2.5 mb-4 px-1">
                    <div className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                    <h2 className="font-bold text-gray-700 text-sm uppercase tracking-wider">{col.label}</h2>
                    <span className="ml-auto bg-white/80 border border-gray-200 text-gray-500 text-xs font-bold px-2 py-0.5 rounded-full">
                      {colTasks.length}
                    </span>
                  </div>

                  {/* Tasks */}
                  <div className="space-y-3">
                    {colTasks.length === 0 ? (
                      <div className="text-center py-10 text-gray-400 text-sm">
                        No tasks here
                      </div>
                    ) : (
                      colTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onStatusChange={handleStatusChange}
                          onDelete={handleDelete}
                          onEdit={t => setEditTask(t)}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit modals */}
      {showForm && (
        <TaskForm
          onSubmit={handleCreate}
          onClose={() => setShowForm(false)}
          users={users}
        />
      )}
      {editTask && (
        <TaskForm
          onSubmit={handleEdit}
          onClose={() => setEditTask(null)}
          users={users}
          editTask={editTask}
        />
      )}
    </div>
  );
}
