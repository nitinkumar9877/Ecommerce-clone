export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
    const data = error?.response?.data;
    if (typeof data === "string" && data.trim()) return data;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (error?.code === "ECONNABORTED") {
        return "The request timed out. Please try again.";
    }
    if (!error?.response && error?.message === "Network Error") {
        return "You appear to be offline. Check your connection and try again.";
    }
    return error?.message || fallback;
}
