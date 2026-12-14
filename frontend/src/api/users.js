import client from "./client";

export const listUsers = () => client.get("/users").then((r) => r.data);
export const getUser = (id) => client.get(`/users/${id}`).then((r) => r.data);
export const getUserSummaries = (id) => client.get(`/users/${id}/summaries`).then((r) => r.data);
export const setAdminAccess = (id, adminAccess) =>
  client.patch(`/users/${id}/admin-access`, { adminAccess }).then((r) => r.data);
