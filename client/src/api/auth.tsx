import axios from "./axios.js";

export async function registerApi(data){
    try {
        const response = await axios.post("/register",data);
        return response?.data;
    } catch (error) {
        throw new Error(error?.response?.data?.message || "Something want wrong");
    }
}

export async function loginApi(data){
    try {
        const response = await axios.post("/login",data);
        console.log(response );
        return response.data.data;
    } catch (error) {
        throw new Error(error?.response?.data?.message || "Something want wrong");
    }
}

export async function logoutApi(){
    try {
        const response = await axios.get("/logout");
        return response.data.data;
    } catch (error) {
        throw new Error(error?.response?.data?.message || "Something want wrong");
    }
}

export async function isMeApi(){
    try {
        const response = await axios.get("/isMe");
        return response.data.data;
    } catch (error) {
        throw new Error(error?.response?.data?.message || "Something want wrong");
    }
}

export async function updateAdminApi(data){
    try {
        const response = await axios.put("/profile",data);
        return response?.data?.data?.profile;
    } catch (error) {
        throw new Error(error?.response?.data?.message || "Something want wrong");
    }
} 

export async function deleteAdminApi(){
    try {
        const response = await axios.delete("/profile");
        return response?.data?.data?.message;
    } catch (error) {
        throw new Error(error?.response?.data?.message || "Something want wrong");
    }
} 