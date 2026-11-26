import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Share,
} from 'react-native';
import { Stack } from 'expo-router';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { useMyCompany } from '@/hooks/useMyCompany';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';

import {
  ViewFilterMode,
  CURRENCY_FORMATTER,
  HeroBalanceCard,
  OperationalKpiGrid,
  RevenueCompositionSection,
  PaymentMethodsCard,
  EmployeeRankingCard,
  ExpensesCategoryCard,
  FilterSheetModal,
  OptionsSheetModal,
} from '@/components/stacks/financial';

export default function FinanceiroDashboardScreen() {
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [viewFilter, setViewFilter] = useState<ViewFilterMode>('ALL');
  const [hideValues, setHideValues] = useState(false);
  const [isFilterModalVisible, setFilterModalVisible] = useState(false);
  const [isOptionsModalVisible, setOptionsModalVisible] = useState(false);

  const selectedYear = selectedDate.getFullYear();
  const selectedMonth = selectedDate.getMonth();

  const { data: company } = useMyCompany();
  const { data: summary, isLoading, refetch, isRefetching } = useFinancialSummary(
    selectedYear,
    selectedMonth,
    company?.id
  );

  const handleSelectMonth = useCallback((year: number, month: number) => {
    setSelectedDate(new Date(year, month, 1));
  }, []);

  const handleResetToCurrentMonth = useCallback(() => {
    const now = new Date();
    setSelectedDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setOptionsModalVisible(false);
  }, []);

  const formatCurrency = useCallback(
    (val?: number) => {
      if (hideValues) return 'R$ ••••';
      return CURRENCY_FORMATTER.format(val ?? 0);
    },
    [hideValues]
  );

  const monthNameOnly = useMemo(() => {
    const raw = selectedDate.toLocaleDateString('pt-BR', { month: 'long' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [selectedDate]);

  const periodRangeLabel = useMemo(() => {
    const shortMonth = selectedDate
      .toLocaleDateString('pt-BR', { month: 'short' })
      .replace('.', '');
    const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    return `1 de ${shortMonth}. – ${lastDay} de ${shortMonth}.`;
  }, [selectedDate, selectedYear, selectedMonth]);

  const handleShareSummary = useCallback(async () => {
    setOptionsModalVisible(false);
    if (!summary) return;

    const message =
      `📊 *Balanço Financeiro - ${monthNameOnly}/${selectedYear}*\n\n` +
      `✅ *Faturamento Bruto:* ${CURRENCY_FORMATTER.format(summary.grossRevenue)}\n` +
      `🔻 *Gastos / Saídas:* ${CURRENCY_FORMATTER.format(summary.totalExpenses)}\n` +
      `💰 *Saldo Líquido:* ${CURRENCY_FORMATTER.format(summary.netProfit)} (${summary.profitMarginPercent}% margem)\n\n` +
      `🧾 *Vendas Realizadas:* ${summary.totalSalesCount}\n` +
      `🏷️ *Ticket Médio:* ${CURRENCY_FORMATTER.format(summary.averageTicket)}`;

    try {
      await Share.share({ message });
    } catch {
      // Silencia cancelamento nativo
    }
  }, [summary, monthNameOnly, selectedYear]);

  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // Ordenação e somatórios memoizados
  const processedLists = useMemo(() => {
    const paymentMethods = summary?.paymentMethods ?? [];
    const paymentTotal = paymentMethods.reduce((acc, item) => acc + (item.amount ?? 0), 0);
    const sortedPaymentMethods = [...paymentMethods].sort((a, b) => b.amount - a.amount);

    const employeeRanking = summary?.employeeRanking ?? [];
    const employeeRevenueTotal = employeeRanking.reduce(
      (acc, item) => acc + (item.totalGenerated ?? 0),
      0
    );
    const sortedEmployeeRanking = [...employeeRanking].sort(
      (a, b) => b.totalGenerated - a.totalGenerated
    );

    const expenseCategories = summary?.expensesByCategory ?? [];
    const expenseCategoryTotal = expenseCategories.reduce(
      (acc, item) => acc + (item.amount ?? 0),
      0
    );
    const sortedExpenseCategories = [...expenseCategories].sort((a, b) => b.amount - a.amount);

    return {
      paymentTotal,
      sortedPaymentMethods,
      employeeRevenueTotal,
      sortedEmployeeRanking,
      expenseCategoryTotal,
      sortedExpenseCategories,
    };
  }, [summary]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={
          {
            headerShown: true,
            headerType: 'financialMonth',
            financialParams: {
              selectedDate,
              onSelectMonth: handleSelectMonth,
              hasActiveFilter: viewFilter !== 'ALL',
              onPressFilter: () => setFilterModalVisible(true),
              onPressOptions: () => setOptionsModalVisible(true),
              onResetToCurrentMonth: handleResetToCurrentMonth,
            },
          } as any
        }
      />

      {isLoading ? (
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color={Colors.corButton} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              tintColor={Colors.corButton}
              colors={[Colors.corButton]}
            />
          }
        >
          {/* HERO CARD */}
          <Text style={styles.uberMainHeader}>Ganhos</Text>
          <HeroBalanceCard
            monthName={monthNameOnly}
            netProfit={summary?.netProfit ?? 0}
            profitMarginPercent={summary?.profitMarginPercent ?? 0}
            grossRevenue={summary?.grossRevenue ?? 0}
            totalExpenses={summary?.totalExpenses ?? 0}
            hideValues={hideValues}
            formatCurrency={formatCurrency}
          />

          {/* BLOCOS DE RECEITA E EQUIPE */}
          {viewFilter !== 'EXPENSES_ONLY' && (
            <>
              <OperationalKpiGrid
                averageTicket={summary?.averageTicket}
                totalSalesCount={summary?.totalSalesCount}
                totalTips={summary?.totalTips}
                totalDiscounts={summary?.totalDiscounts}
                hideValues={hideValues}
                formatCurrency={formatCurrency}
              />

              <RevenueCompositionSection
                monthName={monthNameOnly}
                periodRangeLabel={periodRangeLabel}
                servicesRevenue={summary?.servicesRevenue ?? 0}
                productsRevenue={summary?.productsRevenue ?? 0}
                formatCurrency={formatCurrency}
                onPressShare={handleShareSummary}
                onPressBanner={() => setOptionsModalVisible(true)}
              />

              <PaymentMethodsCard
                monthName={monthNameOnly}
                items={processedLists.sortedPaymentMethods}
                totalAmount={processedLists.paymentTotal}
                formatCurrency={formatCurrency}
              />

              <EmployeeRankingCard
                monthName={monthNameOnly}
                items={processedLists.sortedEmployeeRanking}
                totalRevenue={processedLists.employeeRevenueTotal}
                formatCurrency={formatCurrency}
              />
            </>
          )}

          {/* BLOCO DE DESPESAS */}
          {viewFilter !== 'REVENUE_ONLY' && (
            <ExpensesCategoryCard
              monthName={monthNameOnly}
              items={processedLists.sortedExpenseCategories}
              totalExpenses={summary?.totalExpenses}
              categorySumTotal={processedLists.expenseCategoryTotal}
              formatCurrency={formatCurrency}
            />
          )}
        </ScrollView>
      )}

      {/* MODAIS DE AÇÃO */}
      <FilterSheetModal
        visible={isFilterModalVisible}
        viewFilter={viewFilter}
        onSelectFilter={setViewFilter}
        onClose={() => setFilterModalVisible(false)}
      />

      <OptionsSheetModal
        visible={isOptionsModalVisible}
        hideValues={hideValues}
        monthName={monthNameOnly}
        onToggleHideValues={() => setHideValues((prev) => !prev)}
        onShareSummary={handleShareSummary}
        onResetMonth={handleResetToCurrentMonth}
        onClose={() => setOptionsModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loadingCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: l(16),
    paddingBottom: a(48),
  },
  uberMainHeader: {
    fontSize: td(28),
    fontFamily: fonts.robotoBold,
    color: '#000000',
    letterSpacing: -0.6,
    marginBottom: a(12),
  },
});