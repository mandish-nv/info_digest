import client from "./client";

export const createSummary = (data) => client.post("/summaries", data).then((r) => r.data);

export const attachSummaryFile = (id, file) => {
  const form = new FormData();
  form.append("summaryFile", file);
  return client.post(`/summaries/${id}/file`, form).then((r) => r.data);
};

export const updateFeedback = (id, rating) =>
  client.patch(`/summaries/${id}/feedback`, { rating }).then((r) => r.data);
