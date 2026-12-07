import React, { useCallback, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, ActivityIndicator, Text, RefreshControl } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Stack, useRouter } from 'expo-router';

import { QuickActionsPanel } from '@/components/features/home/QuickActionsPanel';
import { FinancialDashboard } from '@/components/features/home/FinancialDashboard';
import { DailyQueue } from '@/components/features/home/DailyQueue';
import { QuickScheduleCard } from '@/components/features/home/QuickScheduleCard';

import { l, a, td } from '@/constants/responsive';
import { Colors } from '@/colors/color';
import { QUICK_ACTIONS } from '@/mocks/home';
import { fonts } from '@/assets/fonts/fonts';

import { useDailyQueue } from '@/hooks/useDailyQueue';
import { useMyCompany } from '@/hooks/useMyCompany';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { useManualAppointmentStore } from '@/store/useManualAppointmentStore';
import { useAppointmentDetailStore } from '@/store/useAppointmentDetailStore';

export default function HomeScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  // Competência do mês atual para o resumo financeiro da Home
  const { currentYear, currentMonth, monthName } = useMemo(() => {
    const now = new Date();
    const rawMonth = now.toLocaleDateString('pt-BR', { month: 'long' });
    return {
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth(),
      monthName: rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1),
    };
  }, []);

  const { data: company } = useMyCompany();

  // Hook da Fila do Dia
  const { 
    data: queueData = [], 
    isLoading: isQueueLoading, 
    refetch: refetchQueue 
  } = useDailyQueue();

  // Hook do Resumo Financeiro Real do Mês Vigente
  const { 
    data: financialSummary, 
    isLoading: isFinancialLoading, 
    refetch: refetchFinancial 
  } = useFinancialSummary(currentYear, currentMonth, company?.id);

  // Atualiza Fila e Financeiro simultaneamente ao puxar a tela para baixo
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchQueue(), refetchFinancial()]);
    setRefreshing(false);
  }, [refetchQueue, refetchFinancial]);

  const handleActionPress = (route: string) => router.push(route as any);
  const handleViewQueue = () => router.push('/(main)/(stack)/pendencias' as any);
  // Leva direto para a Stack de Balanço Financeiro ao clicar no card da Home
  const handleViewFinance = () => router.push('/(main)/(stack)/financeiro' as any);

  const handleManualSchedule = () => {
    useManualAppointmentStore.getState().initForm();
    router.push('/(shared)/novo-agendamento/' as any);
  }; 

  const handleOpenAppointmentDetail = (appt: any) => {
          useAppointmentDetailStore.getState().setSelectedAppointment(appt);
          router.push('/(shared)/agendamento-detalhe' as any);
  }; 

  return (
    <View style={styles.container}>
      <StatusBar barStyle={'dark-content'} />

      <Stack.Screen 
        options={{
          headerType: 'home',
          homeHeaderParams: {
            userName: 'Ryan Kennedy',
          },
        } as any}
      />

      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[Colors.corButton]}
            tintColor={Colors.corButton}
          />
        } 
      >
        <Animated.View entering={FadeInDown.delay(100).duration(400).springify()}>
          <QuickActionsPanel actions={QUICK_ACTIONS} onActionPress={handleActionPress} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(400).springify()}>
          <QuickScheduleCard onPress={handleManualSchedule} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400).springify()}>
          <FinancialDashboard 
            revenue={financialSummary?.grossRevenue ?? 0} 
            expenses={financialSummary?.totalExpenses ?? 0}
            netProfit={financialSummary?.netProfit ?? 0}
            monthLabel={monthName}
            isLoading={isFinancialLoading && !refreshing}
            onViewDetails={handleViewFinance}  
          />
        </Animated.View>
        
        <Animated.View entering={FadeInDown.delay(300).duration(400).springify()}>
          {isQueueLoading && !refreshing ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={Colors.corButton} />
              <Text style={styles.loadingText}>Carregando fila do dia...</Text>
            </View>
          ) : (
            <DailyQueue 
              queue={queueData}  
              onViewAll={handleViewQueue} 
              onItemPress={handleOpenAppointmentDetail} 
            />
          )}
        </Animated.View>
      </ScrollView>
    </View>
  ); 
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: Colors.white,
    paddingTop: a(5),
  },
  scrollContent: { 
    paddingHorizontal: l(10), 
    paddingTop: a(10),
    alignSelf: 'center', 
    width: '100%',
  }, 
  loadingBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: td(16),
    paddingVertical: a(40),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: a(32),
  },
  loadingText: {
    marginTop: a(10),
    fontSize: td(14),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextLight,
  },
});