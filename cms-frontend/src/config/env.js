const apiUrl = () => {
    let apiUrl = process.env.API_URL || 'http://localhost:3000/api/';
    if (!apiUrl.endsWith('/')) {
        apiUrl += '/';
    }
    if (!apiUrl.endsWith('/api/')) {
        apiUrl += 'api/';
    }
    return apiUrl;
};

export const env = {
    API_URL: apiUrl(),
};