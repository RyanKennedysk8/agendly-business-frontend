import { create } from 'zustand';
import Toast from 'react-native-toast-message';

export type OperatingHoursContext = 'COMPANY' | 'EMPLOYEE';

export interface BreakInterval {
  id: string;
  start: string;
  end: string;
}

export interface DaySchedule {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  breaks: BreakInterval[];
}

export type WeekSchedule = Record<string, DaySchedule>;

// Contrato exato esperado e retornado pelo CompanyDTOs.OperatingHoursResponse no Spring Boot
export interface ApiOperatingHoursDTO {
  id?: string;
  daysOfWeek: string[];
  openingTime: string;
  closingTime: string;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
}

const DAYS_KEYS = [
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

const timeToMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const createDefaultSchedule = (): WeekSchedule => ({
  MONDAY: { isOpen: true, openTime: '08:00', closeTime: '18:00', breaks: [] },
  TUESDAY: { isOpen: true, openTime: '08:00', closeTime: '18:00', breaks: [] },
  WEDNESDAY: { isOpen: true, openTime: '08:00', closeTime: '18:00', breaks: [] },
  THURSDAY: { isOpen: true, openTime: '08:00', closeTime: '18:00', breaks: [] },
  FRIDAY: { isOpen: true, openTime: '08:00', closeTime: '18:00', breaks: [] },
  SATURDAY: { isOpen: true, openTime: '08:00', closeTime: '14:00', breaks: [] },
  SUNDAY: { isOpen: false, openTime: '08:00', closeTime: '18:00', breaks: [] },
});

/**
 * Converte o array vindo do Backend (OperatingHoursResponse[]) para o formato WeekSchedule da Store
 */
export const mapApiHoursToSchedule = (apiHours?: ApiOperatingHoursDTO[] | null): WeekSchedule => {
  const schedule: WeekSchedule = {};

  DAYS_KEYS.forEach((day) => {
    schedule[day] = { isOpen: false, openTime: '08:00', closeTime: '18:00', breaks: [] };
  });

  if (!apiHours || !Array.isArray(apiHours) || apiHours.length === 0) {
    return schedule;
  }

  const formatHHmm = (timeStr?: string | null) => (timeStr ? timeStr.substring(0, 5) : '');

  apiHours.forEach((oh) => {
    const daysList = oh.daysOfWeek || [];
    daysList.forEach((dayKey) => {
      if (schedule[dayKey]) {
        const hasBreak = Boolean(oh.breakStartTime && oh.breakEndTime);
        schedule[dayKey] = {
          isOpen: true,
          openTime: formatHHmm(oh.openingTime) || '08:00',
          closeTime: formatHHmm(oh.closingTime) || '18:00',
          breaks: hasBreak
            ? [
                {
                  id: `${dayKey}-break-1`,
                  start: formatHHmm(oh.breakStartTime),
                  end: formatHHmm(oh.breakEndTime),
                },
              ]
            : [],
        };
      }
    });
  });

  return schedule;
};

/**
 * Converte o WeekSchedule da Store para o payload exato que o Spring Boot espera
 */
export const mapScheduleToApiPayload = (schedule: WeekSchedule): ApiOperatingHoursDTO[] => {
  return DAYS_KEYS.filter((dayKey) => schedule[dayKey]?.isOpen).map((dayKey) => {
    const dayData = schedule[dayKey];
    const firstBreak = dayData.breaks && dayData.breaks.length > 0 ? dayData.breaks[0] : null;

    return {
      daysOfWeek: [dayKey],
      openingTime: dayData.openTime,
      closingTime: dayData.closeTime,
      breakStartTime: firstBreak ? firstBreak.start : null,
      breakEndTime: firstBreak ? firstBreak.end : null,
    };
  });
};

interface OperatingHoursState {
  context: OperatingHoursContext;
  isEditingExistingCompany: boolean;
  schedule: WeekSchedule;
  companyScheduleBounds: WeekSchedule | null;

  // Inicializadores
  setContext: (context: OperatingHoursContext) => void;
  setSchedule: (schedule: WeekSchedule) => void;
  initStore: (params: {
    context: OperatingHoursContext;
    isEditingExistingCompany?: boolean;
    initialSchedule?: WeekSchedule;
    companyScheduleBounds?: WeekSchedule | null;
  }) => void;
  loadFromApi: (params: {
    context: OperatingHoursContext;
    isEditingExistingCompany?: boolean;
    apiHours?: ApiOperatingHoursDTO[] | null;
    companyApiHoursBounds?: ApiOperatingHoursDTO[] | null;
  }) => void;

  // Ações de Edição e Validação
  updateDay: (day: string, data: Partial<DaySchedule>) => void;
  addBreak: (day: string) => void;
  removeBreak: (day: string, breakId: string) => void;
  updateTimeWithValidation: (day: string, field: 'openTime' | 'closeTime', value: string) => boolean;
  updateBreakTimeWithValidation: (day: string, breakId: string, field: 'start' | 'end', value: string) => boolean;

  // Exportação e Reset
  toApiPayload: () => ApiOperatingHoursDTO[];
  resetToDefault: () => void;
}

export const useOperatingHoursStore = create<OperatingHoursState>((set, get) => ({
  context: 'COMPANY',
  isEditingExistingCompany: false,
  schedule: createDefaultSchedule(),
  companyScheduleBounds: null,

  setContext: (context) => set({ context }),

  setSchedule: (schedule) =>
    set({ schedule: JSON.parse(JSON.stringify(schedule)) }),

  initStore: ({
    context,
    isEditingExistingCompany = false,
    initialSchedule,
    companyScheduleBounds = null,
  }) => {
    set({
      context,
      isEditingExistingCompany,
      schedule: initialSchedule
        ? JSON.parse(JSON.stringify(initialSchedule))
        : createDefaultSchedule(),
      companyScheduleBounds: companyScheduleBounds
        ? JSON.parse(JSON.stringify(companyScheduleBounds))
        : null,
    });
  },

  loadFromApi: ({
    context,
    isEditingExistingCompany = false,
    apiHours,
    companyApiHoursBounds,
  }) => {
    const mappedBounds = companyApiHoursBounds
      ? mapApiHoursToSchedule(companyApiHoursBounds)
      : null;

    // Se for funcionário sem horários personalizados ainda, inicia copiando o padrão da loja
    const hasCustomHours = apiHours && apiHours.length > 0;
    const mappedSchedule = hasCustomHours
      ? mapApiHoursToSchedule(apiHours)
      : mappedBounds
      ? JSON.parse(JSON.stringify(mappedBounds))
      : createDefaultSchedule();

    set({
      context,
      isEditingExistingCompany,
      schedule: mappedSchedule,
      companyScheduleBounds: mappedBounds,
    });
  },

  updateDay: (day, data) => {
    const { context, companyScheduleBounds, schedule } = get();
    const currentDay = schedule[day];
    if (!currentDay) return;

    // REGRA 1: Funcionário não pode abrir um dia em que a loja está fechada
    if (context === 'EMPLOYEE' && data.isOpen === true && companyScheduleBounds) {
      const storeDay = companyScheduleBounds[day];
      if (storeDay && !storeDay.isOpen) {
        Toast.show({
          type: 'error',
          text1: 'Loja Fechada',
          text2: `A loja não abre na ${DAYS_TRANSLATION[day]}. Abra a loja primeiro.`,
        });
        return;
      }

      // Ao ativar o dia para o funcionário, garante que os horários iniciais respeitam a janela da loja
      if (storeDay && storeDay.isOpen) {
        const empOpenMins = timeToMinutes(currentDay.openTime);
        const empCloseMins = timeToMinutes(currentDay.closeTime);
        const storeOpenMins = timeToMinutes(storeDay.openTime);
        const storeCloseMins = timeToMinutes(storeDay.closeTime);

        const safeOpen = empOpenMins < storeOpenMins ? storeDay.openTime : currentDay.openTime;
        const safeClose = empCloseMins > storeCloseMins ? storeDay.closeTime : currentDay.closeTime;

        set({
          schedule: {
            ...schedule,
            [day]: {
              ...currentDay,
              ...data,
              openTime: safeOpen,
              closeTime: safeClose,
            },
          },
        });
        return;
      }
    }

    set({
      schedule: {
        ...schedule,
        [day]: { ...currentDay, ...data },
      },
    });
  },

  addBreak: (day) =>
    set((state) => {
      const currentDay = state.schedule[day];
      if (!currentDay) return state;

      // Como a entidade OperatingHours do Backend suporta 1 intervalo (breakStartTime / breakEndTime)
      if (currentDay.breaks.length >= 1) {
        Toast.show({
          type: 'info',
          text1: 'Limite de intervalo',
          text2: 'É permitido configurar 1 intervalo principal por dia.',
        });
        return state;
      }

      // Sugere um intervalo válido dentro do expediente atual
      const openMins = timeToMinutes(currentDay.openTime);
      const closeMins = timeToMinutes(currentDay.closeTime);
      let defaultStart = '12:00';
      let defaultEnd = '13:00';

      if (timeToMinutes(defaultStart) < openMins || timeToMinutes(defaultEnd) > closeMins) {
        const midMins = Math.floor((openMins + closeMins) / 2);
        const startH = String(Math.floor(midMins / 60)).padStart(2, '0');
        const endH = String(Math.min(23, Math.floor(midMins / 60) + 1)).padStart(2, '0');
        defaultStart = `${startH}:00`;
        defaultEnd = `${endH}:00`;
      }

      const newBreak: BreakInterval = {
        id: Math.random().toString(36).substring(2, 9),
        start: defaultStart,
        end: defaultEnd,
      };

      return {
        schedule: {
          ...state.schedule,
          [day]: {
            ...currentDay,
            breaks: [...currentDay.breaks, newBreak],
          },
        },
      };
    }),

  removeBreak: (day, breakId) =>
    set((state) => ({
      schedule: {
        ...state.schedule,
        [day]: {
          ...state.schedule[day],
          breaks: state.schedule[day].breaks.filter((b) => b.id !== breakId),
        },
      },
    })),

  updateTimeWithValidation: (day, field, value) => {
    const { context, companyScheduleBounds, schedule } = get();
    const currentDay = schedule[day];
    if (!currentDay) return false;

    const candidateOpen = field === 'openTime' ? value : currentDay.openTime;
    const candidateClose = field === 'closeTime' ? value : currentDay.closeTime;

    const openMins = timeToMinutes(candidateOpen);
    const closeMins = timeToMinutes(candidateClose);

    // Validação Básica: Fim deve ser após o Início
    if (closeMins <= openMins) {
      Toast.show({
        type: 'error',
        text1: 'Horário Inválido',
        text2: 'O horário de término deve ser após o horário de início.',
      });
      return false;
    }

    // Validação de Hierarquia: Funcionário subordinado ao horário da Loja
    if (context === 'EMPLOYEE' && companyScheduleBounds && companyScheduleBounds[day]) {
      const storeDay = companyScheduleBounds[day];
      if (!storeDay.isOpen) {
        Toast.show({
          type: 'error',
          text1: 'Loja Fechada',
          text2: `A loja não funciona na ${DAYS_TRANSLATION[day]}.`,
        });
        return false;
      }

      const storeOpenMins = timeToMinutes(storeDay.openTime);
      const storeCloseMins = timeToMinutes(storeDay.closeTime);
      const selectedMins = timeToMinutes(value);

      if (field === 'openTime' && selectedMins < storeOpenMins) {
        Toast.show({
          type: 'error',
          text1: 'Fora do horário da loja',
          text2: `Na ${DAYS_TRANSLATION[day]}, a loja só abre às ${storeDay.openTime}.`,
        });
        return false;
      }

      if (field === 'closeTime' && selectedMins > storeCloseMins) {
        Toast.show({
          type: 'error',
          text1: 'Fora do horário da loja',
          text2: `Na ${DAYS_TRANSLATION[day]}, a loja fecha às ${storeDay.closeTime}.`,
        });
        return false;
      }
    }

    set({
      schedule: {
        ...schedule,
        [day]: {
          ...currentDay,
          openTime: candidateOpen,
          closeTime: candidateClose,
        },
      },
    });
    return true;
  },

  updateBreakTimeWithValidation: (day, breakId, field, value) => {
    const { schedule } = get();
    const currentDay = schedule[day];
    if (!currentDay) return false;

    const targetBreak = currentDay.breaks.find((b) => b.id === breakId);
    if (!targetBreak) return false;

    const candidateStart = field === 'start' ? value : targetBreak.start;
    const candidateEnd = field === 'end' ? value : targetBreak.end;

    const startMins = timeToMinutes(candidateStart);
    const endMins = timeToMinutes(candidateEnd);
    const openMins = timeToMinutes(currentDay.openTime);
    const closeMins = timeToMinutes(currentDay.closeTime);

    if (endMins <= startMins) {
      Toast.show({
        type: 'error',
        text1: 'Intervalo Inválido',
        text2: 'O fim do intervalo deve ser após o início.',
      });
      return false;
    }

    if (startMins < openMins || endMins > closeMins) {
      Toast.show({
        type: 'error',
        text1: 'Fora do Expediente',
        text2: `O intervalo deve estar entre ${currentDay.openTime} e ${currentDay.closeTime}.`,
      });
      return false;
    }

    set({
      schedule: {
        ...schedule,
        [day]: {
          ...currentDay,
          breaks: currentDay.breaks.map((b) =>
            b.id === breakId ? { ...b, [field]: value } : b
          ),
        },
      },
    });
    return true;
  },

  toApiPayload: () => {
    return mapScheduleToApiPayload(get().schedule);
  },

  resetToDefault: () =>
    set({
      schedule: createDefaultSchedule(),
      companyScheduleBounds: null,
      isEditingExistingCompany: false,
    }),
}));