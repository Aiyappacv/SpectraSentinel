import { createContext, useContext, useMemo, useState, ReactNode } from 'react';
import { Theme, ThemeProvider as MuiThemeProvider, CssBaseline } from '@mui/material';
import { lightTheme, darkTheme } from '../theme';

type Mode = 'light' | 'dark';

interface ThemeContextType {
  mode: Mode;
  theme: Theme;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'light',
  theme: lightTheme,
  toggleMode: () => undefined
});

export function ThemeContextProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => {
    const stored = localStorage.getItem('iam_theme') as Mode | null;
    if (stored === 'light' || stored === 'dark') return stored;
    return 'light';
  });

  const theme = useMemo(() => (mode === 'light' ? lightTheme : darkTheme), [mode]);

  const value = useMemo(
    () => ({
      mode,
      theme,
      toggleMode: () => {
        setMode((current) => {
          const next: Mode = current === 'light' ? 'dark' : 'light';
          localStorage.setItem('iam_theme', next);
          return next;
        });
      }
    }),
    [mode, theme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
}

export const useThemeMode = () => useContext(ThemeContext);
