import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, RefreshControl, Image, TouchableOpacity } from 'react-native';
import Animated, {
    scrollTo,
    useAnimatedReaction,
    useAnimatedRef,
    useAnimatedScrollHandler,
    useSharedValue
} from 'react-native-reanimated';
import { verticalScale as a, scale as l, moderateScale as td } from 'react-native-size-matters';
import { fonts } from '@/assets/fonts/fonts';
import { TimeAxis } from './TimeAxis';
import { TimeGrid } from './TimeGrid';
import { getDailyWorkBounds } from '@/utils/workTimeEngine';
import { processEmployeeAppointments } from '@/utils/overLapEngine';
import { Colors } from '@/colors/color';
import { MINUTE_HEIGHT } from '@/utils/calendarMetrics';
import { AXIS_WIDTH, HEADER_HEIGHT } from '@/components/calendar/styles/constants/calendarLayout';
import { formatClientDisplayName, getThemeForAppointment } from '@/utils/appointmentUtils';
import { useRouter } from 'expo-router';
import { useAppointmentDetailStore } from '@/store/useAppointmentDetailStore';
import { Ionicons } from '@expo/vector-icons';

const WINDOW_WIDTH = Dimensions.get('window').width;
const COLUMN_GAP = l(8);
const HORIZONTAL_PADDING = l(6);

const DAYS_MAP = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const formatLocalTime = (timeStr?: string) => {
    if (!timeStr) return '';
    return timeStr.split(':').slice(0, 2).join(':');
};

