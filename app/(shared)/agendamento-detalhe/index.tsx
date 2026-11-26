import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { useAppointmentDetailStore } from '@/store/useAppointmentDetailStore';
import { useCartStore } from '@/store/useCartStore';
import { useMyCompany } from '@/hooks/useMyCompany';
import { useCancelAppointment } from '@/hooks/useCancelAppointment';
import { useMarkNoShow } from '@/hooks/useMarkNoShow';
import {
  formatClientDisplayName,
  getThemeForAppointment,
  getStatusLabel,
} from '@/utils/appointmentUtils';

export default function AgendamentoDetalheScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: company } = useMyCompany();

  const appointment = useAppointmentDetailStore((s) => s.selectedAppointment);
  const { mutateAsync: cancelAppointment, isPending: isCancelling } = useCancelAppointment();
  const { mutateAsync: markNoShow, isPending: isMarkingNoShow } = useMarkNoShow();

  if (!appointment) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.emptyText}>Agendamento não encontrado.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backFallbackBtn}>
          <Text style={styles.backFallbackText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { status, theme } = getThemeForAppointment(appointment);
  const isCompleted = appointment.status === 'COMPLETED';
  const isCancelledOrNoShow = [
    'CANCELLED_BY_CLIENT',
    'CANCELLED_BY_COMPANY',
    'NO_SHOW',
  ].includes(appointment.status);
  const canTakeAction = !isCompleted && !isCancelledOrNoShow;

  const startDate = new Date(appointment.startTime);
  const hasAppointmentStarted = Date.now() >= startDate.getTime();
  const endDate = new Date(appointment.endTime);

  const formattedDate = startDate.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

  const formattedTime = `${startDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })} - ${endDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  const clientName = formatClientDisplayName(appointment.clientName);
  const price = Number(appointment.priceAtBooking ?? 0);

  const handleGoToCheckout = () => {
    const { clearCart, setContext, addItem } = useCartStore.getState();
    clearCart();
    setContext(
      appointment.companyId || company?.id,
      appointment.clientId,
      appointment.employeeId
    );
    addItem({
      type: 'APPOINTMENT',
      referenceId: appointment.appointmentId,
      description: appointment.serviceName,
      quantity: 1,
      unitPrice: price,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      appointmentStatus: appointment.status,
      durationMinutes: appointment.serviceDuration,
      employeeName: appointment.employeeName,
    } as any);

    router.push('/(main)/(stack)/checkout' as any);
  };

  const handleViewReceipt = () => {
    router.push({
      pathname: '/(main)/(stack)/receipt' as any,
      params: { appointmentId: appointment.appointmentId },
    });
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancelar Agendamento',
      'Deseja realmente cancelar este agendamento? O horário ficará livre novamente na agenda.',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelAppointment(appointment.appointmentId);
              Toast.show({ type: 'success', text1: 'Agendamento cancelado' });
              router.back();
            } catch (error: any) {
              Toast.show({
                type: 'error',
                text1: 'Erro ao cancelar',
                text2: error?.response?.data?.error || 'Não foi possível cancelar.',
              });
            }
          },
        },
      ]
    );
  };

  const handleNoShow = () => {
    Alert.alert(
      'Confirmar Falta',
      'Deseja registrar que o cliente não compareceu?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar Falta',
          style: 'destructive',
          onPress: async () => {
            try {
              await markNoShow(appointment.appointmentId);
              Toast.show({ type: 'success', text1: 'Falta registrada' });
              router.back();
            } catch {
              Toast.show({ type: 'error', text1: 'Erro ao registrar falta' });
            }
          },
        },
      ]
    );
  };

  const isBusy = isCancelling || isMarkingNoShow;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + a(10) }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={td(22)} color={Colors.corTextTitle} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalhes do Agendamento</Text>
        <View style={{ width: td(32) }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Banner */}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: theme.bg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statusBadgeText, { color: theme.text }]}>
              {getStatusLabel(status)}
            </Text>
          </View>

          {isCompleted && (
            <View style={styles.paidBadge}>
              <Ionicons name="checkmark-circle" size={td(14)} color="#16A34A" />
              <Text style={styles.paidBadgeText}>Pago</Text>
            </View>
          )}
        </View>

        {/* Data e Hora */}
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={td(20)} color={Colors.corButton} />
            <View style={styles.infoTextCol}>
              <Text style={styles.infoTitle}>{capitalizedDate}</Text>
              <Text style={styles.infoSubtitle}>{formattedTime}</Text>
            </View>
          </View>
        </View>

        {/* Cliente */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>CLIENTE</Text>
          <View style={styles.infoRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {clientName.substring(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.infoTextCol}>
              <Text style={styles.infoTitle}>{clientName}</Text>
              <Text style={styles.infoSubtitle}>
                {appointment.clientId ? 'Cliente cadastrado' : 'Chegada / Avulso'}
              </Text>
            </View>
          </View>
        </View>

        {/* Serviço e Profissional */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>SERVIÇO</Text>
          <View style={styles.serviceRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>{appointment.serviceName}</Text>
              <Text style={styles.infoSubtitle}>
                {appointment.serviceDuration || 30} min •{' '}
                {appointment.employeeName || 'Profissional'}
              </Text>
            </View>
            <Text style={styles.priceValue}>R$ {price.toFixed(2)}</Text>
          </View>
        </View>

        {/* Observações */}
        {!!appointment.notes && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>OBSERVAÇÕES</Text>
            <Text style={styles.notesText}>{appointment.notes}</Text>
          </View>
        )}
      </ScrollView>

      {/* Rodapé de Ações */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, a(20)) }]}>
        {isCompleted ? (
          <TouchableOpacity
            style={styles.btnPrimary}
            activeOpacity={0.85}
            onPress={handleViewReceipt}
          >
            <Ionicons name="receipt-outline" size={td(18)} color={Colors.white} />
            <Text style={styles.btnPrimaryText}>Ver Comprovante</Text>
          </TouchableOpacity>
        ) : canTakeAction ? (
          <>
            <TouchableOpacity
              style={styles.btnPrimary}
              activeOpacity={0.85}
              disabled={isBusy}
              onPress={handleGoToCheckout}
            >
              <Ionicons name="cash-outline" size={td(18)} color={Colors.white} />
              <Text style={styles.btnPrimaryText}>
                Ir para Checkout • R$ {price.toFixed(2)}
              </Text>
            </TouchableOpacity>

            <View style={styles.secondaryActionsRow}>
              {hasAppointmentStarted && (
                <TouchableOpacity 
                  style={styles.btnSecondaryOutline}
                  activeOpacity={0.75}
                  disabled={isBusy}
                  onPress={handleNoShow}
                >
                  <Text style={styles.btnSecondaryText}>Não compareceu</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.btnDangerOutline}
                activeOpacity={0.75}
                disabled={isBusy}
                onPress={handleCancel}
              >
                {isCancelling ? (
                  <ActivityIndicator size="small" color={Colors.error} />
                ) : (
                  <Text style={styles.btnDangerText}>Cancelar</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { justifyContent: 'center', alignItems: 'center', padding: l(20) },
  emptyText: { fontSize: td(15), fontFamily: fonts.robotoMedium, color: Colors.corTextSecondary },
  backFallbackBtn: { marginTop: a(14), paddingHorizontal: l(20), paddingVertical: a(10), backgroundColor: Colors.corButton, borderRadius: td(8) },
  backFallbackText: { color: Colors.white, fontFamily: fonts.robotoBold },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: l(16),
    paddingBottom: a(14),
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: td(32), height: td(32), justifyContent: 'center' },
  headerTitle: { fontSize: td(17), fontFamily: fonts.robotoBold, color: Colors.corTextTitle },

  scrollContent: { padding: l(16), gap: a(12) },

  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: a(4) },
  statusBadge: { paddingHorizontal: l(10), paddingVertical: a(4), borderRadius: td(6), borderWidth: 1 },
  statusBadgeText: { fontSize: td(11), fontFamily: fonts.robotoBold },
  paidBadge: { flexDirection: 'row', alignItems: 'center', gap: l(4), backgroundColor: '#DCFCE7', paddingHorizontal: l(10), paddingVertical: a(4), borderRadius: td(6) },
  paidBadgeText: { fontSize: td(11), fontFamily: fonts.robotoBold, color: '#16A34A' },

  card: {
    backgroundColor: Colors.white,
    borderRadius: td(12),
    padding: l(16),
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionLabel: { fontSize: td(10), fontFamily: fonts.robotoBold, color: '#94A3B8', letterSpacing: 0.5, marginBottom: a(10) },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: l(12) },
  infoTextCol: { flex: 1 },
  infoTitle: { fontSize: td(15), fontFamily: fonts.robotoBold, color: Colors.corTextTitle },
  infoSubtitle: { fontSize: td(13), fontFamily: fonts.robotoRegular, color: Colors.corTextSecondary, marginTop: a(2) },

  avatarCircle: { width: td(40), height: td(40), borderRadius: td(20), backgroundColor: Colors.corButtonOff, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: td(15), fontFamily: fonts.robotoBold, color: Colors.corButton },

  serviceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: l(12) },
  priceValue: { fontSize: td(16), fontFamily: fonts.robotoBold, color: Colors.corButton },
  notesText: { fontSize: td(14), fontFamily: fonts.robotoRegular, color: Colors.corText, lineHeight: td(20) },

  footer: {
    backgroundColor: Colors.white,
    paddingHorizontal: l(16),
    paddingTop: a(14),
    borderTopWidth: 1,
    borderTopColor: Colors.border, 
    gap: a(10),
  },
  btnPrimary: {
    backgroundColor: Colors.corButton,
    height: a(48),
    borderRadius: td(10),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: l(8),
  },
  btnPrimaryText: { fontSize: td(14), fontFamily: fonts.robotoBold, color: Colors.white },
  secondaryActionsRow: { flexDirection: 'row', gap: l(10) },
  btnSecondaryOutline: {
    flex: 1,
    height: a(42),
    borderRadius: td(10),
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSecondaryText: { fontSize: td(13), fontFamily: fonts.robotoMedium, color: Colors.corTextSecondary },
  btnDangerOutline: {
    flex: 1,
    height: a(42),
    borderRadius: td(10),
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnDangerText: { fontSize: td(13), fontFamily: fonts.robotoBold, color: Colors.error },
});