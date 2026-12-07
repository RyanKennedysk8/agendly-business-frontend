
export type ColorPalette = {
    corScreen: string;
    corScreenDisable:string;
    corContainer:string;
    corBoxSearch:string;
    corButtonSearch:string;
    corButton: string;
    corButtonDisable:string,
    corButtonOff:string;
    corButtonRGB:string;
    corText: string;
    corTextSecondary:string,
    corTextLight:string,
    corTextStrong:string,
    corTextSearch:string,
    corTextInfo:string,
    corTextTitle:string,
    transparente:string;
    semiTransparente:string; 
    placeholder: string;
    gray:string;
    success:string,
    error:string,
    successDisable:string,
    errorDisable:string,
    border:string,
    borderHairLine:string;
    blue: string; 
    yellow: string;
    yellowNotice: string;
    white: string;
    black: string;
    red: string;
    pink:string;
    green:string;
    orange:string;
    
  }; 
  
  export const Colors: ColorPalette = {
    corScreen: '#111827',
    corScreenDisable:'rgba(17, 24, 39, 0.5)',
  
    corContainer:"#efefef",
    corBoxSearch:"#F8F8F8",
    corButtonSearch:"#E3E3E3",

    // cor antiga'#008B8B' '#FF7A00' '#006400'
    corButton: '#FF7A00', 
    corButtonDisable: "rgba(255, 122, 0, 0.3)",
    corButtonOff: "rgba(255, 122, 0, 0.1)",
    corButtonRGB: "rgba(255, 122, 0, 1)",
  
    corText: '#262626',              
    corTextSecondary: '#525252', 
    corTextLight: '#737373',            
    corTextStrong: '#1C1C1E',            
    corTextSearch: '#8A8A8A',  
    corTextInfo:'#64748B',   
    corTextTitle:'#374151',      
  
    transparente:"#00000000",
    semiTransparente:"rgba(0,0,0,0.6)",

  
    placeholder: '#8A8A8A',
    gray:"#D3D3D3",
    border: '#F1F5F9', 
    borderHairLine:'#E5E5E5',
    success: '#28A745',
    successDisable: '#E9F5EA',
    error: '#E74C3C',
    errorDisable: '#FDEDEC',
    
  
    white: '#ffffff',
    black: '#000000',
  
    blue: '#187fce',
    yellow: '#FFC107',
    yellowNotice:"#FFF8E1",
    red: "#F23C3C",
    pink:"#ff1d8d",
    green:'#10B981',
    orange:'#E86A00'
  
  } as const; 

  export enum AppointmentStatus {
    PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
    CONFIRMED = 'CONFIRMED',
    AWAITING_COMPLETION = 'AWAITING_COMPLETION',
    CANCELLED_BY_CLIENT = 'CANCELLED_BY_CLIENT',
    CANCELLED_BY_COMPANY = 'CANCELLED_BY_COMPANY',
    COMPLETED = 'COMPLETED',
    NO_SHOW = 'NO_SHOW',
  }
   
export const StatusTheme: Record<
  AppointmentStatus,
  { bg: string; text: string; border: string }
> = {
  [AppointmentStatus.PENDING_CONFIRMATION]: {
    bg: '#FEF3A2',
    text: '#854D0E',
    border: '#FACC15',
  },

  [AppointmentStatus.CONFIRMED]: {
    bg: '#D6EEFF',
    text: '#075985',
    border: '#7DD3FC',
  },

  [AppointmentStatus.AWAITING_COMPLETION]: {
    bg: '#EEDBFF',
    text: '#7025A8',
    border: '#C084FC',
  },

  [AppointmentStatus.COMPLETED]: {
    bg: '#CFF5DC',
    text: '#166534',
    border: '#86DDA5',
  },

  [AppointmentStatus.CANCELLED_BY_CLIENT]: {
    bg: '#E9EEF5',
    text: '#475569',
    border: '#CBD5E1',
  },

  [AppointmentStatus.CANCELLED_BY_COMPANY]: {
    bg: '#FFE0E0',
    text: '#B42318',
    border: '#FDA4A4',
  },

  [AppointmentStatus.NO_SHOW]: {
    bg: '#FFCACA',
    text: '#991B1B',
    border: '#F87171',
  },
};
  export type ColorKey = keyof typeof Colors;