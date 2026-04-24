declare namespace Express {
	interface Request {
		user?: {
			userId: string
			email: string
			name: string
			role: string
			permissions: string[]
			subsystems: string[]
		}
	}
}
