import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { useAppointmentDetailStore } from '@/store/useAppointmentDetailStore';

interface LinkClientParams {
  appointmentId: string;
  companyClientId: string;
  clientPhone?: string;
}

export const useLinkClientToAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ appointmentId, companyClientId }: LinkClientParams) => {
      const { data } = await api.patch(`/appointments/${appointmentId}/link-client`, {
        companyClientId,
      });
      return data;
    },
    onSuccess: (updatedAppointment, variables) => {
      const current = useAppointmentDetailStore.getState().selectedAppointment;

      // Atualiza a tela de detalhes instantaneamente (preservando clientPhone para os botões Ligar/WhatsApp)
      useAppointmentDetailStore.getState().setSelectedAppointment({
        ...current,
        ...updatedAppointment,
        clientPhone: variables.clientPhone || updatedAppointment?.clientPhone,
      });

      queryClient.invalidateQueries({ queryKey: ['company-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['daily-queue'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-history'] });
      queryClient.invalidateQueries({queryKey: ['agenda'], exact: false})  
    },
  });
};

export const useUnlinkClientFromAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (appointmentId: string) => {
      const { data } = await api.patch(`/appointments/${appointmentId}/unlink-client`);
      return data;
    },
    onSuccess: (updatedAppointment) => {
      const current = useAppointmentDetailStore.getState().selectedAppointment;

      useAppointmentDetailStore.getState().setSelectedAppointment({
        ...current,
        ...updatedAppointment,
        clientId: null,
        clientName: 'Sem nome',
        clientPhone: undefined,
        clientAvatarUrl: null,
      });

      queryClient.invalidateQueries({ queryKey: ['agenda'] });
      queryClient.invalidateQueries({ queryKey: ['company-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['daily-queue'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-history'] });
    },
  });
};