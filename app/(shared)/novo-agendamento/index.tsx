import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { DateTimeWheelPicker } from '@/components/features/appointment/DateTimeWheelPicker';
import { fonts } from '@/assets/fonts/fonts';
import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { useCreateManualAppointment } from '@/hooks/useCreateManualAppointment';
import { useMyCompany } from '@/hooks/useMyCompany';
import { useManualAppointmentStore } from '@/store/useManualAppointmentStore';

const DAYS_ENUM = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const timeToMinutes = (timeStr: string) => {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export default function NovoAgendamentoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: company } = useMyCompany();
  const { mutateAsync: createAppointment, isPending } = useCreateManualAppointment();

  const {
    client,
    service,
    employee,
    startTime,
    endTime,
    setClient,
    setStartTime,
    setEndTime,
    resetForm,
  } = useManualAppointmentStore();

  // Controles nativos para selecionar Data e Hora
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | 'endTime' | null>(null);

  // Formata "Hoje • 21:45" ou "22/11 • 14:30" igual à imagem
  const formattedStartLabel = useMemo(() => {
    const now = new Date();
    const isToday = startTime.toDateString() === now.toDateString();

    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const isTomorrow = startTime.toDateString() === tomorrow.toDateString();

    const timePart = startTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    if (isToday) return `Hoje • ${timePart}`;
    if (isTomorrow) return `Amanhã • ${timePart}`;

    const datePart = startTime.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return `${datePart} • ${timePart}`;
  }, [startTime]);

  const formattedEndLabel = useMemo(() => {
    return endTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }, [endTime]);

  // Verifica se o horário selecionado ultrapassa o expediente do funcionário ou da loja
  const scheduleWarningMessage = useMemo(() => {
    if (!company) return null;

    const now = new Date();
    const isPast = startTime.getTime() < now.getTime() - 60000;
    const dayKey = DAYS_ENUM[startTime.getDay()];
    const startMins = startTime.getHours() * 60 + startTime.getMinutes();
    const endMins = endTime.getHours() * 60 + endTime.getMinutes();

    if (endMins <= startMins) {
      return 'Tempo de serviço excede horário de funcionamento';
    }

    const empSpecific = employee?.specificOperatingHours;
    const storeHours = company.operatingHours || [];

    const activeRule =
      empSpecific && empSpecific.length > 0
        ? empSpecific.find((oh: any) => oh.daysOfWeek?.includes(dayKey))
        : storeHours.find((oh: any) => !oh.employee && oh.daysOfWeek?.includes(dayKey));

    if (!activeRule) {
      return employee
        ? `${employee.name} está de folga / loja fechada neste dia`
        : 'A loja está fechada neste dia da semana';
    }

    const openMins = timeToMinutes(activeRule.openingTime);
    const closeMins = timeToMinutes(activeRule.closingTime);

    if (startMins < openMins || endMins > closeMins) {
      return 'Tempo de serviço excede horário de funcionamento';
    }

    if (activeRule.breakStartTime && activeRule.breakEndTime) {
      const bStart = timeToMinutes(activeRule.breakStartTime);
      const bEnd = timeToMinutes(activeRule.breakEndTime);
      if (startMins < bEnd && endMins > bStart) {
        return 'Horário sobrepõe o intervalo/almoço';
      }
    }

    if (isPast) {
      return 'Lançamento retroativo (horário já passou)';
    }

    return null;
  }, [company, employee, startTime, endTime]);

  const handleDateChange = (_event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      const currentMode = pickerMode;
      setPickerMode(null);

      if (!selectedDate) return;

      if (currentMode === 'date') {
        // Após escolher a data no Android, mantém a hora atual e abre o seletor de hora
        const updated = new Date(selectedDate);
        updated.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
        setStartTime(updated);
        setTimeout(() => setPickerMode('time'), 150);
      } else if (currentMode === 'time') {
        const updated = new Date(startTime);
        updated.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
        setStartTime(updated);
      } else if (currentMode === 'endTime') {
        const updated = new Date(startTime);
        updated.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
        if (updated > startTime) {
          setEndTime(updated);
        }
      }
    } else if (selectedDate) {
      // iOS
      if (pickerMode === 'time' || pickerMode === 'date') {
        setStartTime(selectedDate);
      } else if (pickerMode === 'endTime' && selectedDate > startTime) {
        setEndTime(selectedDate);
      }
    }
  };

  const canSave = Boolean(service) && !isPending;

  const handleSave = async () => {
    if (!service || !company?.id) return;

    try {
      await createAppointment({
        companyId: company.id,
        clientId: client?.id || null,
        serviceId: service.id,
        employeeId: employee?.id || null,
        startTime,
        endTime,
      });

      Toast.show({
        type: 'success',
        text1: 'Agendamento criado!',
        text2: `${service.name} agendado para ${formattedStartLabel}.`,
      });

      resetForm();
      router.back();
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Erro ao agendar',
        text2:
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          'Não foi possível salvar o agendamento.',
      });
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* HEADER SIMPLES PADRÃO DA IMAGEM */}
      <View style={[styles.header, { paddingTop: insets.top + a(10) }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={td(22)} color={Colors.corTextTitle} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Novo agendamento</Text>
        <View style={{ width: td(32) }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* CARD TRACEJADO DE CLIENTE */}
        <TouchableOpacity
          style={[styles.clientDashedCard, client && styles.clientSelectedCard]}
          activeOpacity={0.75}
          onPress={() =>
            router.push({ pathname: '/(main)/(stack)/clientes', params: { mode: 'select' } } as any)
          }
        >
          <View style={styles.clientAvatarCircle}>
            {client?.photoUrl ? (
              <Image source={{ uri: client.photoUrl }} style={styles.clientAvatarImg} />
            ) : client ? (
              <Text style={styles.clientInitials}>
                {client.name.substring(0, 1).toUpperCase()}
              </Text>
            ) : (
              <Ionicons name="person-outline" size={td(24)} color={Colors.corTextSecondary}/>
            )}
          </View>

          <View style={styles.clientInfoCol}>
            {client ? (
              <>
                <Text style={styles.clientSelectedName} numberOfLines={1}>
                  {client.name}
                </Text>
                <Text style={styles.clientSelectedSub} numberOfLines={1}>
                  {client.phone || 'Cliente cadastrado'}
                </Text>
              </>
            ) : (
              <Text style={styles.clientPlaceholderText}>
                Selecione um cliente ou deixe em branco para chegada
              </Text>
            )}
          </View>

          {client ? (
            <TouchableOpacity
              onPress={() => setClient(null)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.clearClientBtn}
            >
              <Ionicons name="close-circle" size={td(20)} color={Colors.corTextSecondary}/>
            </TouchableOpacity>
          ) : (
            <Ionicons name="chevron-forward" size={td(18)} color={Colors.corTextSecondary}/>
          )}
        </TouchableOpacity>

        {/* INPUT COM RÓTULO NA BORDA: SERVIÇO */}
        <View style={styles.fieldWrapper}>
          <View style={styles.floatingLabelBadge}>
            <Text style={styles.floatingLabelText}>SERVIÇO</Text>
          </View>
          <TouchableOpacity
            style={styles.outlinedInputBox}
            activeOpacity={0.75}
            onPress={() =>
              router.push({ pathname: '/(main)/(stack)/servicos', params: { mode: 'select' } } as any)
            }
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.inputValueText, !service && styles.inputPlaceholderText]}
                numberOfLines={1}
              >
                {service ? service.name : 'Selecione o serviço'}
              </Text>
              {service && (
                <Text style={styles.serviceMetaSubtext}>
                  {service.durationInMinutes} min • R$ {Number(service.price).toFixed(2)}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-down" size={td(18)} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* LINHA DUPLA: DATA E HORA DE INÍCIO + FIM */}
        <View style={styles.dateTimeRow}>
          {/* DATA E HORA DE INÍCIO */}
          <View style={[styles.fieldWrapper, { flex: 1 }]}>
            <View style={styles.floatingLabelBadge}>
              <Text style={styles.floatingLabelText}>DATA E HORA DE INÍCIO</Text>
            </View>
            <TouchableOpacity
              style={styles.outlinedInputBox}
              activeOpacity={0.75}
              onPress={() => setPickerMode('date')}
            >
              <Text style={styles.inputValueText} numberOfLines={1}>
                {formattedStartLabel}
              </Text>
              <Ionicons name="chevron-down" size={td(18)} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* FIM (CALCULADO AUTOMATICAMENTE) */}
          <View style={[styles.fieldWrapper, { width: l(105) }]}>
            <View style={styles.floatingLabelBadge}>
              <Text style={styles.floatingLabelText}>FIM</Text>
            </View>
            <TouchableOpacity
              style={styles.outlinedInputBox}
              activeOpacity={0.75}
              onPress={() => setPickerMode('endTime')}
            >
              <Text style={styles.inputValueText}>{formattedEndLabel}</Text>
              <Ionicons name="chevron-down" size={td(18)} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        </View>

        {/* INPUT COM RÓTULO NA BORDA: FUNCIONÁRIO + BANNER LARANJA DE ALERTA */}
        <View style={styles.fieldWrapper}>
          <View style={styles.floatingLabelBadge}>
            <Text style={[styles.floatingLabelText, scheduleWarningMessage && { color: '#FF7A00' }]}>
              FUNCIONÁRIO
            </Text>
          </View>

          <View
            style={[
              styles.employeeCardContainer,
              scheduleWarningMessage && styles.employeeCardWarningBorder,
            ]}
          >
            <TouchableOpacity
              style={styles.employeeSelectInner}
              activeOpacity={0.75}
              onPress={() =>
                router.push({ pathname: '/(main)/(stack)/funcionarios', params: { mode: 'select' } } as any)
              }
            >
              <View style={styles.employeeAvatarCircle}>
                {employee?.photoUrl ? (
                  <Image source={{ uri: employee.photoUrl }} style={styles.employeeAvatarImg} />
                ) : (
                  <Ionicons name='person-outline' color={Colors.corTextSecondary}/>
                )}
              </View>
  
              <Text
                style={[styles.inputValueText, { flex: 1 }, !employee && styles.inputPlaceholderText]}
                numberOfLines={1}
              >
                {employee ? employee.name : 'Qualquer profissional disponível'}
              </Text>

              <Ionicons name="chevron-down" size={td(18)} color="#94A3B8" />
            </TouchableOpacity>

            {/* Faixa laranja inferior igual ao print quando excede o expediente */}
            {scheduleWarningMessage && (
              <View style={styles.warningBottomStrip}>
                <Text style={styles.warningBottomStripText}>{scheduleWarningMessage}</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* DATE/TIME PICKER NATIVO */}
      {pickerMode && (
        <DateTimeWheelPicker
        visible={Boolean(pickerMode)}
        title={pickerMode === 'endTime' ? 'Horário de término' : 'Data e hora de início'}
        initialDate={pickerMode === 'endTime' ? endTime : startTime}
        onCancel={() => setPickerMode(null)}
        onConfirm={(chosenDate) => {
          const currentMode = pickerMode;
          setPickerMode(null);

          if (currentMode === 'endTime') {
            if (chosenDate > startTime) {
              setEndTime(chosenDate);
            }
          } else {
            setStartTime(chosenDate);
          }
        }}
      />
      )}

      {/* BOTÃO SALVAR FIXO NO RODAPÉ */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, a(20)) }]}>
        <TouchableOpacity
          style={[styles.btnSave, !canSave && styles.btnSaveDisabled]}
          activeOpacity={0.85}
          disabled={!canSave}
          onPress={handleSave}
        >
          {isPending ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.btnSaveText}>SALVAR</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: l(16),
    paddingBottom: a(14),
    backgroundColor: Colors.white,
  },
  backBtn: {
    width: td(32),
    height: td(32),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: td(17),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
  },
  scrollContent: {
    paddingHorizontal: l(16),
    paddingTop: a(10),
    paddingBottom: a(40),
  },

  // Card Tracejado de Cliente
  clientDashedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    borderStyle: 'dashed',
    borderRadius: td(12),
    paddingHorizontal: l(14),
    paddingVertical: a(14),
    marginBottom: a(22),
    gap: l(12),
  },
  clientSelectedCard: {
    borderStyle: 'solid',
    backgroundColor: Colors.white, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  clientAvatarCircle: {
    width: td(44),
    height: td(44),
    borderRadius: td(22),
    borderWidth: 1,
    borderColor: Colors.gray, 
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  clientAvatarImg: {
    width: '100%',
    height: '100%',
  },
  clientInitials: {
    fontSize: td(16),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
  },
  clientInfoCol: {
    flex: 1,
  },
  clientPlaceholderText: {
    fontSize: td(13),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
    lineHeight: td(18),
  },
  clientSelectedName: {
    fontSize: td(15),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextTitle,
  },
  clientSelectedSub: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
    marginTop: a(2),
  },
  clearClientBtn: {
    padding: l(4),
  },

  // 2. Inputs com Floating Label recortado na borda
  fieldWrapper: {
    marginBottom: a(20),
    position: 'relative',
  },
  floatingLabelBadge: {
    position: 'absolute',
    top: -a(7),
    left: l(12),
    backgroundColor: Colors.white,
    paddingHorizontal: l(4),
    zIndex: 2,
  },
  floatingLabelText: {
    fontSize: td(10),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextInfo,
    letterSpacing: 0.4,
  },
  outlinedInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
    borderRadius: td(10),
    paddingHorizontal: l(14),
    minHeight: a(50),
    paddingVertical: a(10),
    backgroundColor: Colors.white,
  },
  inputValueText: {
    fontSize: td(15),
    fontFamily: fonts.robotoMedium,
    color: Colors.corTextTitle,
  },
  inputPlaceholderText: {
    color: '#94A3B8',
    fontFamily: fonts.robotoRegular,
  },
  serviceMetaSubtext: {
    fontSize: td(11),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextSecondary,
    marginTop: a(2),
  },

  dateTimeRow: {
    flexDirection: 'row',
    gap: l(10),
  },

  // 4. Card de Funcionário com suporte à faixa laranja de alerta
  employeeCardContainer: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: td(10),
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  employeeCardWarningBorder: {
    borderColor: '#FF7A00',
    borderWidth: 1,
  },
  employeeSelectInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: l(14),
    minHeight: a(50),
    paddingVertical: a(8),
    gap: l(10),
  },
  employeeAvatarCircle: {
    width: td(28),
    height: td(28),
    borderRadius: td(14),
    backgroundColor: Colors.corContainer,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  employeeAvatarImg: {
    width: '100%',
    height: '100%',
  },
  employeeInitialText: {
    fontSize: td(12),
    fontFamily: fonts.robotoBold,
    color: '#475569',
  },
  warningBottomStrip: {
    backgroundColor: '#FF7A00',
    paddingHorizontal: l(12),
    paddingVertical: a(4),
  },
  warningBottomStripText: {
    fontSize: td(11),
    fontFamily: fonts.robotoMedium,
    color: Colors.white,
  },

  // Rodapé
  footer: {
    paddingHorizontal: l(16),
    paddingTop: a(12),
    backgroundColor: Colors.white,
  },
  btnSave: {
    backgroundColor: Colors.corButton,
    height: a(48),
    borderRadius: td(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSaveDisabled: {
    backgroundColor: '#E2E8F0',
  },
  btnSaveText: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: Colors.white,
    letterSpacing: 0.5,
  },
});