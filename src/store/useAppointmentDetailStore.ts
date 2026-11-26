import { create } from 'zustand';

interface AppointmentDetailStore {
  selectedAppointment: any | null;
  setSelectedAppointment: (appt: any | null) => void;
}

export const useAppointmentDetailStore = create<AppointmentDetailStore>((set) => ({
  selectedAppointment: null,
  setSelectedAppointment: (appt) => set({ selectedAppointment: appt }),
})); 