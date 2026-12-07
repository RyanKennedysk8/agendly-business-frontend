import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';

import { AppointmentStatus, Colors, StatusTheme } from '@/colors/color';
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
import { useUnlinkClientFromAppointment } from '@/hooks/useLinkClientToAppointment';

const PLACEHOLDER_CLIENT_NAMES = [
  'sem nome',
  'cliente avulso',
  'avulso',
  'não informado',
  'nao informado',
];

const formatCurrency = (value: number) => {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getSmartDateLabel = (date: Date) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Amanhã';
  if (diffDays === -1) return 'Ontem';

  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};

export default function AgendamentoDetalheScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: company } = useMyCompany();

  const appointment = useAppointmentDetailStore((s) => s.selectedAppointment);
  const { mutateAsync: cancelAppointment, isPending: isCancelling } = useCancelAppointment();
  const { mutateAsync: markNoShow, isPending: isMarkingNoShow } = useMarkNoShow();
  const { mutateAsync: unlinkClient, isPending: isUnlinking } = useUnlinkClientFromAppointment();
 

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
  const statusColors =
    StatusTheme[appointment.status as AppointmentStatus] ?? theme;

  const isCompleted = appointment.status === AppointmentStatus.COMPLETED;
  const isCancelledOrNoShow = [
    AppointmentStatus.CANCELLED_BY_CLIENT,
    AppointmentStatus.CANCELLED_BY_COMPANY,
    AppointmentStatus.NO_SHOW,
  ].includes(appointment.status as AppointmentStatus);
  const canTakeAction = !isCompleted && !isCancelledOrNoShow;

  const startDate = new Date(appointment.startTime);
  const endDate = new Date(appointment.endTime);
  const hasAppointmentStarted = Date.now() >= startDate.getTime();

  const startTimeStr = startDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTimeStr = endDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const smartDateLabel = getSmartDateLabel(startDate);

  const rawClientName = appointment.clientName?.trim() || '';
  const isPlaceholderName = PLACEHOLDER_CLIENT_NAMES.includes(rawClientName.toLowerCase());
  const hasClient =
    Boolean(appointment.clientId) || (rawClientName.length > 0 && !isPlaceholderName);

  const clientName = hasClient ? formatClientDisplayName(appointment.clientName) : '';
  const clientPhone: string | undefined =
    appointment.clientPhone || (appointment as any).phone;
  const price = Number(appointment.priceAtBooking ?? 0);
  const shortId = appointment.appointmentId
    ? String(appointment.appointmentId).slice(0, 8).toUpperCase()
    : '---';

  const cleanPhone = clientPhone ? clientPhone.replace(/\D/g, '') : '';

  const handleLinkClient = () => {
    router.push({
      pathname: '/(main)/(stack)/clientes',
      params: {
        mode: 'select',
        appointmentId: appointment.appointmentId,
      },
    } as any);
  };

  const handleContact = async (channel: 'CALL' | 'WHATSAPP' | 'NOTIFICATION') => {
    if (channel === 'NOTIFICATION') {
      Toast.show({
        type: 'info',
        text1: 'Em breve',
        text2: 'O envio de notificações push para o cliente será liberado em breve.',
      });
      return;
    }

    if (!cleanPhone) {
      Toast.show({
        type: 'info',
        text1: 'Telefone indisponível',
        text2: 'Este cliente não possui telefone cadastrado.',
      });
      return;
    }

    if (channel === 'CALL') {
      try {
        await Linking.openURL(`tel:${cleanPhone}`);
      } catch {
        Toast.show({
          type: 'error',
          text1: 'Erro ao ligar',
          text2: 'Não foi possível abrir o discador neste dispositivo.',
        });
      }
      return;
    }

    if (channel === 'WHATSAPP') {
      const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
      const msg = encodeURIComponent(
        `Olá ${clientName}, tudo bem? Passando para confirmar seu agendamento de ${appointment.serviceName} às ${startTimeStr}.`
      );

      const appUrl = `whatsapp://send?phone=${phoneWithCountry}&text=${msg}`;
      const webUrl = `https://wa.me/${phoneWithCountry}?text=${msg}`;

      try {
        await Linking.openURL(appUrl);
      } catch {
        try {
          await Linking.openURL(webUrl);
        } catch {
          Toast.show({
            type: 'error',
            text1: 'WhatsApp indisponível',
            text2: 'Não foi possível abrir o WhatsApp.',
          });
        }
      }
    }
  };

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

  const handleUnlinkClient = () => {
    Alert.alert(
      'Remover cliente',
      `Deseja desvincular ${clientName} deste agendamento?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await unlinkClient(appointment.appointmentId);
              Toast.show({
                type: 'success',
                text1: 'Cliente removido',
                text2: 'Você já pode vincular outro cliente a este agendamento.',
              });
            } catch (error: any) {
              Toast.show({
                type: 'error',
                text1: 'Erro ao remover cliente',
                text2: error?.response?.data?.error || 'Não foi possível desvincular.',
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

  const isBusy = isCancelling || isMarkingNoShow || isUnlinking;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <LinearGradient
        colors={[Colors.white, statusColors.bg]}
        locations={[0, 0.4]}
        start={{ x: 0, y: 1 }}
        end={{ x: 0, y: 0 }}
        style={[
          styles.heroHeader,
          { paddingTop: insets.top + a(10) },
        ]}
      >
        <View style={styles.heroTopRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.heroBackBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={td(24)} color={Colors.corText} />
          </TouchableOpacity>

          <View style={styles.heroTitleBlock}>
            <Text style={[styles.heroStatusText, { color: statusColors.text }]} numberOfLines={1}>
              {getStatusLabel(status).toUpperCase()}
            </Text>
            <Text style={[styles.heroSubText, { color: Colors.corText }]} numberOfLines={1}>
              ID: {shortId}
            </Text>
          </View>

          <View style={styles.heroRightPlaceholder} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Card Flutuante: Início e Data */}
        <View style={styles.floatingSummaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>INÍCIO</Text>
            <Text style={styles.summaryValue}>{startTimeStr}</Text>
          </View>

          <View style={styles.summaryVerticalDivider} />

          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>DATA</Text>
            <Text style={styles.summaryValue} numberOfLines={1}>
              {smartDateLabel}
            </Text>
          </View>
        </View>

        {/* Bloco do Cliente ou Ação de Vincular Cliente */}
        {hasClient ? (
          <View style={styles.sectionBlock}>
            <View style={styles.clientRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{getInitials(clientName)}</Text>
              </View>
              <View style={styles.clientInfoCol}>
                <Text style={styles.clientNameText} numberOfLines={1}>
                  {clientName}
                </Text>
                {!!clientPhone && (
                  <Text style={styles.clientPhoneText} numberOfLines={1}>
                    {clientPhone}
                  </Text>
                )}
              </View>
              {canTakeAction && (
                <TouchableOpacity
                  style={styles.unlinkClientBtn}
                  activeOpacity={0.7}
                  disabled={isBusy}
                  onPress={handleUnlinkClient}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {isUnlinking ? (
                    <ActivityIndicator size="small" color={Colors.corTextSecondary} />
                  ) : (
                    <Ionicons name="close-outline" size={td(20)} color={Colors.corTextSecondary} />
                  )}
                </TouchableOpacity>
              )}

            </View>

            <View style={styles.contactButtonsRow}>
              <TouchableOpacity
                style={[styles.contactBtn, !cleanPhone && styles.contactBtnDisabled]}
                activeOpacity={0.7}
                onPress={() => handleContact('CALL')}
              >
                <Ionicons name="call-outline" size={td(15)} color={Colors.corTextTitle} />
                <Text style={styles.contactBtnText}>Ligar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.contactBtn, !cleanPhone && styles.contactBtnDisabled]}
                activeOpacity={0.7}
                onPress={() => handleContact('WHATSAPP')}
              >
                <Ionicons name="logo-whatsapp" size={td(15)} color={Colors.success} />
                <Text style={styles.contactBtnText}>WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.contactBtn}
                activeOpacity={0.7}
                onPress={() => handleContact('NOTIFICATION')}
              >
                <Ionicons name="notifications-outline" size={td(15)} color={Colors.corTextTitle} />
                <Text style={styles.contactBtnText}>Notificar</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : canTakeAction ? (
          <View style={styles.sectionBlock}>
            <TouchableOpacity
              style={styles.linkClientBtn}
              activeOpacity={0.75}
              onPress={handleLinkClient}
            >
              <View style={styles.linkClientIconCircle}>
                <Ionicons name="person-add-outline" size={td(18)} color={Colors.corButton} />
              </View>
              <View style={styles.linkClientTextCol}>
                <Text style={styles.linkClientTitle}>Vincular cliente</Text>
                <Text style={styles.linkClientSubtitle}>
                  Nenhum cliente associado a este agendamento
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={td(18)} color={Colors.corTextLight} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Bloco do Serviço */}
        <View style={[styles.serviceBlock, !hasClient && !canTakeAction && styles.serviceBlockTopSpacing]}>
          <View style={[styles.serviceAccentBar, { backgroundColor: statusColors.text }]} />
          <View style={styles.serviceInfoCol}>
            <Text style={styles.serviceTitleText}>{appointment.serviceName}</Text>
            <Text style={styles.serviceMetaText}>
              {startTimeStr} - {endTimeStr} • {appointment.serviceDuration || 30}min
            </Text>
            <Text style={styles.serviceEmployeeText}>
              Profissional: {appointment.employeeName || 'Não definido'}
            </Text>
          </View>
          <Text style={styles.servicePriceText}>{formatCurrency(price)}</Text>
        </View>

        {/* Observações */}
        {!!appointment.notes && (
          <View style={styles.notesBlock}>
            <Text style={styles.notesLabel}>OBSERVAÇÕES</Text>
            <Text style={styles.notesText}>{appointment.notes}</Text>
          </View>
        )}

        {/* Seção de Pagamentos (exibida apenas quando checkout concluído) */}
        {isCompleted && (
          <>
            <View style={styles.sectionBand}>
              <Text style={styles.sectionBandText}>Pagamentos</Text>
            </View>

            <View style={styles.paymentBlock}>
              <View style={styles.paymentIconCircle}>
                <Ionicons
                  name="cash-outline"
                  size={td(16)}
                  color={StatusTheme[AppointmentStatus.COMPLETED].text}
                />
              </View>

              <View style={styles.paymentInfoCol}>
                <View style={styles.paymentBadgePaid}>
                  <Text style={styles.paymentBadgeTextPaid}>PAGO</Text>
                </View>

                <Text style={styles.paymentDateText}>
                  {smartDateLabel} • {startTimeStr}
                </Text>
                <Text style={styles.paymentMethodText}>Checkout finalizado</Text>
              </View>

              <Text style={styles.paymentAmountText}>{formatCurrency(price)}</Text>
            </View>

            <TouchableOpacity
              style={styles.actionListRow}
              activeOpacity={0.7}
              onPress={handleViewReceipt}
            >
              <Text style={styles.actionListText}>Ver comprovante de pagamento</Text>
              <Ionicons name="chevron-forward" size={td(18)} color={Colors.corTextLight} />
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Rodapé Fixo */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, a(16)) }]}>
        <View style={styles.footerPriceHeader}>
          <Text style={styles.footerPriceLabel}>Preço total</Text>
          <Text style={styles.footerPriceValue}>{formatCurrency(price)}</Text>
        </View>

        {isCompleted ? (
          <TouchableOpacity
            style={styles.btnDarkPrimary}
            activeOpacity={0.85}
            onPress={handleViewReceipt}
          >
            <Ionicons name="receipt-outline" size={td(18)} color={Colors.white} />
            <Text style={styles.btnDarkPrimaryText}>VER COMPROVANTE</Text>
          </TouchableOpacity>
        ) : canTakeAction ? (
          <View style={styles.footerActionsRow}>
            <TouchableOpacity
              style={styles.btnIconDanger}
              activeOpacity={0.75}
              disabled={isBusy}
              onPress={handleCancel}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color={Colors.error} />
              ) : (
                <Ionicons name="ban-outline" size={td(22)} color={Colors.error} />
              )}
            </TouchableOpacity>

            {hasAppointmentStarted && (
              <TouchableOpacity
                style={styles.btnIconNoShow}
                activeOpacity={0.75}
                disabled={isBusy}
                onPress={handleNoShow}
              >
                {isMarkingNoShow ? (
                  <ActivityIndicator size="small" color={Colors.corTextSecondary} />
                ) : (
                  <Ionicons name="person-remove-outline" size={td(20)} color={Colors.corTextSecondary} />
                )}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.btnDarkPrimary, { flex: 1 }]}
              activeOpacity={0.85}
              disabled={isBusy}
              onPress={handleGoToCheckout}
            >
              <Text style={styles.btnDarkPrimaryText}>IR PARA CHECKOUT</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: l(20),
  },
  emptyText: {
    fontSize: td(15),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextSecondary,
  },
  backFallbackBtn: {
    marginTop: a(14),
    paddingHorizontal: l(20),
    paddingVertical: a(10),
    backgroundColor: Colors.corButton,
    borderRadius: td(8),
  },
  backFallbackText: {
    color: Colors.white,
    fontFamily: fonts.robotoBold,
  },

  heroHeader: {
    paddingHorizontal: l(16),
    paddingBottom: a(20),
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBackBtn: {
    width: td(34),
    height: td(34),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  heroTitleBlock: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatusText: {
    fontSize: td(15),
    fontFamily: fonts.robotoBold,
    letterSpacing: 0.6,
  },
  heroSubText: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    opacity: 0.8,
    marginTop: a(2),
  },
  heroRightPlaceholder: {
    width: td(34),
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: a(24),
  },

  floatingSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginTop: a(10),
    marginBottom: a(10),
    marginHorizontal: l(15),
    borderRadius: td(10),
    paddingVertical: a(14),
    paddingHorizontal: l(16),
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
  },
  summaryCol: {
    flex: 1,
  },
  summaryVerticalDivider: {
    width: 1,
    height: a(30),
    backgroundColor: Colors.borderHairLine,
    marginHorizontal: l(14),
  },
  summaryLabel: {
    fontSize: td(10),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextInfo,
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: td(16),
    fontFamily: fonts.robotoBold,
    color: Colors.corScreen,
    marginTop: a(2),
  },

  sectionBlock: {
    paddingHorizontal: l(15),
    paddingTop: a(15),
    paddingBottom: a(15),
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(12),
  },
  avatarCircle: {
    width: td(44),
    height: td(44),
    borderRadius: td(22),
    backgroundColor: Colors.gray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: Colors.white,
  },
  clientInfoCol: {
    flex: 1,
  },
  clientNameText: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: Colors.corScreen,
  },
  clientPhoneText: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextInfo,
    marginTop: a(2),
  },

  contactButtonsRow: {
    flexDirection: 'row',
    gap: l(8),
    marginTop: a(16),
  },

  unlinkClientBtn: {
    width: td(32),
    height: td(32),
    borderRadius: td(16),
    backgroundColor: Colors.corBoxSearch,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactBtn: {
    flex: 1,
    height: a(38),
    borderRadius: td(8),
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: l(6),
  },
  contactBtnDisabled: {
    opacity: 0.45,
  },
  contactBtnText: {
    fontSize: td(12),
    fontFamily: fonts.robotoMedium,
    color: Colors.corText,
  },

  linkClientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: a(12),
    paddingHorizontal: l(12),
    borderRadius: td(10),
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.borderHairLine,
    gap: l(12),
  },
  linkClientIconCircle: {
    width: td(38),
    height: td(38),
    borderRadius: td(19),
    backgroundColor: Colors.corButtonOff,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkClientTextCol: {
    flex: 1,
  },
  linkClientTitle: {
    fontSize: td(12),
    fontFamily: fonts.robotoBold,
    color: Colors.corScreen,
  },
  linkClientSubtitle: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextInfo,
    marginTop: a(1),
  },

  serviceBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: l(16),
    paddingVertical: a(16),
    backgroundColor: Colors.white,
  },
  serviceBlockTopSpacing: {
    marginTop: a(12),
  },
  serviceAccentBar: {
    width: l(3),
    height: '100%',
    minHeight: a(42),
    borderRadius: td(2),
    marginRight: l(12),
  },
  serviceInfoCol: {
    flex: 1,
  },
  serviceTitleText: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: Colors.corScreen,
  },
  serviceMetaText: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextInfo,
    marginTop: a(2),
  },
  serviceEmployeeText: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextLight,
    marginTop: a(2),
  },
  servicePriceText: {
    fontSize: td(14),
    fontFamily: fonts.robotoMedium,
    color: Colors.corScreen,
    marginLeft: l(12),
  },

  notesBlock: {
    marginHorizontal: l(16),
    marginBottom: a(14),
    padding: l(12),
    borderRadius: td(8),
    backgroundColor: Colors.corBoxSearch,
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
  },
  notesLabel: {
    fontSize: td(10),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextInfo,
    letterSpacing: 0.5,
    marginBottom: a(4),
  },
  notesText: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextTitle,
    lineHeight: td(18),
  },

  sectionBand: {
    backgroundColor: Colors.corBoxSearch,
    paddingHorizontal: l(16),
    paddingVertical: a(10),
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  sectionBandText: {
    fontSize: td(12),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextTitle,
  },

  paymentBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: l(16),
    paddingVertical: a(16),
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  paymentIconCircle: {
    width: td(42),
    height: td(42),
    borderRadius: td(21),
    backgroundColor: Colors.corBoxSearch,
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: l(12),
  },
  paymentInfoCol: {
    flex: 1,
  },
  paymentBadgePaid: {
    alignSelf: 'flex-start',
    paddingHorizontal: l(8),
    paddingVertical: a(2),
    borderRadius: td(4),
    marginBottom: a(4),
    backgroundColor: StatusTheme[AppointmentStatus.COMPLETED].bg,
    borderWidth: 1,
    borderColor: StatusTheme[AppointmentStatus.COMPLETED].border,
  },
  paymentBadgeTextPaid: {
    fontSize: td(10),
    fontFamily: fonts.robotoMedium,
    letterSpacing: 0.4,
    color: StatusTheme[AppointmentStatus.COMPLETED].text,
  },
  paymentDateText: {
    fontSize: td(12),
    fontFamily: fonts.robotoMedium,
    color: Colors.corScreen,
  },
  paymentMethodText: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextInfo,
    marginTop: a(2),
  },
  paymentAmountText: {
    fontSize: td(14),
    fontFamily: fonts.robotoMedium,
    color: Colors.corScreen,
    marginLeft: l(10),
  },

  actionListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: l(16),
    paddingVertical: a(16),
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionListText: {
    fontSize: td(14),
    fontFamily: fonts.robotoRegular,
    color: Colors.corScreen,
  },

  footer: {
    backgroundColor: Colors.white,
    paddingHorizontal: l(16),
    paddingTop: a(12),
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  footerPriceHeader: {
    marginBottom: a(12),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerPriceLabel: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextInfo,
  },
  footerPriceValue: {
    fontSize: td(18),
    fontFamily: fonts.robotoBold,
    color: Colors.corScreen,
    marginTop: a(2),
  },
  footerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(10),
  },
  btnIconDanger: {
    width: a(35),
    height: a(48),
    borderRadius: td(8),
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnIconNoShow: {
    width: a(35),
    height: a(48),
    borderRadius: td(8),
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnDarkPrimary: {
    backgroundColor: Colors.corScreen,
    height: a(48),
    borderRadius: td(8),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: l(8),
  },
  btnDarkPrimaryText: {
    fontSize: td(13),
    fontFamily: fonts.robotoBold,
    color: Colors.white,
    letterSpacing: 0.6,
  },
});