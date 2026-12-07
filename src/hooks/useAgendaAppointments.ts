import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';
import { AppointmentDetail, AppointmentDetailDTO } from '@/types/appointments';
import { useMemo } from 'react';

const formatLocalISO = (date: Date) => {
    const yyyy = date.getFullYear();
    const MM = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${yyyy}-${MM}-${dd}T${hh}:${mm}:${ss}`;
};

const adapterBackendToFrontend = (dto: AppointmentDetailDTO): AppointmentDetail => {
    return {
        ...dto,
        employeeName: dto.employeeName || 'Sem Profissional',
        employeeColor: dto.employeeColorHex || '#CBD5E1',
    };
};

const fetchAgenda = async (start: Date, end: Date): Promise<AppointmentDetail[]> => {
    const startStr = formatLocalISO(start);
    const endStr = formatLocalISO(end);

    const { data } = await api.get<AppointmentDetailDTO[]>(
        `/appointments/company-calendar?start=${startStr}&end=${endStr}`
    );

    return data.map(adapterBackendToFrontend);
};

export const useAgendaAppointments = (selectedDate: Date) => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();

    const startOfMonth = useMemo(() => new Date(year, month, 1, 0, 0, 0), [year, month]);
    const endOfMonth = useMemo(() => new Date(year, month + 1, 0, 23, 59, 59), [year, month]);

    return useQuery({
        queryKey: ['agenda', year, month],
        queryFn: () => fetchAgenda(startOfMonth, endOfMonth),
        staleTime: 1000 * 60 * 5,
    });
};