import axios from "axios";

const api = axios.create({
    baseURL:"https://expense-dashboard-ewqe.onrender.com/api/v1",
    withCredentials:true
});

export default api;