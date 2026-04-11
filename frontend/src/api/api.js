import axios from "axios";

const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl) return "http://localhost:5000/api";
  
  // Ensure the URL ends with /api
  return envUrl.endsWith("/api") ? envUrl : `${envUrl}/api`;
};

const API_BASE = getApiBase();

console.log("🔗 SecondBrain API initialized at:", API_BASE);

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000,
});

// ===== User ID (stored in localStorage) =====
export function getUserId() {
  let userId = localStorage.getItem("secondbrain_user_id");
  if (!userId) {
    userId = "user_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    localStorage.setItem("secondbrain_user_id", userId);
  }
  return userId;
}

// ===== Notes API =====
export async function createNote({ title, subject, content }) {
  const res = await api.post("/notes", {
    userId: getUserId(),
    title,
    subject,
    content,
  });
  return res.data;
}

export async function uploadPDF(formData) {
  formData.append("userId", getUserId());
  const res = await api.post("/notes/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function getAllNotes() {
  const res = await api.get("/notes", {
    params: { userId: getUserId() },
  });
  return res.data;
}

export async function getNote(id) {
  const res = await api.get(`/notes/${id}`);
  return res.data;
}

export async function deleteNote(id) {
  const res = await api.delete(`/notes/${id}`);
  return res.data;
}

export async function markRevised(id) {
  const res = await api.patch(`/notes/${id}/revise`);
  return res.data;
}

// ===== Revision API =====
export async function getTodayRevisions() {
  const res = await api.get("/revision/today", {
    params: { userId: getUserId() },
  });
  return res.data;
}

export async function getRevisionStats() {
  const res = await api.get("/revision/stats", {
    params: { userId: getUserId() },
  });
  return res.data;
}

// Get quiz for a note
export const getQuiz = async (id) => {
  const response = await api.get(`/notes/${id}/quiz`);
  return response.data;
};

// Submit quiz answers
export const submitQuiz = async (id, payload) => {
  const response = await api.post(`/notes/${id}/quiz/grade`, payload);
  return response.data;
};

export default api;
