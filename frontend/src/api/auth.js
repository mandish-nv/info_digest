import client from "./client";

export const register = (data) => client.post("/auth/register", data).then((r) => r.data);
export const login = (credentials) => client.post("/auth/login", credentials).then((r) => r.data);
export const getMe = () => client.get("/auth/me").then((r) => r.data);
