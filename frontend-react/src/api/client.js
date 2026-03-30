// src/api/client.js
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8000/api",
});

export const fetchStats = () => API.get("/stats");
export const fetchEvents = () => API.get("/events");
export const fetchAlerts = () => API.get("/alerts");
export const fetchTimeline = () => API.get("/stats/timeline");
export const fetchBaseline = () => API.get("/baseline");
// RESOLVE ALERT
export const resolveAlert = (id) =>
  API.patch(`/alerts/${id}/resolve`);

export default API;