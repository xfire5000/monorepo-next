// packages/shared-ui/src/providers/AntdProvider.tsx
'use client'

import { StyleProvider } from '@ant-design/cssinjs'
import { App as AntdApp, ConfigProvider } from 'antd'
import { useEffect, useState } from 'react'
import { antdTheme } from '../theme/antd-theme'

interface AntdProviderProps {
	children: React.ReactNode
	direction?: 'rtl' | 'ltr'
}

export function AntdProvider({ children, direction = 'rtl' }: AntdProviderProps) {
	const [mounted, setMounted] = useState(false)

	useEffect(() => {
		setMounted(true)
		document.documentElement.setAttribute('dir', direction)
		document.documentElement.setAttribute('lang', direction === 'rtl' ? 'fa' : 'en')
	}, [direction])

	if (!mounted) {
		return null
	}

	return (
		<StyleProvider hashPriority="high">
			<ConfigProvider theme={antdTheme} direction={direction}>
				<AntdApp>{children}</AntdApp>
			</ConfigProvider>
		</StyleProvider>
	)
}
