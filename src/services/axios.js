import axios from "axios";

// Override with REACT_APP_API_URL to develop without touching the live data.
export const API_URL =
  process.env.REACT_APP_API_URL || "https://princesss.store/api/canva";

export const getAllLeads = async () => {
  const { data } = await axios.get(`${API_URL}/getAll`);
  if (!Array.isArray(data)) throw new Error("Unexpected response");
  return data;
};

export const getDeletedLeads = async () => {
  const { data } = await axios.get(`${API_URL}/deleted`);
  // A server without this endpoint answers with an HTML page.
  if (!Array.isArray(data)) throw new Error("Unexpected response");
  return data;
};

export const createLeads = async (canva) => {
  const { data } = await axios.post(`${API_URL}/create`, canva);
  return data;
};

// `canva` may hold only the changed fields: the server leaves the rest as is.
export const updateLeads = async (_id, canva) => {
  const { data } = await axios.patch(`${API_URL}/update`, { _id, canva });
  return data;
};

// Soft delete: the server hides the lead and keeps it in the database.
export const deleteLead = async (_id) => {
  const { data } = await axios.delete(
    `${API_URL}/delete/${encodeURIComponent(_id)}`
  );
  return data;
};

export const restoreLead = (_id) => updateLeads(_id, { deletedAt: null });

export const downloadExcel = async (onlyActive) => {
  const { data } = await axios.get(`${API_URL}/download-excel`, {
    params: { state: onlyActive },
    responseType: "blob",
  });
  return data;
};
