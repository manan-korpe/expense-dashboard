import axios from "./axios.js";

export async function addTransactionApi(data) {
  try {
    const response = await axios.post("/transaction", data);
    return response?.data?.data?.newTransaction;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Something want wrong");
  }
}

export async function getTransactionApi() {
  try {
    const response = await axios.get("/transaction");
    const updateData = response?.data?.data?.transactionHistory.map((val) => {
      return {
        ...val,
        date: String(val?.createdAt).split("T")[0],
      };
    });
    return updateData;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Something want wrong");
  }
}

export async function putTransactionApi(id, data) {
  try {
    const response = await axios.post(`/transaction/${id}`, data, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response?.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Something want wrong");
  }
}

export async function deleteTransactionApi(id) {
  try {
    const response = await axios.delete(`/transaction/${id}`);
    return response?.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Something want wrong");
  }
}
