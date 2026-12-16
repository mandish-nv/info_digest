import client from "./client";

export const getAnalytics = () => client.get("/analytics").then((r) => r.data);
