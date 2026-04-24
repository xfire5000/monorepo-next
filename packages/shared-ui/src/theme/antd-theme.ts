// packages/shared-ui/src/theme/antd-theme.ts
import type { ThemeConfig } from 'antd';

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#667eea',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#3b82f6',

    // fontFamily: 'Vazirmatn, system-ui, -apple-system, sans-serif',
    fontSize: 14,

    borderRadius: 8,

    margin: 16,
    marginLG: 24,
    marginSM: 12,
    marginXS: 8,

    padding: 16,
    paddingLG: 24,
    paddingSM: 12,
    paddingXS: 8,
  },
  components: {
    Button: {
      borderRadius: 10,
      controlHeight: 38,
    },
    Card: {
      borderRadiusLG: 16,
    },
    Table: {
      borderRadius: 12,
      headerBg: '#f8fafc',
    },
    Modal: {
      borderRadiusLG: 20,
    },
    Drawer: {
      borderRadiusLG: 20,
    },
    Input: {
      borderRadius: 10,
    },
    Select: {
      borderRadius: 10,
    },
  },
};