const DAYS_MAP = [
    'SUNDAY', 
    'MONDAY', 
    'TUESDAY', 
    'WEDNESDAY', 
    'THURSDAY', 
    'FRIDAY', 
    'SATURDAY'
];


const extractBreaks = (schedule: any) => {
    if (!schedule) return [];

    // 1. Se o seu backend envia um Array de intervalos
    if (Array.isArray(schedule.breaks)) return schedule.breaks;
    if (Array.isArray(schedule.breakTimes)) return schedule.breakTimes;
    if (Array.isArray(schedule.intervals)) return schedule.intervals;

    const start = schedule.intervalStart || schedule.breakStart || schedule.lunchStart || schedule.breakStartTime;
    const end = schedule.intervalEnd || schedule.breakEnd || schedule.lunchEnd || schedule.breakEndTime;

    if (start && end) {
        return [{ startTime: start, endTime: end }];
    }

    return [];
};

export const getGlobalWorkBounds = () => {
    return { startHour: 8, endHour: 20 };
};



export const getDailyWorkBounds = (
    operatingHours: any[],
    date: Date,
    appointments: any[] = []
) => {
    const todayStr = DAYS_MAP[date.getDay()];
    const storeSchedule = operatingHours?.find((h: any) => h.daysOfWeek?.includes(todayStr));

    let baseStartHour = 8;
    let baseEndHour = 18;

    if (storeSchedule && storeSchedule.openingTime && storeSchedule.closingTime && !storeSchedule.isDayOff) {
        baseStartHour = parseInt(storeSchedule.openingTime.split(':')[0], 10);
        baseEndHour = parseInt(storeSchedule.closingTime.split(':')[0], 10);
    }

    // Expande dinamicamente os limites caso existam agendamentos fora do expediente neste dia
    let minHour = baseStartHour;
    let maxHour = baseEndHour;

    if (appointments && appointments.length > 0) {
        const targetYear = date.getFullYear();
        const targetMonth = date.getMonth();
        const targetDay = date.getDate();

        for (const appt of appointments) {
            if (!appt.startTime || !appt.endTime) continue;

            const sDate = new Date(appt.startTime);
            if (
                sDate.getFullYear() !== targetYear ||
                sDate.getMonth() !== targetMonth ||
                sDate.getDate() !== targetDay
            ) {
                continue;
            }

            const eDate = new Date(appt.endTime);
            const apptStartH = sDate.getHours();
            const apptEndH = eDate.getHours() + (eDate.getMinutes() > 0 ? 1 : 0);

            if (apptStartH < minHour) minHour = apptStartH;
            if (apptEndH > maxHour) maxHour = apptEndH;
        }
    }

    return {
        startHour: Math.max(0, minHour - 1),
        endHour: Math.min(24, maxHour + 1),
    };
};
 
export const isSlotClosedForEmployee = (
    employee: any, 
    date: Date, 
    timeStr: string, // Ex: '14:15'
    storeOperatingHours: any[]
): boolean => {
    const todayStr = DAYS_MAP[date.getDay()];
    
    const storeSchedule = storeOperatingHours?.find((h: any) => h.daysOfWeek?.includes(todayStr));
    const empSchedule = employee?.specificOperatingHours?.find((h: any) => h.daysOfWeek?.includes(todayStr));
    
    const isUsingStoreSchedule = !empSchedule;
    const scheduleToUse = isUsingStoreSchedule ? storeSchedule : empSchedule;

    if (!scheduleToUse || !scheduleToUse.openingTime || !scheduleToUse.closingTime || scheduleToUse.isDayOff) {
        return true; 
    }

    const parseTime = (str: string) => {
        const [h, m] = str.split(':').map(Number);
        return h * 60 + m;
    };

    const slotMinutes = parseTime(timeStr);
    const workStart = parseTime(scheduleToUse.openingTime);
    const workEnd = parseTime(scheduleToUse.closingTime);

    // Bloqueia antes e depois do expediente
    if (slotMinutes < workStart || slotMinutes >= workEnd) {
        return true;
    }

    // Busca os intervalos do funcionário
    let breaks = extractBreaks(scheduleToUse);
    
    // Herança inteligente: Se o funcionário tem horário específico mas não cadastrou pausa, puxa a pausa da loja
    if (!isUsingStoreSchedule && breaks.length === 0) {
        breaks = extractBreaks(storeSchedule);
    }

    // Aplica o bloqueio do intervalo (Hachuras diagonais)
    for (const brk of breaks) {
        if (brk.startTime && brk.endTime) {
            const bStart = parseTime(brk.startTime);
            const bEnd = parseTime(brk.endTime);
            
            if (slotMinutes >= bStart && slotMinutes < bEnd) {
                return true;
            }
        }
    }

    return false;
};


export const isSlotClosed = (
    date: Date, 
    timeStr: string, 
    storeOperatingHours: any[]
): boolean => {
    const todayStr = DAYS_MAP[date.getDay()];
    const storeSchedule = storeOperatingHours?.find((h: any) => h.daysOfWeek?.includes(todayStr));

    if (!storeSchedule || !storeSchedule.openingTime || !storeSchedule.closingTime || storeSchedule.isDayOff) {
        return true; 
    }

    const parseTime = (str: string) => {
        const [h, m] = str.split(':').map(Number);
        return h * 60 + m;
    };

    const slotMinutes = parseTime(timeStr);
    const workStart = parseTime(storeSchedule.openingTime);
    const workEnd = parseTime(storeSchedule.closingTime);

    if (slotMinutes < workStart || slotMinutes >= workEnd) {
        return true;
    }

    const breaks = extractBreaks(storeSchedule);
    
    for (const brk of breaks) {
        if (brk.startTime && brk.endTime) {
            const bStart = parseTime(brk.startTime);
            const bEnd = parseTime(brk.endTime);
            
            if (slotMinutes >= bStart && slotMinutes < bEnd) {
                return true;
            }
        }
    }

    return false;
};