import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';

export interface ManualAppointmentPayload {
  companyId: string;
  employeeId?: string | null;
  serviceId: string;
  startTime: string; // Formato ISO Local: "YYYY-MM-DDTHH:mm:00"
  companyClientId?: string | null;
  notes?: string | null;
}

export const useCreateManualAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      companyId: string;
      clientId?: string | null;
      serviceId: string;
      employeeId?: string | null;
      startTime: Date;
      endTime: Date;
    }) => {
      const payload = {
        companyId: data.companyId,
        employeeId: data.employeeId || null,
        serviceId: data.serviceId,
        startTime: formatLocalISO(data.startTime),
        endTime: formatLocalISO(data.endTime),
        companyClientId: data.clientId || null,
        manualOverride: true,
        notes: null,
      };

      // Aponta para @PostMapping raiz de /api/v1/appointments
      const response = await api.post('/appointments', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-queue'] });
      queryClient.invalidateQueries({ queryKey: ['company-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-history'] });
      queryClient.invalidateQueries({queryKey: ['agenda'],exact: false,});
    },
  });
};

const formatLocalISO = (date: Date) => {
  const yyyy = date.getFullYear();
  const MM = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${MM}-${dd}T${hh}:${mm}:00`;
};