// packages/shared-ui/src/index.ts
import clsx, { ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export type { RootProviderProps } from './providers/RootProvider'

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs))
}
