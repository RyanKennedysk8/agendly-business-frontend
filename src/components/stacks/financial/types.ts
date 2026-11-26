import React from 'react';
import { Ionicons } from '@expo/vector-icons';

export type ViewFilterMode = 'ALL' | 'REVENUE_ONLY' | 'EXPENSES_ONLY';
export type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

export interface PaymentMethodItem {
  method: string;
  amount: number;
  count: number;
}

export interface EmployeeRankItem {
  employeeName: string;
  totalGenerated: number;
  salesCount: number;
}

export interface ExpenseCategoryItem {
  category: string;
  amount: number;
}

export interface PaymentConfigItem {
  label: string;
  color: string;
  icon: IoniconsName;
}

export const CURRENCY_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export const formatPct = (val: number): string => `${val.toFixed(1).replace('.', ',')}%`;

export const PAYMENT_CONFIG: Record<string, PaymentConfigItem> = {
  PIX: { label: 'PIX', color: '#10B981', icon: 'qr-code-outline' },
  CREDIT_CARD: { label: 'Cartão de Crédito', color: '#3B82F6', icon: 'card-outline' },
  DEBIT_CARD: { label: 'Cartão de Débito', color: '#8B5CF6', icon: 'card-outline' },
  CASH: { label: 'Dinheiro', color: '#F59E0B', icon: 'cash-outline' },
};

export const DEFAULT_PAYMENT_CONFIG: PaymentConfigItem = {
  label: 'Outros',
  color: '#64748B',
  icon: 'wallet-outline',
};

export const EXPENSE_CONFIG: Record<string, { label: string; color: string }> = {
  SUPPLIES: { label: 'Produtos / Insumos', color: '#D97706' },
  OPERATIONAL: { label: 'Operacional / Loja', color: '#64748B' },
  UTILITIES: { label: 'Contas Fixas', color: '#8B5CF6' },
  OTHER: { label: 'Outras Despesas', color: '#DC4C4C' },
};

export const FILTER_OPTIONS: { id: ViewFilterMode; label: string; icon: IoniconsName }[] = [
  { id: 'ALL', label: 'Visão Completa (Receitas e Gastos)', icon: 'layers-outline' },
  { id: 'REVENUE_ONLY', label: 'Foco apenas em Receitas & Equipe', icon: 'trending-up-outline' },
  { id: 'EXPENSES_ONLY', label: 'Foco apenas em Gastos & Saídas', icon: 'trending-down-outline' },
];