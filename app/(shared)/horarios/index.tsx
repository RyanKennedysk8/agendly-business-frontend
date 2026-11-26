import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  ActivityIndicator 
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { useQueryClient } from '@tanstack/react-query';

import { l, a, td } from '@/constants/responsive';
import { Colors } from '@/colors/color';
import { fonts } from '@/assets/fonts/fonts';
import { useOperatingHoursStore, mapScheduleToApiPayload } from '@/store/useOperatingHoursStore';
import api from '@/services/api';

const DAYS_ORDER = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

const DAYS_TRANSLATION: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
};

export default function HorariosScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { schedule, context, isEditingExistingCompany } = useOperatingHoursStore();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const payload = mapScheduleToApiPayload(schedule);

    // Impede que a loja seja salva com todos os 7 dias fechados
    if (context === 'COMPANY' && payload.length === 0) {
      Toast.show({
        type: 'error',
        text1: 'Nenhum dia aberto',
        text2: 'Mantenha pelo menos um dia da semana aberto para funcionamento.',
      });
      return;
    }

    // Fluxo 1: Gerenciando o horário de uma loja já existente no sistema
    if (context === 'COMPANY' && isEditingExistingCompany) {
      try {
        setIsSaving(true);
        await api.put('/companies/my-company/operating-hours', payload);

        // Invalida os caches para refletir imediatamente os novos horários da loja e o Auto-Clamp nos funcionários
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['my-company'] }),
          queryClient.invalidateQueries({ queryKey: ['company-employees'] }),
          queryClient.invalidateQueries({ queryKey: ['employees'] }),
        ]);

        Toast.show({
          type: 'success',
          text1: 'Horários atualizados!',
          text2: 'O funcionamento da loja e da equipe foram sincronizados.',
        });

        router.back();
      } catch (error: any) {
        Toast.show({
          type: 'error',
          text1: 'Erro ao salvar horários',
          text2: error?.response?.data?.message || 'Não foi possível salvar as alterações.',
        });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    // Fluxo 2: Criação/Edição de Funcionário ou Onboarding Inicial da Empresa
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={td(24)} color={Colors.corText} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>
          {context === 'COMPANY' ? 'Seu horário de funcionamento' : 'Horário do Profissional'}
        </Text>
        <Text style={styles.subtitle}>
          {context === 'COMPANY'
            ? 'Quando os clientes podem reservar com você? Os horários da equipe respeitarão estes limites.'
            : 'Defina a jornada deste profissional dentro do horário de abertura da loja.'}
        </Text>

        <View style={styles.list}>
          {DAYS_ORDER.map((dayKey) => {
            const dayData = schedule[dayKey];
            if (!dayData) return null;

            const hasBreak = dayData.isOpen && dayData.breaks && dayData.breaks.length > 0;
            const firstBreak = hasBreak ? dayData.breaks[0] : null;

            return (
              <TouchableOpacity
                key={dayKey}
                style={hasBreak ? styles.dayRow : styles.dayRowBreak}
                activeOpacity={0.7}
                onPress={() => router.push(`/(shared)/horarios/${dayKey}` as any)}
              >
                <View>
                  <Text style={styles.dayName}>{DAYS_TRANSLATION[dayKey]}</Text>
                  {hasBreak && firstBreak && (
                    <Text style={styles.breakSubtext}>
                      Pausa: {firstBreak.start} - {firstBreak.end}
                    </Text>
                  )}
                </View>

                <View style={styles.dayStatus}>
                  <Text style={[styles.timeText, !dayData.isOpen && styles.closedText]}>
                    {dayData.isOpen ? `${dayData.openTime} - ${dayData.closeTime}` : 'Fechado'}
                  </Text>
                  <Ionicons name="chevron-forward" size={td(18)} color="#CBD5E1" />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.btnSave, isSaving && { opacity: 0.6 }]} 
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.8}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.btnSaveText}>
              {context === 'COMPANY' && isEditingExistingCompany ? 'Salvar Alterações' : 'Continuar'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  header: {
    paddingHorizontal: l(20),
    paddingTop: a(10),
    paddingBottom: a(10),
  },
  backBtn: {
    width: td(40),
    height: td(40),
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: l(20),
  },
  title: {
    fontSize: td(24),
    fontFamily: fonts?.robotoBold,
    color: '#1E293B',
    marginBottom: a(8),
  },
  subtitle: {
    fontSize: td(14),
    fontFamily: fonts?.robotoRegular,
    color: '#64748B',
    marginBottom: a(24),
    lineHeight: td(20),
  },
  list: {
    borderTopWidth: 1,
    borderColor: '#F1F5F9',
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: a(10),
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  dayRowBreak: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: a(18),
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },

  dayName: {
    fontSize: td(16),
    fontFamily: fonts?.robotoMedium,
    color: '#1E293B',
  },
  breakSubtext: {
    fontSize: td(12),
    fontFamily: fonts?.robotoRegular,
    color: '#94A3B8',
    marginTop: a(2)
  },
  dayStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(10),
  },
  timeText: {
    fontSize: td(15),
    fontFamily: fonts?.robotoRegular,
    color: '#475569',
  },
  closedText: {
    color: '#94A3B8',
  },
  footer: {
    padding: l(10),
  },
  btnSave: {
    backgroundColor: Colors.corButton,
    height: a(44),
    borderRadius: td(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSaveText: {
    color: '#FFF',
    fontSize: td(16),
    fontFamily: fonts?.robotoBold,
  },
});