import React, { memo } from 'react';
import { View, Text, Modal, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { ViewFilterMode, FILTER_OPTIONS } from './types';

interface FilterSheetModalProps {
  visible: boolean;
  viewFilter: ViewFilterMode;
  onSelectFilter: (mode: ViewFilterMode) => void;
  onClose: () => void;
}

export const FilterSheetModal = memo(({
  visible,
  viewFilter,
  onSelectFilter,
  onClose,
}: FilterSheetModalProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.modalOverlay} onPress={onClose}>
      <Pressable style={styles.actionSheet} onPress={(e) => e.stopPropagation()}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>Filtrar Visualização</Text>

        {FILTER_OPTIONS.map((opt) => {
          const active = viewFilter === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              style={[styles.sheetOption, active && styles.sheetOptionActive]}
              onPress={() => {
                onSelectFilter(opt.id);
                onClose();
              }}
            >
              <Ionicons
                name={opt.icon}
                size={td(18)}
                color={active ? Colors.corButton : Colors.corText}
              />
              <Text style={[styles.sheetOptionText, active && styles.sheetOptionTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </Pressable>
    </Pressable>
  </Modal>
));

interface OptionsSheetModalProps {
  visible: boolean;
  hideValues: boolean;
  monthName: string;
  onToggleHideValues: () => void;
  onShareSummary: () => void;
  onResetMonth: () => void;
  onClose: () => void;
}

export const OptionsSheetModal = memo(({
  visible,
  hideValues,
  monthName,
  onToggleHideValues,
  onShareSummary,
  onResetMonth,
  onClose,
}: OptionsSheetModalProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.modalOverlay} onPress={onClose}>
      <Pressable style={styles.actionSheet} onPress={(e) => e.stopPropagation()}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>Opções do Balanço</Text>

        <TouchableOpacity
          style={styles.sheetOption}
          onPress={() => {
            onToggleHideValues();
            onClose();
          }}
        >
          <Ionicons
            name={hideValues ? 'eye-outline' : 'eye-off-outline'}
            size={td(18)}
            color={Colors.corText}
          />
          <Text style={styles.sheetOptionText}>
            {hideValues ? 'Mostrar valores monetários' : 'Modo Privacidade (Ocultar R$)'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.sheetOption} onPress={onShareSummary}>
          <Ionicons name="share-social-outline" size={td(18)} color={Colors.corText} />
          <Text style={styles.sheetOptionText}>Compartilhar resumo de {monthName}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.sheetOption} onPress={onResetMonth}>
          <Ionicons name="calendar-outline" size={td(18)} color={Colors.corText} />
          <Text style={styles.sheetOptionText}>Ir para o mês atual</Text>
        </TouchableOpacity>
      </Pressable>
    </Pressable>
  </Modal>
));

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.semiTransparente,
    justifyContent: 'flex-end',
  },
  actionSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: td(20),
    borderTopRightRadius: td(20),
    paddingHorizontal: l(20),
    paddingTop: a(12),
    paddingBottom: a(34),
  },
  sheetHandle: {
    width: l(36),
    height: a(4),
    borderRadius: td(2),
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: a(14),
  },
  sheetTitle: {
    fontSize: td(16),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
    marginBottom: a(12),
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(12),
    paddingVertical: a(14),
    paddingHorizontal: l(12),
    borderRadius: td(10),
  },
  sheetOptionActive: {
    backgroundColor: Colors.corButtonOff,
  },
  sheetOptionText: {
    fontSize: td(14),
    fontFamily: fonts.robotoRegular,
    color: Colors.corText,
  },
  sheetOptionTextActive: {
    fontFamily: fonts.robotoBold,
    color: Colors.corButton,
  },
});