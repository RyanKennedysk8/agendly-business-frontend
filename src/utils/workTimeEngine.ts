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

    // 1. Verifica folga pontual na data (YYYY-MM-DD)
    if (Array.isArray(employee?.daysOff) && employee.daysOff.length > 0) {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        const dateIso = `${yyyy}-${mm}-${dd}`;
        if (employee.daysOff.includes(dateIso)) {
            return true;
        }
    }

    const hasCustomSchedule =
        Array.isArray(employee?.specificOperatingHours) &&
        employee.specificOperatingHours.length > 0;

    // 2. Define a fonte da verdade sem misturar grade própria com grade da loja
    const scheduleToUse = hasCustomSchedule
        ? employee.specificOperatingHours.find((h: any) => h.daysOfWeek?.includes(todayStr))
        : storeOperatingHours?.find((h: any) => h.daysOfWeek?.includes(todayStr));

    // Se tem grade própria e o dia não está nela -> dia fechado (todos os slots hachurados)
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

    // Bloqueia antes da abertura e depois do fechamento
    if (slotMinutes < workStart || slotMinutes >= workEnd) {
        return true;
    }

    // 3. Bloqueia intervalos/almoço da grade ativa
    const breaks = extractBreaks(scheduleToUse);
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