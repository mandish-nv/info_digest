import client from "./client";

/** options: { ratio, selectedOptionValue, summaryType } */
export const summarizeText = (text, options) =>
  client.post("/summarize/text", { text, ...options }).then((r) => r.data);

export const summarizeFile = (file, { ratio, selectedOptionValue, summaryType }) => {
  const form = new FormData();
  form.append("summaryFile", file); // must match the backend multer field
  form.append("ratio", ratio);
  form.append("selectedOptionValue", selectedOptionValue);
  form.append("summaryType", summaryType);
  return client.post("/summarize/file", form).then((r) => r.data);
};
