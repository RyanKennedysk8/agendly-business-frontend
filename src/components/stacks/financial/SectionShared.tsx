import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { IoniconsName } from './types';

interface SectionHeaderProps {
  icon: IoniconsName;
  iconColor?: string;
  iconBgColor?: string;
  subtitle: string;
  totalLabel?: string;
  totalValue?: string;
  isExpense?: boolean;
}

export const SectionCardSummaryHeader = memo(({
  icon,
  iconColor = Colors.corButton,
  iconBgColor = Colors.corContainer,
  subtitle,
  totalLabel,
  totalValue,
  isExpense = false,
}: SectionHeaderProps) => (
  <View style={sharedStyles.sectionHeadingBlock}>
    <View style={sharedStyles.sectionTitleWithIcon}>
      <View style={[sharedStyles.sectionIconBox, { backgroundColor: iconBgColor }]}>
        <Ionicons name={icon} size={td(17)} color={iconColor} />
      </View>
      <View style={sharedStyles.sectionTitleContent}>
        <Text style={sharedStyles.sectionSubtitle}>{subtitle}</Text>
        {totalLabel && <Text style={sharedStyles.sectionTotalLabel}>{totalLabel}</Text>}
      </View>
      {totalValue && (
        <Text style={[sharedStyles.sectionTotalValue, isExpense && sharedStyles.expenseTotalValue]}>
          {totalValue}
        </Text>
      )}
    </View>
  </View>
));

export const EmptySectionState = memo(({ message }: { message: string }) => (
  <View style={sharedStyles.emptyContainer}>
    <Ionicons name="document-text-outline" size={td(24)} color={Colors.borderHairLine} />
    <Text style={sharedStyles.emptySectionText}>{message}</Text>
  </View>
));

export const sharedStyles = StyleSheet.create({
  uberSectionHeader: {
    fontSize: td(20),
    fontFamily: fonts.robotoBold,
    color: '#000000',
    letterSpacing: -0.4,
    marginTop: a(6),
    marginBottom: a(12),
  },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: td(16),
    padding: l(16),
    marginBottom: a(18),
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeadingBlock: {
    marginBottom: a(10),
    paddingBottom: a(12),
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderHairLine,
  },
  sectionTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(10),
  },
  sectionIconBox: {
    width: td(36),
    height: td(36),
    borderRadius: td(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitleContent: {
    flex: 1,
    gap: a(2),
  },
  sectionSubtitle: {
    fontSize: td(12),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextTitle,
  },
  sectionTotalLabel: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
  },
  sectionTotalValue: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
  },
  expenseTotalValue: {
    color: '#DC4C4C',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: a(20),
    gap: a(6),
  },
  emptySectionText: {
    fontSize: td(13),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
    textAlign: 'center',
  },
});