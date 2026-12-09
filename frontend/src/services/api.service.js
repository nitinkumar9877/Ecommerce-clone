import axios from 'axios';

const API_URL = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:2222/api/';
    if (!baseUrl.endsWith('/')) {
        baseUrl += '/';
    }
    return baseUrl;
};

export const api = axios.create({
    baseURL: API_URL(),
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});