import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';

export interface FinancialSummary {
  grossRevenue: number;
  totalExpenses: number;
  netProfit: number;
  profitMarginPercent: number;
  totalSalesCount: number;
  averageTicket: number;
  totalDiscounts: number;
  totalTips: number;
  servicesRevenue: number;
  productsRevenue: number;
  paymentMethods: {
    method: string;
    amount: number;
    count: number;
    percentage: number;
  }[];
  employeeRanking: {
    employeeName: string;
    totalGenerated: number;
    salesCount: number;
  }[];
  expensesByCategory: {
    category: string;
    amount: number;
    percentage: number;
  }[];
}

const formatLocalISO = (date: Date) => {
  const yyyy = date.getFullYear();
  const MM = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${yyyy}-${MM}-${dd}T${hh}:${mm}:${ss}`;
};

export const getMonthDateRange = (year: number, month: number) => {
  // Primeiro dia do mês às 00:00:00
  const start = new Date(year, month, 1, 0, 0, 0);
  // Dia 0 do mês seguinte = último dia do mês atual às 23:59:59
  const end = new Date(year, month + 1, 0, 23, 59, 59);

  return {
    start: formatLocalISO(start),
    end: formatLocalISO(end),
  };
};

export const useFinancialSummary = (year: number, month: number, companyId?: string | null) => {
  const { start, end } = getMonthDateRange(year, month);

  return useQuery({
    // Cache isolado por Ano e Mês (se o usuário voltar para Setembro e depois Outubro, a leitura é instantânea)
    queryKey: ['financial-summary', year, month, companyId],
    queryFn: async () => {
      const { data } = await api.get<FinancialSummary>('/financial/summary', {
        params: {
          ...(companyId ? { companyId } : {}),
          start,
          end,
        },
      });
      return data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutos de cache em memória
  });
};