import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	/* config options here */
	async rewrites() {
		return []
	},

	env: {
		NEXT_PUBLIC_API_GATEWAY: process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:8080',
		NEXT_PUBLIC_API_TIMEOUT: process.env.API_TIMEOUT || '30000',
	},

	compiler: {
		removeConsole: process.env.NODE_ENV === 'production',
	},

	turbopack: {
		debugIds: true,
	},
}

export default nextConfig
