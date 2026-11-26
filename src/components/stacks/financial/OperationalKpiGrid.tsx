import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { sharedStyles } from './SectionShared';

interface OperationalKpiGridProps {
  averageTicket?: number;
  totalSalesCount?: number;
  totalTips?: number;
  totalDiscounts?: number;
  hideValues: boolean;
  formatCurrency: (val?: number) => string;
}

export const OperationalKpiGrid = memo(({
  averageTicket,
  totalSalesCount,
  totalTips,
  totalDiscounts,
  hideValues,
  formatCurrency,
}: OperationalKpiGridProps) => (
  <>
    <Text style={sharedStyles.uberSectionHeader}>Indicadores operacionais</Text>
    <View style={styles.kpiGrid}>
      <View style={styles.kpiCard}>
        <View style={styles.kpiIconHeader}>
          <Ionicons name="pricetag-outline" size={td(16)} color={Colors.corButton} />
          <Text style={styles.kpiLabel}>Ticket Médio</Text>
        </View>
        <Text style={styles.kpiValue}>{formatCurrency(averageTicket)}</Text>
      </View>

      <View style={styles.kpiCard}>
        <View style={styles.kpiIconHeader}>
          <Ionicons name="receipt-outline" size={td(16)} color="#3B82F6" />
          <Text style={styles.kpiLabel}>Vendas no Mês</Text>
        </View>
        <Text style={styles.kpiValue}>{hideValues ? '••' : (totalSalesCount ?? 0)}</Text>
      </View>

      <View style={styles.kpiCard}>
        <View style={styles.kpiIconHeader}>
          <Ionicons name="heart-outline" size={td(16)} color="#16A34A" />
          <Text style={styles.kpiLabel}>Caixinha / Gorjetas</Text>
        </View>
        <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{formatCurrency(totalTips)}</Text>
      </View>

      <View style={styles.kpiCard}>
        <View style={styles.kpiIconHeader}>
          <Ionicons name="trending-down-outline" size={td(16)} color={Colors.error} />
          <Text style={styles.kpiLabel}>Descontos Dados</Text>
        </View>
        <Text style={[styles.kpiValue, { color: Colors.error }]}>{formatCurrency(totalDiscounts)}</Text>
      </View>
    </View>
  </>
));

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: a(10),
    marginBottom: a(18),
  },
  kpiCard: {
    width: '48.4%',
    backgroundColor: Colors.white,
    borderRadius: td(12),
    padding: l(14),
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  kpiIconHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(6),
    marginBottom: a(6),
  },
  kpiLabel: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
  },
  kpiValue: {
    fontSize: td(17),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
  },
});