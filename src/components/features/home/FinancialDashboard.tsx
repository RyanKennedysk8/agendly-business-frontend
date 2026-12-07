// src/components/features/home/FinancialDashboard.tsx
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { td, a, l } from '@/constants/responsive';
import { Colors } from '@/colors/color';
import { fonts } from '@/assets/fonts/fonts';

interface FinancialDashboardProps {
  revenue: number;
  expenses: number;
  netProfit?: number;
  monthLabel?: string;
  isLoading?: boolean;
  onViewDetails: () => void;
}

export const FinancialDashboard: React.FC<FinancialDashboardProps> = ({
  revenue,
  expenses,
  netProfit,
  monthLabel, 
  isLoading = false,
  onViewDetails,
}) => {
  // Usa o netProfit vindo direto do backend ou calcula (revenue - expenses) como fallback
  const profit = useMemo(() => {
    return typeof netProfit === 'number' ? netProfit : revenue - expenses;
  }, [netProfit, revenue, expenses]);

  // Descobre o nome do mês atual automaticamente caso não seja passado via prop
  const currentMonthName = useMemo(() => {
    if (monthLabel) return monthLabel;
    const raw = new Date().toLocaleDateString('pt-BR', { month: 'long' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [monthLabel]);

  const formatCurrency = (value: number) => {
    return (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <View style={styles.section}>
      <Pressable style={styles.sectionHeaderRow} onPress={onViewDetails} hitSlop={8}>
        <Text style={styles.sectionTitle}>{`Controle Financeiro - ${currentMonthName}`}</Text>
        <Ionicons name="chevron-forward" size={td(18)} color={Colors.corScreenDisable} />
      </Pressable>

      <Pressable style={styles.financialGrid} onPress={onViewDetails}>
        <View style={[styles.financeCard, styles.profitCard]}>
          <View style={styles.profitHeaderRow}>
            <Text style={styles.financeLabelWhite}>Lucro Líquido</Text>
            {isLoading && <ActivityIndicator size="small" color="#FFFFFF" />}
          </View>
          <Text style={[styles.financeValueWhite, profit < 0 && { color: '#F87171' }]}>
            {formatCurrency(profit)}
          </Text>
        </View>

        <View style={styles.financeRow}>
          <View style={[styles.financeCard, styles.subCard]}>
            <View style={styles.financeIconRow}>
              <Ionicons name="arrow-up-circle" size={td(20)} color="#2E7D32" />
              <Text style={styles.financeLabel}>Faturamento</Text>
            </View>
            <Text style={styles.financeValueGreen} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(revenue)}
            </Text>
          </View>

          <View style={[styles.financeCard, styles.subCard]}>
            <View style={styles.financeIconRow}>
              <Ionicons name="arrow-down-circle" size={td(20)} color="#D32F2F" />
              <Text style={styles.financeLabel}>Despesas</Text>
            </View>
            <Text style={styles.financeValueRed} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(expenses)}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: a(20),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: a(16),
    marginHorizontal: l(5),
  },
  sectionTitle: {
    fontSize: td(16),
    fontFamily: fonts.robotoMedium,
    color: Colors.corText,
  },
  financialGrid: {
    gap: a(12),
  },
  financeRow: {
    flexDirection: 'row',
    gap: l(12),
  },
  financeCard: {
    backgroundColor: Colors.white,
    borderRadius: td(16),
    padding: td(20),
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
  },
  profitCard: {
    backgroundColor: Colors.corScreen,
    width: '100%',
  },
  profitHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: a(4),
  },
  subCard: {
    flex: 1,
  },
  financeIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: a(8),
    gap: l(6),
  },
  financeLabelWhite: {
    fontSize: td(14),
    color: '#94A3B8',
    fontFamily:fonts.robotoMedium,
  },
  financeValueWhite: {
    fontSize: td(32),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  financeLabel: {
    fontSize: td(13),
    color: '#64748B',
    fontFamily:fonts.robotoMedium,
  },
  financeValueGreen: {
    fontSize: td(20),
    fontWeight: '700',
    color: '#2E7D32',
  },
  financeValueRed: {
    fontSize: td(20),
    fontWeight: '700',
    color: '#D32F2F',
  },
});