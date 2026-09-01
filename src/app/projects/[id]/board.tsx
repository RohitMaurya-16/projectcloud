"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { v4 as uuidv4 } from "uuid";

interface Board {
  id: string;
  name: string;
}
interface Column {
  id: string;
  name: string;
  order: number;
}
interface Task {
  id: string;
  title: string;
  description: string;
  assigned_user_id?: string;
  order: number;
  column_id: string;
}
interface User {
  id: string;
  full_name: string;
  email: string;
}
interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  parent_comment_id?: string;
  created_at: string;
}

const fetchAPI = async (url: string, options?: RequestInit) => {
  const res = await fetch(url, options);
  return res.json();
};

const KanbanBoard: React.FC = () => {
  const params = useParams();
  const projectId = params?.id as string;
  const [board, setBoard] = useState<Board | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [newColumnName, setNewColumnName] = useState("");
  const [newTask, setNewTask] = useState<{ [columnId: string]: { title: string; description: string } }>({});
  const [users, setUsers] = useState<User[]>([]);
  const [comments, setComments] = useState<{ [taskId: string]: Comment[] }>({});
  const [newComment, setNewComment] = useState<{ [taskId: string]: string }>({});
  const [replyTo, setReplyTo] = useState<{ [taskId: string]: string | null }>({});
  const [replyContent, setReplyContent] = useState<{ [commentId: string]: string }>({});
  const currentUser = users[0]; // TODO: Replace with actual logged-in user

  // Fetch board, columns, and tasks
  useEffect(() => {
    const fetchBoardData = async () => {
      setLoading(true);
      // 1. Get board
      const boardRes = await fetchAPI(`/api/projects/board?project_id=${projectId}`);
      if (!boardRes.boards || boardRes.boards.length === 0) {
        setLoading(false);
        return;
      }
      setBoard(boardRes.boards[0]);
      // 2. Get columns
      const columnsRes = await fetchAPI(`/api/projects/column?board_id=${boardRes.boards[0].id}`);
      setColumns(columnsRes.columns || []);
      // 3. Get tasks for all columns
      let allTasks: Task[] = [];
      for (const col of columnsRes.columns || []) {
        const tasksRes = await fetchAPI(`/api/projects/task?column_id=${col.id}`);
        allTasks = allTasks.concat(tasksRes.tasks || []);
      }
      setTasks(allTasks);
      setLoading(false);
    };
    if (projectId) fetchBoardData();
  }, [projectId]);

  // Fetch users for assignment
  useEffect(() => {
    const fetchUsers = async () => {
      const res = await fetchAPI('/api/projects/users');
      setUsers(res.users || []);
    };
    fetchUsers();
  }, []);

  // Fetch comments for a task
  const fetchComments = async (taskId: string) => {
    const res = await fetchAPI(`/api/projects/comment?task_id=${taskId}`);
    setComments((prev) => ({ ...prev, [taskId]: res.comments || [] }));
  };

  // Add a new comment
  const handleAddComment = async (taskId: string) => {
    if (!newComment[taskId] || !currentUser) return;
    await fetchAPI(`/api/projects/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, user_id: currentUser.id, content: newComment[taskId] }),
    });
    setNewComment((prev) => ({ ...prev, [taskId]: '' }));
    fetchComments(taskId);
  };

  // Add a reply to a comment
  const handleAddReply = async (taskId: string, parentCommentId: string) => {
    if (!replyContent[parentCommentId] || !currentUser) return;
    await fetchAPI(`/api/projects/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, user_id: currentUser.id, content: replyContent[parentCommentId], parent_comment_id: parentCommentId }),
    });
    setReplyContent((prev) => ({ ...prev, [parentCommentId]: '' }));
    setReplyTo((prev) => ({ ...prev, [taskId]: null }));
    fetchComments(taskId);
  };

  // Add new column
  const handleAddColumn = async () => {
    if (!board || !newColumnName) return;
    await fetchAPI(`/api/projects/column`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ board_id: board.id, name: newColumnName, order: columns.length }),
    });
    setNewColumnName("");
    // Refresh columns
    const columnsRes = await fetchAPI(`/api/projects/column?board_id=${board.id}`);
    setColumns(columnsRes.columns || []);
  };

  // Add new task
  const handleAddTask = async (columnId: string) => {
    const taskData = newTask[columnId];
    if (!taskData?.title) return;
    await fetchAPI(`/api/projects/task`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        column_id: columnId,
        title: taskData.title,
        description: taskData.description,
        order: tasks.filter((t) => t.column_id === columnId).length,
      }),
    });
    setNewTask((prev) => ({ ...prev, [columnId]: { title: "", description: "" } }));
    // Refresh tasks
    const tasksRes = await fetchAPI(`/api/projects/task?column_id=${columnId}`);
    setTasks((prev) => [
      ...prev.filter((t) => t.column_id !== columnId),
      ...(tasksRes.tasks || []),
    ]);
  };

  // Assign user to task
  const handleAssignUser = async (taskId: string, userId: string) => {
    await fetchAPI(`/api/projects/task`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: taskId, assigned_user_id: userId }),
    });
    // Refresh tasks
    const columnId = tasks.find((t) => t.id === taskId)?.column_id;
    if (columnId) {
      const tasksRes = await fetchAPI(`/api/projects/task?column_id=${columnId}`);
      setTasks((prev) => [
        ...prev.filter((t) => t.column_id !== columnId),
        ...(tasksRes.tasks || []),
      ]);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading board...</div>;
  if (!board) return <div className="p-8 text-center">No board found for this project.</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <h1 className="text-3xl font-bold mb-6 text-center">{board.name} - Kanban Board</h1>
      <div className="flex gap-6 overflow-x-auto">
        {columns.map((col) => (
          <div key={col.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 min-w-[300px] flex flex-col">
            <h2 className="text-xl font-semibold mb-4">{col.name}</h2>
            <div className="flex flex-col gap-3 mb-4">
              {tasks.filter((t) => t.column_id === col.id).map((task) => (
                <div key={task.id} className="bg-gray-100 dark:bg-gray-700 rounded p-3 shadow">
                  <div className="font-semibold">{task.title}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{task.description}</div>
                  {/* User assignment dropdown */}
                  <div className="mt-2">
                    <label className="text-xs mr-2">Assign to:</label>
                    <select
                      className="rounded border px-1 py-0.5 text-xs"
                      value={task.assigned_user_id || ''}
                      onChange={(e) => handleAssignUser(task.id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>{user.full_name || user.email}</option>
                      ))}
                    </select>
                    {task.assigned_user_id && (
                      <span className="ml-2 text-xs text-indigo-600 dark:text-indigo-300">
                        {users.find((u) => u.id === task.assigned_user_id)?.full_name || 'Assigned'}
                      </span>
                    )}
                  </div>
                  {/* Comments Section */}
                  <div className="mt-4 bg-white dark:bg-gray-800 rounded p-2">
                    <div className="font-bold text-xs mb-1">Comments</div>
                    <div className="space-y-2">
                      {(comments[task.id] || []).filter(c => !c.parent_comment_id).map((comment) => (
                        <div key={comment.id} className="border-b pb-1 mb-1">
                          <div className="text-xs font-semibold">{users.find(u => u.id === comment.user_id)?.full_name || 'User'} <span className="text-gray-400">{new Date(comment.created_at).toLocaleString()}</span></div>
                          <div className="text-sm">{comment.content}</div>
                          <button className="text-xs text-blue-600 mt-1" onClick={() => setReplyTo((prev) => ({ ...prev, [task.id]: comment.id }))}>Reply</button>
                          {/* Replies */}
                          <div className="ml-4 mt-1">
                            {(comments[task.id] || []).filter(c => c.parent_comment_id === comment.id).map((reply) => (
                              <div key={reply.id} className="border-l-2 pl-2 mb-1">
                                <div className="text-xs font-semibold">{users.find(u => u.id === reply.user_id)?.full_name || 'User'} <span className="text-gray-400">{new Date(reply.created_at).toLocaleString()}</span></div>
                                <div className="text-sm">{reply.content}</div>
                              </div>
                            ))}
                          </div>
                          {/* Reply input */}
                          {replyTo[task.id] === comment.id && (
                            <div className="flex items-center mt-1">
                              <input
                                className="flex-1 border rounded px-2 py-1 text-xs"
                                placeholder="Reply..."
                                value={replyContent[comment.id] || ''}
                                onChange={e => setReplyContent((prev) => ({ ...prev, [comment.id]: e.target.value }))}
                              />
                              <button className="ml-2 text-xs bg-blue-600 text-white px-2 py-1 rounded" onClick={() => handleAddReply(task.id, comment.id)}>Send</button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center mt-2">
                      <input
                        className="flex-1 border rounded px-2 py-1 text-xs"
                        placeholder="Add a comment..."
                        value={newComment[task.id] || ''}
                        onChange={e => setNewComment((prev) => ({ ...prev, [task.id]: e.target.value }))}
                      />
                      <button className="ml-2 text-xs bg-green-600 text-white px-2 py-1 rounded" onClick={() => handleAddComment(task.id)}>Send</button>
                    </div>
                    <button className="text-xs text-gray-500 mt-1" onClick={() => fetchComments(task.id)}>Refresh Comments</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-auto">
              <input
                className="w-full mb-2 px-2 py-1 rounded border"
                placeholder="Task title"
                value={newTask[col.id]?.title || ""}
                onChange={(e) => setNewTask((prev) => ({ ...prev, [col.id]: { ...prev[col.id], title: e.target.value } }))}
              />
              <textarea
                className="w-full mb-2 px-2 py-1 rounded border"
                placeholder="Task description"
                value={newTask[col.id]?.description || ""}
                onChange={(e) => setNewTask((prev) => ({ ...prev, [col.id]: { ...prev[col.id], description: e.target.value } }))}
              />
              <button
                className="w-full bg-indigo-600 text-white rounded py-1 hover:bg-indigo-700"
                onClick={() => handleAddTask(col.id)}
              >
                Add Task
              </button>
            </div>
          </div>
        ))}
        {/* Add new column */}
        <div className="bg-gray-200 dark:bg-gray-700 rounded-lg shadow-md p-4 min-w-[300px] flex flex-col justify-center items-center">
          <input
            className="w-full mb-2 px-2 py-1 rounded border"
            placeholder="New column name"
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
          />
          <button
            className="w-full bg-green-600 text-white rounded py-1 hover:bg-green-700"
            onClick={handleAddColumn}
          >
            Add Column
          </button>
        </div>
      </div>
    </div>
  );
};

export default KanbanBoard; 