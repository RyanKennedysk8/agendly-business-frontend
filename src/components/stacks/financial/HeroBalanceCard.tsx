import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';

interface HeroBalanceCardProps {
  monthName: string;
  netProfit: number;
  profitMarginPercent: number;
  grossRevenue: number;
  totalExpenses: number;
  hideValues: boolean;
  formatCurrency: (val?: number) => string;
}

export const HeroBalanceCard = memo(({
  monthName,
  netProfit,
  profitMarginPercent,
  grossRevenue,
  totalExpenses,
  hideValues,
  formatCurrency,
}: HeroBalanceCardProps) => {
  const isPositive = netProfit >= 0;

  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <Text style={styles.heroLabel}>RESULTADO DO PERÍODO · {monthName.toUpperCase()}</Text>
        <View style={[styles.marginBadge, !isPositive && styles.marginBadgeNegative]}>
          <Ionicons
            name={isPositive ? 'trending-up' : 'trending-down'}
            size={td(13)}
            color={isPositive ? '#22C55E' : '#EF4444'}
          />
          <Text style={[styles.marginBadgeText, !isPositive && styles.marginBadgeTextNegative]}>
            {hideValues ? '••%' : `${profitMarginPercent}% margem`}
          </Text>
        </View>
      </View>

      <Text style={[styles.heroNetValue, !isPositive && styles.heroNetValueNegative]}>
        {formatCurrency(netProfit)}
      </Text>

      <Text style={styles.heroDescription}>
        {isPositive ? 'Resultado positivo no período' : 'Atenção: despesas acima das receitas'}
      </Text>

      <View style={styles.heroDivider} />

      <View style={styles.heroFlowRow}>
        <View style={styles.heroFlowItem}>
          <View style={[styles.flowIconCircle, styles.flowIconIncomeBg]}>
            <Ionicons name="arrow-up" size={td(15)} color="#22C55E" />
          </View>
          <View style={styles.flowTextContainer}>
            <Text style={styles.flowItemLabel}>Faturamento Bruto</Text>
            <Text style={styles.flowIncomeValue} numberOfLines={1}>
              + {formatCurrency(grossRevenue)}
            </Text>
          </View>
        </View>

        <View style={styles.heroVerticalLine} />

        <View style={styles.heroFlowItem}>
          <View style={[styles.flowIconCircle, styles.flowIconExpenseBg]}>
            <Ionicons name="arrow-down" size={td(15)} color="#EF4444" />
          </View>
          <View style={styles.flowTextContainer}>
            <Text style={styles.flowItemLabel}>Gastos / Saídas</Text>
            <Text style={styles.flowExpenseValue} numberOfLines={1}>
              - {formatCurrency(totalExpenses)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: '#1b1b1b',
    borderRadius: td(16),
    padding: l(15),
    marginBottom: a(18),
  
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: td(10),
    fontFamily: fonts.robotoBold,
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  marginBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(4),
    backgroundColor: 'rgba(34, 197, 94, 0.18)',
    paddingHorizontal: l(5),
    paddingVertical: a(3),
    borderRadius: td(12),
  },
  marginBadgeNegative: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  marginBadgeText: {
    fontSize: td(11),
    fontFamily: fonts.robotoBold,
    color: '#22C55E',
  },
  marginBadgeTextNegative: {
    color: '#EF4444',
  },
  heroNetValue: {
    fontSize: td(30),
    fontFamily: fonts.robotoBold,
    color: Colors.white,
    marginTop: a(12),
    marginBottom: a(3),
    letterSpacing: -0.5,
  },
  heroNetValueNegative: {
    color: '#F87171',
  },
  heroDescription: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: '#A1A1AA',
    marginBottom: a(4),
  },
  heroDivider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: a(12),
  },
  heroFlowRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroFlowItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(10),
  },
  flowTextContainer: {
    flex: 1,
  },
  flowIconCircle: {
    width: td(32),
    height: td(32),
    borderRadius: td(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  flowIconIncomeBg: {
    backgroundColor: 'rgba(34, 197, 94, 0.18)',
  },
  flowIconExpenseBg: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
  },
  flowItemLabel: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: '#94A3B8',
  },
  flowIncomeValue: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: '#22C55E',
    marginTop: a(1),
  },
  flowExpenseValue: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: '#EF4444',
    marginTop: a(1),
  },
  heroVerticalLine: {
    width: 1,
    height: a(32),
    backgroundColor: '#334155',
    marginHorizontal: l(12),
  },
});