// packages/shared-ui/src/providers/RootProvider.tsx
'use client'

import '../styles/globals.css'
import { AntdProvider } from './AntdProvider'

export interface RootProviderProps {
	children: React.ReactNode
	direction?: 'rtl' | 'ltr'
}

export function RootProvider({ children, direction = 'rtl' }: RootProviderProps) {
	return <AntdProvider direction={direction}>{children}</AntdProvider>
}
