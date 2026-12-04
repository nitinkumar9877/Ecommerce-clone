import axios from "axios";

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

if (!apiUrl) {
    throw new Error(
        "API URL is not defined in the environment variables."
    );
}
const api = axios.create({
    baseURL: apiUrl.endsWith("/")
        ? apiUrl
        : `${apiUrl}/`,
});

export default api;