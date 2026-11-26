import { create } from 'zustand';

export interface SelectedClient {
  id: string;
  name: string;
  phone?: string;
  photoUrl?: string | null;
}

export interface SelectedService {
  id: string;
  name: string;
  price: number;
  durationInMinutes: number;
}

export interface SelectedEmployee {
  id: string;
  name: string;
  photoUrl?: string | null;
  specificOperatingHours?: any[];
}

interface ManualAppointmentState {
  client: SelectedClient | null;
  service: SelectedService | null;
  employee: SelectedEmployee | null;
  startTime: Date;
  endTime: Date;

  // Inicializa a stack (pode receber data/hora ou funcionário pré-selecionados da Agenda)
  initForm: (params?: {
    initialDate?: Date;
    initialEmployee?: SelectedEmployee | null;
  }) => void;

  setClient: (client: SelectedClient | null) => void;
  setService: (service: SelectedService) => void;
  setEmployee: (employee: SelectedEmployee | null) => void;
  setStartTime: (date: Date) => void;
  setEndTime: (date: Date) => void;
  resetForm: () => void;
}

// Arredonda a hora atual para o próximo bloco de 15 minutos (ex: 21:37 -> 21:45)
const getRoundedNow = () => {
  const now = new Date();
  const minutes = now.getMinutes();
  const roundedMinutes = Math.ceil(minutes / 15) * 15;
  now.setMinutes(roundedMinutes, 0, 0);
  return now;
};

export const useManualAppointmentStore = create<ManualAppointmentState>((set, get) => ({
  client: null,
  service: null,
  employee: null,
  startTime: getRoundedNow(),
  endTime: new Date(getRoundedNow().getTime() + 30 * 60000),

  initForm: (params) => {
    const baseStart = params?.initialDate ? new Date(params.initialDate) : getRoundedNow();
    const defaultEnd = new Date(baseStart.getTime() + 30 * 60000);

    set({
      client: null,
      service: null,
      employee: params?.initialEmployee || null,
      startTime: baseStart,
      endTime: defaultEnd,
    });
  },

  setClient: (client) => set({ client }),

  setService: (service) => {
    const { startTime } = get();
    const duration = service.durationInMinutes || 30;
    const calculatedEnd = new Date(startTime.getTime() + duration * 60000);

    set({
      service,
      endTime: calculatedEnd,
    });
  },

  setEmployee: (employee) => set({ employee }),

  setStartTime: (newStart) => {
    const { service } = get();
    const duration = service?.durationInMinutes || 30;
    const calculatedEnd = new Date(newStart.getTime() + duration * 60000);

    set({
      startTime: newStart,
      endTime: calculatedEnd,
    });
  },

  setEndTime: (newEnd) => set({ endTime: newEnd }),

  resetForm: () => {
    const start = getRoundedNow();
    set({
      client: null,
      service: null,
      employee: null,
      startTime: start,
      endTime: new Date(start.getTime() + 30 * 60000),
    });
  },
}));