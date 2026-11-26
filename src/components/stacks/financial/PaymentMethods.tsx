import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import {
  PaymentMethodItem,
  EmployeeRankItem,
  ExpenseCategoryItem,
  PAYMENT_CONFIG,
  DEFAULT_PAYMENT_CONFIG,
  EXPENSE_CONFIG,
  formatPct,
} from './types';
import { SectionCardSummaryHeader, EmptySectionState, sharedStyles } from './SectionShared';

// ============================================================================
// 1. CARD DE MEIOS DE PAGAMENTO
// ============================================================================

interface PaymentMethodsCardProps {
  monthName: string;
  items: PaymentMethodItem[];
  totalAmount: number;
  formatCurrency: (val?: number) => string;
}

export const PaymentMethodsCard = memo(({
  monthName,
  items,
  totalAmount,
  formatCurrency,
}: PaymentMethodsCardProps) => (
  <>
    <Text style={sharedStyles.uberSectionHeader}>Meios de pagamento</Text>
    <View style={sharedStyles.sectionCard}>
      <SectionCardSummaryHeader
        icon="wallet-outline"
        subtitle="Distribuição dos recebimentos no período"
        totalLabel={`${items.length} forma(s) identificada(s)`}
        totalValue={formatCurrency(totalAmount)}
      />

      {items.length === 0 ? (
        <EmptySectionState message={`Nenhum pagamento registrado em ${monthName}.`} />
      ) : (
        items.map((pm, index) => {
          const cfg = PAYMENT_CONFIG[pm.method] ?? {
            ...DEFAULT_PAYMENT_CONFIG,
            label: pm.method,
          };
          const percentage = totalAmount > 0 ? (pm.amount / totalAmount) * 100 : 0;
          const isLast = index === items.length - 1;

          return (
            <View key={pm.method} style={[styles.listRowItem, isLast && styles.lastDataRow]}>
              <View style={[styles.paymentIconBox, { backgroundColor: `${cfg.color}18` }]}>
                <Ionicons name={cfg.icon} size={td(19)} color={cfg.color} />
              </View>

              <View style={styles.listRowContent}>
                <View style={styles.listRowTop}>
                  <View style={styles.listRowIdentity}>
                    <Text style={styles.metricTitle}>{cfg.label}</Text>
                    <Text style={styles.metricSubtitle}>{pm.count} transação(ões)</Text>
                  </View>
                  <View style={styles.listRowAmountWrap}>
                    <Text style={styles.metricAmount}>{formatCurrency(pm.amount)}</Text>
                    <Text style={styles.metricPercentage}>{formatPct(percentage)}</Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(percentage, 100)}%`, backgroundColor: cfg.color },
                    ]}
                  />
                </View>
              </View>
            </View>
          );
        })
      )}
    </View>
  </>
));

// ============================================================================
// 2. CARD DE RANKING DE PROFISSIONAIS
// ============================================================================

interface EmployeeRankingCardProps {
  monthName: string;
  items: EmployeeRankItem[];
  totalRevenue: number;
  formatCurrency: (val?: number) => string;
}

export const EmployeeRankingCard = memo(({
  monthName,
  items,
  totalRevenue,
  formatCurrency,
}: EmployeeRankingCardProps) => (
  <>
    <Text style={sharedStyles.uberSectionHeader}>Ranking de profissionais</Text>
    <View style={sharedStyles.sectionCard}>
      <SectionCardSummaryHeader
        icon="podium-outline"
        subtitle="Faturamento gerado por cada integrante"
        totalLabel={`${items.length} profissional(is)`}
        totalValue={formatCurrency(totalRevenue)}
      />

      {items.length === 0 ? (
        <EmptySectionState message={`Nenhum atendimento faturado em ${monthName}.`} />
      ) : (
        items.map((emp, index) => {
          const share = totalRevenue > 0 ? (emp.totalGenerated / totalRevenue) * 100 : 0;
          const isFirst = index === 0;
          const isLast = index === items.length - 1;

          return (
            <View key={emp.employeeName} style={[styles.listRowItem, isLast && styles.lastDataRow]}>
              <View style={[styles.rankBadge, isFirst && styles.rankBadgeFirst]}>
                {isFirst ? (
                  <Ionicons name="trophy" size={td(14)} color="#B7791F" />
                ) : (
                  <Text style={styles.rankBadgeText}>{index + 1}º</Text>
                )}
              </View>

              <View style={styles.listRowContent}>
                <View style={styles.listRowTop}>
                  <View style={styles.listRowIdentity}>
                    <Text style={styles.rankName} numberOfLines={1}>
                      {emp.employeeName}
                    </Text>
                    <Text style={styles.metricSubtitle}>{emp.salesCount} fechamento(s)</Text>
                  </View>
                  <View style={styles.listRowAmountWrap}>
                    <Text style={styles.rankValue}>{formatCurrency(emp.totalGenerated)}</Text>
                    <Text style={styles.metricPercentage}>{formatPct(share)} da equipe</Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(share, 100)}%`, backgroundColor: Colors.corButton },
                    ]}
                  />
                </View>
              </View>
            </View>
          );
        })
      )}
    </View>
  </>
));

