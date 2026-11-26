import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G } from 'react-native-svg';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { formatPct } from './types';
import { EmptySectionState, sharedStyles } from './SectionShared';

const DONUT_SIZE = td(116);
const DONUT_RADIUS = 42;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

interface RevenueCompositionSectionProps {
  monthName: string;
  periodRangeLabel: string;
  servicesRevenue: number;
  productsRevenue: number;
  formatCurrency: (val?: number) => string;
  onPressShare: () => void;
  onPressBanner: () => void;
}

export const RevenueCompositionSection = memo(({
  monthName,
  periodRangeLabel,
  servicesRevenue,
  productsRevenue,
  formatCurrency,
  onPressShare,
  onPressBanner,
}: RevenueCompositionSectionProps) => {
  const totalCatalog = servicesRevenue + productsRevenue;
  const servicesPct = totalCatalog > 0 ? (servicesRevenue / totalCatalog) * 100 : 0;
  const productsPct = totalCatalog > 0 ? (productsRevenue / totalCatalog) * 100 : 0;

  const servicesLength = DONUT_CIRCUMFERENCE * (servicesPct / 100);
  const productsLength = DONUT_CIRCUMFERENCE * (productsPct / 100);

  const dominantRevenueSource = servicesPct >= productsPct ? 'serviços' : 'produtos';
  const dominantRevenuePct = Math.max(servicesPct, productsPct);

  return (
    <>
      <Text style={sharedStyles.uberSectionHeader} numberOfLines={1}>
        Composição da receita
      </Text>

      <View style={sharedStyles.sectionCard}>
        <View style={styles.uberCardTopBadgeRow}>
          <Text style={styles.uberPeriodText}>{periodRangeLabel}</Text>
          <View style={styles.uberBluePillBadge}>
            <Text style={styles.uberBluePillText}>Catálogo de vendas</Text>
          </View>
        </View>

        {totalCatalog === 0 ? (
          <EmptySectionState message={`Nenhuma receita registrada em ${monthName}.`} />
        ) : (
          <>
            <View style={styles.uberDonutSplitRow}>
              <View style={styles.uberDonutLeftWrap}>
                <Svg width={DONUT_SIZE} height={DONUT_SIZE} viewBox="0 0 116 116">
                  <G rotation="-90" origin="58, 58">
                    <Circle
                      cx="58"
                      cy="58"
                      r={DONUT_RADIUS}
                      stroke="#EEEEEE"
                      strokeWidth="18"
                      fill="none"
                    />
                    {servicesPct > 0 && (
                      <Circle
                        cx="58"
                        cy="58"
                        r={DONUT_RADIUS}
                        stroke={Colors.corButton}
                        strokeWidth="18"
                        fill="none"
                        strokeDasharray={`${servicesLength} ${DONUT_CIRCUMFERENCE}`}
                        strokeLinecap="butt"
                      />
                    )}
                    {productsPct > 0 && (
                      <Circle
                        cx="58"
                        cy="58"
                        r={DONUT_RADIUS}
                        stroke="#000000"
                        strokeWidth="18"
                        fill="none"
                        strokeDasharray={`${productsLength} ${DONUT_CIRCUMFERENCE}`}
                        strokeDashoffset={-servicesLength}
                        strokeLinecap="butt"
                      />
                    )}
                  </G>
                </Svg>
              </View>

              <View style={styles.uberDonutLegendRight}>
                <View style={styles.uberLegendItem}>
                  <View style={[styles.uberLegendDot, { backgroundColor: Colors.corButton }]} />
                  <Text style={styles.uberLegendLineText}>
                    <Text style={styles.uberLegendPctBold}>{servicesPct.toFixed(0)}%</Text>{'  '}
                    Serviços ({formatCurrency(servicesRevenue)})
                  </Text>
                </View>

                <View style={styles.uberLegendItem}>
                  <View style={[styles.uberLegendDot, { backgroundColor: '#000000' }]} />
                  <Text style={styles.uberLegendLineText}>
                    <Text style={styles.uberLegendPctBold}>{productsPct.toFixed(0)}%</Text>{'  '}
                    Produtos ({formatCurrency(productsRevenue)})
                  </Text>
                </View>

                <View style={styles.uberLegendItem}>
                  <View style={[styles.uberLegendDot, { backgroundColor: '#CBD5E1' }]} />
                  <Text style={styles.uberLegendLineText}>
                    <Text style={styles.uberLegendPctBold}>Total</Text>{'  '}
                    {formatCurrency(totalCatalog)}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.uberGrayButton}
              activeOpacity={0.7}
              onPress={onPressShare}
            >
              <Text style={styles.uberGrayButtonText}>Compartilhar detalhamento</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {totalCatalog > 0 && (
        <TouchableOpacity
          style={styles.uberTrendBanner}
          activeOpacity={0.8}
          onPress={onPressBanner}
        >
          <Ionicons name="stats-chart" size={td(18)} color="#000000" />
          <Text style={styles.uberTrendBannerText}>
            {formatPct(dominantRevenuePct)} da receita catalogada em {monthName} vem de{' '}
            {dominantRevenueSource}
          </Text>
          <Ionicons name="chevron-forward" size={td(18)} color="#000000" />
        </TouchableOpacity>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  uberCardTopBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: a(18),
  },
  uberPeriodText: {
    fontSize: td(14),
    fontFamily: fonts.robotoRegular,
    color: '#545454',
  },
  uberBluePillBadge: {
    backgroundColor: '#EEF3FE',
    paddingHorizontal: l(10),
    paddingVertical: a(4),
    borderRadius: td(6),
  },
  uberBluePillText: {
    fontSize: td(12),
    fontFamily: fonts.robotoMedium,
    color: '#1D4ED8',
  },
  uberDonutSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: a(20),
    paddingHorizontal: l(4),
  },
  uberDonutLeftWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  uberDonutLegendRight: {
    flex: 1,
    paddingLeft: l(10),
    gap: a(12),
  },
  uberLegendItem: {
    gap: a(5),
    flexDirection:"row",
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  uberLegendDot: {
    width: td(10),
    height: td(10),
    borderRadius: td(5),
    marginBottom: a(2),
  },
  uberLegendLineText: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
  },
  uberLegendPctBold: {
    fontFamily: fonts.robotoBold,
    color: '#000000',
  },
  uberGrayButton: {
    backgroundColor: '#F3F3F3',
    borderRadius: td(8),
    paddingVertical: a(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  uberGrayButtonText: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: '#000000',
  },
  uberTrendBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF3FE',
    borderRadius: td(12),
    paddingHorizontal: l(16),
    paddingVertical: a(14),
    marginTop: a(-6),
    marginBottom: a(18),
    gap: l(12),
  },
  uberTrendBannerText: {
    flex: 1,
    fontSize: td(13),
    lineHeight: td(18),
    fontFamily: fonts.robotoRegular,
    color: '#000000',
  },
});