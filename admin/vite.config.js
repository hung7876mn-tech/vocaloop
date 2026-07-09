import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const apiProxyTarget = 'http://localhost:3000'
const apiRoutes = [
    '/auth',
    '/users',
    '/vocabulary-sets',
    '/vocabularies',
    '/games',
    '/dashboard',
    '/ponyo',
    '/ranked',
    '/uploads',
    '/friendships',
    '/collaborative',
    '/socket.io',
]
const wsRoutes = ['/collaborative', '/socket.io']

export default defineConfig({
    plugins: [react()],
    server: {
        host: true,
        port: 5500,
        allowedHosts: true,
        proxy: Object.fromEntries(
            apiRoutes.map((route) => [
                route,
                {
                    target: apiProxyTarget,
                    changeOrigin: true,
                    secure: false,
                    ws: wsRoutes.includes(route),
                },
            ])
        ),
    }
})