// ============================================================================
// 3. CARD DE DESPESAS POR CATEGORIA
// ============================================================================

interface ExpensesCategoryCardProps {
  monthName: string;
  items: ExpenseCategoryItem[];
  totalExpenses?: number;
  categorySumTotal: number;
  formatCurrency: (val?: number) => string;
}

export const ExpensesCategoryCard = memo(({
  monthName,
  items,
  totalExpenses,
  categorySumTotal,
  formatCurrency,
}: ExpensesCategoryCardProps) => {
  const baseTotal = (totalExpenses ?? 0) > 0 ? totalExpenses! : categorySumTotal;

  return (
    <>
      <Text style={sharedStyles.uberSectionHeader}>Despesas por categoria</Text>
      <View style={sharedStyles.sectionCard}>
        <SectionCardSummaryHeader
          icon="trending-down-outline"
          iconColor="#DC4C4C"
          iconBgColor="#FEF2F2"
          subtitle="Onde os recursos foram utilizados"
          totalLabel={`${items.length} categoria(s)`}
          totalValue={formatCurrency(totalExpenses)}
          isExpense
        />

        {items.length === 0 ? (
          <EmptySectionState message={`Nenhuma despesa registrada em ${monthName}.`} />
        ) : (
          items.map((exp, index) => {
            const percentage = baseTotal > 0 ? (exp.amount / baseTotal) * 100 : 0;
            const cfg = EXPENSE_CONFIG[exp.category] ?? {
              label: exp.category,
              color: '#DC4C4C',
            };
            const isLast = index === items.length - 1;

            return (
              <View key={exp.category} style={[styles.expenseCategoryRow, isLast && styles.lastDataRow]}>
                <View style={styles.listRowTop}>
                  <View style={styles.expenseCategoryIdentity}>
                    <View style={[styles.revenueDot, { backgroundColor: cfg.color }]} />
                    <Text style={styles.metricTitle}>{cfg.label}</Text>
                  </View>
                  <View style={styles.listRowAmountWrap}>
                    <Text style={styles.expenseAmount}>- {formatCurrency(exp.amount)}</Text>
                    <Text style={styles.metricPercentage}>{formatPct(percentage)}</Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(percentage, 100)}%`, backgroundColor: cfg.color },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  listRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(11),
    paddingVertical: a(12),
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderHairLine,
  },
  listRowContent: {
    flex: 1,
    gap: a(8),
  },
  listRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: l(8),
  },
  listRowIdentity: {
    flex: 1,
    gap: a(2),
  },
  listRowAmountWrap: {
    alignItems: 'flex-end',
    gap: a(2),
  },
  lastDataRow: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  paymentIconBox: {
    width: td(38),
    height: td(38),
    borderRadius: td(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricTitle: {
    fontSize: td(13),
    fontFamily: fonts.robotoMedium,
    color: Colors.corText,
  },
  metricSubtitle: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
  },
  metricAmount: {
    fontSize: td(13),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
  },
  metricPercentage: {
    fontSize: td(11),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextSecondary,
  },
  progressTrack: {
    height: a(6),
    backgroundColor: '#F1F5F9',
    borderRadius: td(4),
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: td(4),
  },
  revenueDot: {
    width: td(9),
    height: td(9),
    borderRadius: td(5),
  },
  rankBadge: {
    width: td(30),
    height: td(30),
    borderRadius: td(15),
    backgroundColor: Colors.corButtonOff,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankBadgeFirst: {
    backgroundColor: Colors.corContainer,
  },
  rankBadgeText: {
    fontSize: td(12),
    fontFamily: fonts.robotoBold,
    color: Colors.corButton,
  },
  rankName: {
    fontSize: td(14),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextTitle,
  },
  rankValue: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: '#16A34A',
  },
  expenseCategoryRow: {
    paddingVertical: a(12),
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderHairLine,
    gap: a(8),
  },
  expenseCategoryIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(8),
  },
  expenseAmount: {
    fontSize: td(13),
    fontFamily: fonts.robotoBold,
    color: '#DC4C4C',
  },
});