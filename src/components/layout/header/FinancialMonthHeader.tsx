import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronDown, ListFilter, EllipsisVertical } from 'lucide-react-native';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { AppIcon } from '@/icons/AppIcon';
import { agendaHeaderStyles } from '@/components/calendar/styles/agendaHeaderStyles';
import { MonthPickerModal } from '@/components/calendar/MonthPickerModal';

// Importe exatamente do mesmo caminho onde está o seu AgendaHeader


export interface FinancialMonthHeaderProps {
  onBack: () => void;
  selectedDate?: Date;
  onSelectMonth?: (year: number, month: number) => void;
  onResetToCurrentMonth: () => void;
  onPressFilter?: () => void;
  onPressOptions?: () => void;
  hasActiveFilter?: boolean;
}

export const FinancialMonthHeader: React.FC<FinancialMonthHeaderProps> = ({
  onBack,
  selectedDate = new Date(),
  onSelectMonth,
  onResetToCurrentMonth,
  onPressFilter,
  onPressOptions,
  hasActiveFilter = false,
}) => {
  const [isPickerVisible, setPickerVisible] = useState(false);

  // Exibe exclusivamente o nome do mês (Ex: "Janeiro", "Dezembro")
  const monthNameOnly = useMemo(() => {
    const raw = selectedDate.toLocaleDateString('pt-BR', { month: 'long' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [selectedDate]);

  const handleSelectMonth = (year: number, month: number) => {
    if (onSelectMonth) {
      onSelectMonth(year, month);
    }
  };

  return (
    <View style={[agendaHeaderStyles.container, styles.headerContainerOverride]}>
      <View style={agendaHeaderStyles.topRow}>
        {/* Coluna Esquerda idêntica ao AgendaHeader (width: l(60)), com o botão de voltar */}
        <View style={{ width: l(60), justifyContent: 'center', alignItems: 'flex-start' }}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={td(22)} color={Colors.corScreen} />
          </TouchableOpacity>
        </View>

        {/* Seletor Central usando exatamente agendaHeaderStyles.monthSelector e monthText */}
        <TouchableOpacity
          onPress={() => setPickerVisible(true)}
          style={agendaHeaderStyles.monthSelector}
          activeOpacity={0.7}
        >
          <Text style={agendaHeaderStyles.monthText}>{monthNameOnly}</Text>
          <ChevronDown
            color={Colors.corScreen}
            size={td(18)}
            strokeWidth={2}
            style={{ marginLeft: td(6) }}
          />
        </TouchableOpacity>

        {/* Coluna Direita idêntica ao AgendaHeader */}
        <View style={{ flexDirection: 'row', gap: l(10), minWidth: l(60), justifyContent: 'flex-end', alignItems: 'center' }}>
          <TouchableOpacity
            onPress={onPressFilter}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <View>
              <AppIcon
                icon={ListFilter}
                size={td(22)}
                color={hasActiveFilter ? Colors.corButton : Colors.corScreen}
                strokeWidth={2.5}
              />
              {hasActiveFilter && <View style={styles.filterDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onPressOptions}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppIcon
              icon={EllipsisVertical}
              size={td(22)}
              color={Colors.corScreen}
              strokeWidth={2}
            />
          </TouchableOpacity>
        </View>
      </View>

      <MonthPickerModal
        isVisible={isPickerVisible}
        onClose={() => setPickerVisible(false)}
        selectedDate={selectedDate}
        onSelectMonth={handleSelectMonth}
        onResetToCurrentMonth={() => {
          onResetToCurrentMonth?.();
          setPickerVisible(false);
      }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainerOverride: {
    paddingTop: a(5),
    paddingBottom: a(5),
  },
  filterDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: td(7),
    height: td(7),
    borderRadius: td(4),
    backgroundColor: Colors.corButton,
  },
});