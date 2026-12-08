import { createContext, useContext, useMemo, useState } from 'react';

const PeriodContext = createContext(null);

/** Mês/ano selecionado, compartilhado entre dashboard e lançamentos (RN009). */
export function PeriodProvider({ children }) {
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const value = useMemo(() => ({
    period,
    setPeriod,
    shift: (delta) => setPeriod(({ month, year }) => {
      const idx = year * 12 + (month - 1) + delta;
      return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
    }),
  }), [period]);
  return <PeriodContext.Provider value={value}>{children}</PeriodContext.Provider>;
}

export const usePeriod = () => useContext(PeriodContext);
