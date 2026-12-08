import { useMemo } from 'react';
import { useTheme } from '../contexts/ThemeContext';

/** Recharts precisa de cores concretas: lemos os tokens CSS do tema atual. */
export function useChartColors() {
  const { theme } = useTheme();
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const v = (name) => css.getPropertyValue(name).trim();
    return {
      income: v('--chart-income'),
      expense: v('--chart-expense'),
      line: v('--primary'),
      grid: v('--border'),
      text: v('--text-3'),
      surface: v('--surface'),
      positive: v('--income'),
      negative: v('--expense'),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
}