const getInitials = (name?: string) => {
    if (!name) return '';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getEmployeeHoursForToday = (employee: any, date: Date, storeOperatingHours: any[]) => {
    const todayStr = DAYS_MAP[date.getDay()];

    // Verifica folga pontual na data
    if (Array.isArray(employee?.daysOff) && employee.daysOff.length > 0) {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        if (employee.daysOff.includes(`${yyyy}-${mm}-${dd}`)) {
            return 'Folga / Fechado';
        }
    }

    const hasCustomSchedule =
        Array.isArray(employee?.specificOperatingHours) &&
        employee.specificOperatingHours.length > 0;

    if (hasCustomSchedule) {
        const empSchedule = employee.specificOperatingHours.find((h: any) =>
            h.daysOfWeek?.includes(todayStr)
        );
        if (empSchedule && empSchedule.openingTime && empSchedule.closingTime && !empSchedule.isDayOff) {
            return `${formatLocalTime(empSchedule.openingTime)} - ${formatLocalTime(empSchedule.closingTime)}`;
        }
        // Tem grade própria e não trabalha hoje -> encerra aqui sem cair no horário da loja
        return 'Folga / Fechado';
    }

    if (storeOperatingHours && storeOperatingHours.length > 0) {
        const storeSchedule = storeOperatingHours.find((h: any) =>
            h.daysOfWeek?.includes(todayStr)
        );
        if (storeSchedule && storeSchedule.openingTime && storeSchedule.closingTime && !storeSchedule.isDayOff) {
            return `${formatLocalTime(storeSchedule.openingTime)} - ${formatLocalTime(storeSchedule.closingTime)}`;
        }
    }

    return 'Folga / Fechado';
};

const formatApptTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

interface StaffDailyViewProps {
    date: Date;
    appointments: any[];
    employees: any[];
    operatingHours: any[];
    isRefetching?: boolean;
    onRefresh?: () => void;
    onPressEmployees: () => void;
}

export const StaffDailyView = ({
    date,
    appointments,
    employees,
    operatingHours,
    isRefetching = false,
    onRefresh,
    onPressEmployees
}: StaffDailyViewProps) => {
    const router = useRouter();
    const headerRef = useAnimatedRef<Animated.ScrollView>();
    const gridRef = useAnimatedRef<Animated.ScrollView>();

    const scrollX = useSharedValue(0);
    const activeScroller = useSharedValue(0);

    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(interval);
    }, []);

    // 1 func = 100% | 2 funcs = 50% | 3+ funcs = 2 colunas + pedaço da 3ª
    const dynamicColumnWidth = useMemo(() => {
        const availableWidth = WINDOW_WIDTH - AXIS_WIDTH - (HORIZONTAL_PADDING * 2);
        const count = employees.length;

        if (count <= 1) {
            return availableWidth;
        }
        if (count === 2) {
            return (availableWidth - COLUMN_GAP) / 2;
        }
        return (availableWidth - (COLUMN_GAP * 2)) / 2.25;
    }, [employees.length]);

    const visibleAppointments = useMemo(() => {
        return appointments.filter(
            (appt) =>
                appt.status !== 'CANCELLED_BY_CLIENT' &&
                appt.status !== 'CANCELLED_BY_COMPANY'
        );
    }, [appointments]);

    const onHeaderScroll = useAnimatedScrollHandler({
        onScroll: (e) => {
            if (activeScroller.value === 1) {
                scrollX.value = e.contentOffset.x;
            }
        },
        onBeginDrag: () => { activeScroller.value = 1; }
    });

    const onGridScroll = useAnimatedScrollHandler({
        onScroll: (e) => {
            if (activeScroller.value !== 1) {
                scrollX.value = e.contentOffset.x;
            }
        },
        onBeginDrag: () => { activeScroller.value = 2; }
    });

    const handleOpenAppointmentDetail = (appt: any) => {
        useAppointmentDetailStore.getState().setSelectedAppointment(appt);
        router.push('/(shared)/agendamento-detalhe' as any);
    };  

    useAnimatedReaction(
        () => scrollX.value,
        (x) => {
            if (activeScroller.value === 1) {
                scrollTo(gridRef, x, 0, false);
            } else if (activeScroller.value === 2) {
                scrollTo(headerRef, x, 0, false);
            }
        }
    );

    const { startHour, endHour } = useMemo(
        () => getDailyWorkBounds(operatingHours, date, visibleAppointments),
        [operatingHours, date, visibleAppointments]
    );

    const GRID_HEIGHT = useMemo(() => {
        const totalMinutes = (endHour - startHour) * 60;
        return totalMinutes * MINUTE_HEIGHT;
    }, [startHour, endHour]);

    const isToday = date.toDateString() === now.toDateString();
    const currentMinutesFromStart = (now.getHours() - startHour) * 60 + now.getMinutes();
    const showCurrentTimeLine =
        isToday &&
        currentMinutesFromStart >= 0 &&
        currentMinutesFromStart <= (endHour - startHour) * 60;
    const currentTimeTop = currentMinutesFromStart * MINUTE_HEIGHT;

    const totalColumnsWidth = useMemo(() => {
        if (employees.length === 0) return WINDOW_WIDTH - AXIS_WIDTH;
        return (
            employees.length * dynamicColumnWidth +
            Math.max(0, employees.length - 1) * COLUMN_GAP +
            HORIZONTAL_PADDING * 2
        );
    }, [employees.length, dynamicColumnWidth]);

    return (
        <View style={styles.container}>
            {/* Header fixo fora do ScrollView vertical */}
            <View style={styles.headerRow}>
                <View style={styles.cornerFixed} />

                <Animated.ScrollView
                    ref={headerRef}
                    horizontal
                    scrollEnabled={employees.length > 2}
                    bounces={false}
                    overScrollMode="never"
                    showsHorizontalScrollIndicator={false}
                    onScroll={onHeaderScroll}
                    scrollEventThrottle={16}
                    style={styles.headerScrollContainer}
                    contentContainerStyle={[
                        styles.headerScrollContent,
                        { minWidth: totalColumnsWidth },
                    ]}
                >
                    <View style={[styles.columnsRow, { paddingHorizontal: HORIZONTAL_PADDING, height: HEADER_HEIGHT }]}>
                        {employees.map((emp) => (
                            <TouchableOpacity
                                key={emp.id} 
                                style={[
                                    styles.employeeHeader,
                                    { width: dynamicColumnWidth },
                                ]}
                                onPress={onPressEmployees}
                            >
                                <View style={styles.containerAvatar}>
                                    {emp.photoUrl ? (
                                        <Image source={{ uri: emp.photoUrl }} style={styles.avatar} />
                                    ) : (
                                        <Text style={styles.initials}>
                                            {getInitials(emp.name)}
                                        </Text>
                                    )}
                                </View>
                                <View style={styles.employeeInfo}>
                                    <Text style={styles.employeeName} numberOfLines={1}>
                                        {emp.name}
                                    </Text>
                                    <Text style={styles.employeeOperatingHours} numberOfLines={1}>
                                        {getEmployeeHoursForToday(emp, date, operatingHours)}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.ScrollView>
            </View>

            {/* Corpo rolável verticalmente */}
            <ScrollView
                style={styles.masterVerticalScroll}
                contentContainerStyle={styles.masterVerticalContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    onRefresh ? (
                        <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} colors={['#FF7A00']} />
                    ) : undefined
                }
            >
                <View style={[styles.bodyRow, { height: GRID_HEIGHT }]}>
                    <View style={styles.timeAxisContainer}>
                        <TimeAxis
                            date={date}
                            operatingHours={operatingHours}
                            startHour={startHour}
                            endHour={endHour}
                            gridHeight={GRID_HEIGHT}
                        />
                    </View>

                    <Animated.ScrollView
                        ref={gridRef}
                        horizontal
                        scrollEnabled={employees.length > 2}
                        bounces={false}
                        overScrollMode="never"
                        showsHorizontalScrollIndicator={false}
                        onScroll={onGridScroll}
                        scrollEventThrottle={16}
                        style={styles.matrixHorizontalScroll}
                    >
                        <View style={{ position: 'relative', minWidth: totalColumnsWidth }}>
                            <View style={[styles.columnsRow, { paddingHorizontal: HORIZONTAL_PADDING, height: GRID_HEIGHT }]}>
                                {employees.map((emp) => {
                                    const empAppointments = processEmployeeAppointments(
                                        visibleAppointments,
                                        emp.id,
                                        date,
                                        startHour
                                    );

                                    return (
                                        <View
                                            key={emp.id}
                                            style={[
                                                styles.employeeColumn,
                                                { width: dynamicColumnWidth, height: GRID_HEIGHT },
                                            ]}
                                        >
                                            <TimeGrid
                                                date={date}
                                                operatingHours={operatingHours}
                                                employee={emp}
                                                startHour={startHour}
                                                endHour={endHour}
                                            />

                                            {empAppointments.map((appt) => {
                                                const { theme } = getThemeForAppointment(appt);
                                                const clientName = formatClientDisplayName(appt.clientName); 
                                                const serviceName = appt.serviceName || 'Serviço';
                                                const timeLabel = `${formatApptTime(appt.startTime)} - ${formatApptTime(appt.endTime)}`;

                                                const isUltraShort = appt.layout.height <= a(42);
                                                const isCompleted = appt.status === 'COMPLETED';
                                                const isNoShow = appt.status === 'NO_SHOW';
                                                const isPast = new Date(appt.endTime).getTime() < now.getTime();
                                                const cardOpacity = isNoShow ? 0.42 : isPast ? 0.68 : 1;

                                                return (
                                                    <TouchableOpacity
                                                        key={appt.appointmentId || appt.startTime}
                                                        activeOpacity={0.78}
                                                        onPress={() => handleOpenAppointmentDetail(appt)}  
                                                        style={[ 
                                                            styles.appointmentCard,
                                                            {
                                                                top: appt.layout.top + 1,
                                                                height: Math.max(appt.layout.height - 2, a(22)),
                                                                left: appt.layout.left,
                                                                width: appt.layout.width,
                                                                backgroundColor: theme.bg,
                                                                borderColor: theme.border,
                                                                zIndex: appt.layout.zIndex || 10,
                                                                opacity: cardOpacity,
                                                            },
                                                        ]}
                                                    >
                                                        <View style={[styles.statusIndicator, { backgroundColor: theme.text }]} />

                                                        {isUltraShort ? (
                                                            <View style={styles.cardContentShort}>
                                                                <Text
                                                                    style={[
                                                                        styles.timeText,
                                                                        { color: theme.text },
                                                                        isNoShow && styles.strikethrough,
                                                                    ]}
                                                                    numberOfLines={1}
                                                                >
                                                                    {timeLabel} <Text style={styles.dotSeparator}>•</Text> {clientName}
                                                                </Text>
                                                            </View>
                                                        ) : (
                                                            <View style={styles.cardContent} >
                                                                <View style={styles.cardTopLine}>
                                                                    <Text
                                                                        style={[
                                                                            styles.timeText,
                                                                            { color: theme.text, flex: 1 },
                                                                            isNoShow && styles.strikethrough,
                                                                        ]}
                                                                        numberOfLines={1}
                                                                    >
                                                                        {timeLabel}
                                                                    </Text>

                                                                    {isCompleted && (
                                                                        <Ionicons name="checkmark-circle" size={td(13)} color="#16A34A" />
                                                                    )}
                                                                </View>

                                                                <Text
                                                                    style={[
                                                                        styles.clientAndService,
                                                                        { color: theme.text },
                                                                        isNoShow && styles.strikethrough,
                                                                    ]}
                                                                    numberOfLines={2}
                                                                >
                                                                    <Text style={styles.clientNameBold}>{clientName}</Text>
                                                                    <Text style={styles.dotSeparator}> • </Text>
                                                                    {serviceName}
                                                                </Text>
                                                            </View>
                                                        )}

                                                        {isUltraShort && isCompleted && (
                                                            <View style={styles.paidIconShort}>
                                                                <Ionicons name="checkmark-circle" size={td(13)} color="#16A34A" />
                                                            </View>
                                                        )}
                                                    </TouchableOpacity>
                                                );
                                            })}
                                        </View>
                                    );
                                })}
                            </View>

                            {showCurrentTimeLine && (
                                <View
                                    pointerEvents="none"
                                    style={[styles.currentTimeLineContainer, { top: currentTimeTop }]}
                                >
                                    <View style={styles.currentTimeDot} />
                                    <View style={styles.currentTimeBar} />
                                </View>
                            )}
                        </View>
                    </Animated.ScrollView>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    masterVerticalScroll: {
        flex: 1,
    },
    masterVerticalContent: {
        flexGrow: 1,
        paddingTop: a(12),
        paddingBottom: a(20),
    },
    headerRow: {
        flexDirection: 'row',
        height: HEADER_HEIGHT,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        zIndex: 10,
    },
    cornerFixed: {
        width: AXIS_WIDTH,
        height: HEADER_HEIGHT,
        backgroundColor: Colors.white,
    },
    headerScrollContainer: {
        flex: 1,
        height: HEADER_HEIGHT,
        backgroundColor: '#FFFFFF',
    },
    headerScrollContent: {
        height: HEADER_HEIGHT,
        alignItems: 'center',
    },
    columnsRow: {
        flexDirection: 'row',
        gap: COLUMN_GAP,
    },
    employeeHeader: {
        height: HEADER_HEIGHT,
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingHorizontal: l(4),
    },
    employeeInfo: {
        flex: 1,
        minWidth: 0,
    },
    employeeName: {
        fontSize: td(12),
        fontFamily: fonts?.robotoMedium,
        color: Colors.corText || '#1E293B',
    },
    employeeOperatingHours: {
        fontSize: td(10),
        fontFamily: fonts?.robotoRegular,
        color: Colors.corTextSecondary || '#64748B',
        marginTop: a(1),
    },
    bodyRow: {
        flexDirection: 'row',
        flex: 1,
    },
    timeAxisContainer: {
        width: AXIS_WIDTH,
        backgroundColor: Colors.white,
        zIndex: 20,
    },
    matrixHorizontalScroll: {
        flex: 1,
    },
    employeeColumn: {
        position: 'relative',
    },
    appointmentCard: {
        position: 'absolute',
        borderRadius: td(8),
        borderWidth: 1,
        paddingVertical: a(4),
        paddingHorizontal: l(5),
        flexDirection: 'row',
        overflow: 'hidden',
    },
    statusIndicator: {
        width: td(3.5),
        height: '100%',
        borderRadius: td(2),
        marginRight: l(5),
    },
    cardContent: {
        flex: 1,
        justifyContent: 'flex-start',
    },
    cardContentShort: {
        flex: 1,
        justifyContent: 'center',
    },
    cardTopLine: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: l(4),
    },
    paidIconShort: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: l(4),
    },
    timeText: {
        fontSize: td(10),
        fontFamily: fonts?.robotoBold,
    },
    clientAndService: {
        fontSize: td(11),
        fontFamily: fonts?.robotoRegular,
        marginTop: a(2),
        lineHeight: td(14),
    },
    clientNameBold: {
        fontFamily: fonts?.robotoMedium,
    },
    dotSeparator: {
        fontSize: td(10),
        opacity: 0.5,
    },
    strikethrough: {
        textDecorationLine: 'line-through',
    },
    initials: {
        fontSize: td(12),
        fontFamily: fonts?.robotoMedium || 'System',
        color: Colors.corTextSecondary || '#475569',
    },
    containerAvatar: {
        backgroundColor: '#E2E8F0',
        width: td(32),
        height: td(32),
        borderRadius: td(16),
        marginRight: l(8),
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatar: {
        width: td(32),
        height: td(32),
        borderRadius: td(16),
        backgroundColor: Colors.corContainer || '#E2E8F0',
    },
    currentTimeLineContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 50,
        transform: [{ translateY: -td(4) }],
    },
    currentTimeDot: {
        width: td(8),
        height: td(8),
        borderRadius: td(4),
        backgroundColor: '#E11D48',
    },
    currentTimeBar: {
        flex: 1,
        height: 1.5,
        backgroundColor: '#E11D48',
    },
});