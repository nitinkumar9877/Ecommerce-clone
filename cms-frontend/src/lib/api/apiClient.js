import axios from 'axios';
import { env } from '@/config/env';

export const apiClient = axios.create({
    baseURL: env.API_URL,
    withCredentials: true,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
    },
});