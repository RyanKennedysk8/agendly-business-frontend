import React, { useRef, useState, useMemo, useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, ScrollView, Dimensions, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { AgendaHeader } from './AgendaHeader';
import { StaffDailyView } from './StaffDailyView';
import { MonthPickerModal } from './MonthPickerModal';
import { DailyLoadingPlaceholder } from './DailyLoadingPlaceholder';

import { useAgendaNavigation, ViewMode } from '../../hooks/useAgendaNavigation';
import { useAgendaAppointments } from '@/hooks/useAgendaAppointments';
import { useMyCompany } from '@/hooks/useMyCompany';
import { useCompanyEmployees } from '@/hooks/useCompanyEmployees';
import { FabCustom } from '../shared/FabCustom';
import { Colors } from '@/colors/color';
import { useManualAppointmentStore } from '@/store/useManualAppointmentStore';
import { useRouter } from 'expo-router';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';

const WINDOW_WIDTH = Dimensions.get('window').width;

function getVisibleDaysForDate(baseDate: Date, viewMode: ViewMode): Date[] {
    const days: Date[] = [];
    const base = new Date(baseDate);
    base.setHours(0, 0, 0, 0);

    if (viewMode === 'DAY') {
        days.push(base);
    } else if (viewMode === 'WEEK') {
        const dayOfWeek = base.getDay();
        const startOfWeek = new Date(base);
        startOfWeek.setDate(base.getDate() - dayOfWeek);

        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            days.push(d);
        }
    }
    return days;
}

export const CalendarPager = () => {
    const router = useRouter();
    const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
    const [isMonthPickerVisible, setIsMonthPickerVisible] = useState(false);

    const [transitionType, setTransitionType] = useState<'DAY' | 'MAJOR'>('DAY');
    const [isForcedLoading, setIsForcedLoading] = useState(false);
    const forcedLoadingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const {
        selectedDate,
        setSelectedDate,
        viewMode,
        changeViewMode,
        visibleDays
    } = useAgendaNavigation();

    const {
        data: appointments = [],
        isRefetching,
        isFetching,
        refetch
    } = useAgendaAppointments(selectedDate);
 
    const { data: company } = useMyCompany();
    const operatingHours = company?.operatingHours || [];
    const { data: employees = [] } = useCompanyEmployees();

    const isToday = useMemo(() => {
        const today = new Date();
        return (
            selectedDate.getDate() === today.getDate() &&
            selectedDate.getMonth() === today.getMonth() &&
            selectedDate.getFullYear() === today.getFullYear()
        );
    }, [selectedDate]);

    const triggerForcedLoading = (durationMs: number) => {
        setIsForcedLoading(true);
        if (forcedLoadingTimeout.current) {
            clearTimeout(forcedLoadingTimeout.current);
        }
        forcedLoadingTimeout.current = setTimeout(() => {
            setIsForcedLoading(false);
        }, durationMs);
    };

    useEffect(() => {
        return () => {
            if (forcedLoadingTimeout.current) clearTimeout(forcedLoadingTimeout.current);
        };
    }, []);

    const isApiLoading = isFetching && !isRefetching;
    const isLoadingData = isApiLoading || isForcedLoading;

    const currentVisibleDays = visibleDays;

    const prevVisibleDays = useMemo(() => {
        const prevDate = new Date(selectedDate);
        if (viewMode === 'DAY') prevDate.setDate(prevDate.getDate() - 1);
        else if (viewMode === 'WEEK') prevDate.setDate(prevDate.getDate() - 7);
        return getVisibleDaysForDate(prevDate, viewMode);
    }, [selectedDate, viewMode]);

    const nextVisibleDays = useMemo(() => {
        const nextDate = new Date(selectedDate);
        if (viewMode === 'DAY') nextDate.setDate(nextDate.getDate() + 1);
        else if (viewMode === 'WEEK') nextDate.setDate(nextDate.getDate() + 7);
        return getVisibleDaysForDate(nextDate, viewMode);
    }, [selectedDate, viewMode]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            scrollRef.current?.scrollTo({ x: WINDOW_WIDTH, y: 0, animated: false });
        }, 0);
        return () => clearTimeout(timeout);
    }, [selectedDate]);

    const handleMomentumScrollEnd = (e: any) => {
        const x = e.nativeEvent.contentOffset.x;

        if (x < WINDOW_WIDTH / 2) {
            setTransitionType('DAY');
            triggerForcedLoading(400);

            const newDate = new Date(selectedDate);
            if (viewMode === 'DAY') newDate.setDate(newDate.getDate() - 1);
            else if (viewMode === 'WEEK') newDate.setDate(newDate.getDate() - 7);

            setSelectedDate(newDate);
        } else if (x > WINDOW_WIDTH * 1.5) {
            setTransitionType('DAY');
            triggerForcedLoading(400);

            const newDate = new Date(selectedDate);
            if (viewMode === 'DAY') newDate.setDate(newDate.getDate() + 1);
            else if (viewMode === 'WEEK') newDate.setDate(newDate.getDate() + 7);

            setSelectedDate(newDate);
        }
    };

    const handleHeaderDateNavigation = (direction: 'PREV' | 'NEXT', temporalMode: 'WEEK' | 'MONTH') => {
        setTransitionType('MAJOR');
        triggerForcedLoading(800);

        const newDate = new Date(selectedDate);
        if (temporalMode === 'WEEK') {
            newDate.setDate(newDate.getDate() + (direction === 'NEXT' ? 7 : -7));
            newDate.setDate(newDate.getDate() - newDate.getDay());
        } else {
            newDate.setDate(1);
            newDate.setMonth(newDate.getMonth() + (direction === 'NEXT' ? 1 : -1));
        }

        setSelectedDate(newDate);
    };

    const handleSelectMonthYear = (year: number, month: number) => {
        setTransitionType('MAJOR');
        const newDate = new Date(selectedDate);
        newDate.setFullYear(year);
        newDate.setMonth(month);
        newDate.setDate(1);
        setSelectedDate(newDate);
    };

    const handleHeaderDayPress = (date: Date) => {
        setTransitionType('DAY');
        changeViewMode('DAY', date);
    };

    const handleGoToToday = () => {
        const today = new Date();
        const isDifferentMonth =
            selectedDate.getMonth() !== today.getMonth() ||
            selectedDate.getFullYear() !== today.getFullYear();

        if (isDifferentMonth) {
            setTransitionType('MAJOR');
            triggerForcedLoading(500);
        } else {
            setTransitionType('DAY');
        }

        changeViewMode('DAY', today);
    };

    const handleManualSchedule = () => {
        useManualAppointmentStore.getState().initForm();
        router.push('/(shared)/novo-agendamento/' as any);
    };

    const handlePressEmployees = () => {
        useManualAppointmentStore.getState().initForm();
        router.push('/(stack)/funcionarios/' as any);
    };

    const handleOpenMonthPicker = () => setIsMonthPickerVisible(true);
    const handleCloseMonthPicker = () => setIsMonthPickerVisible(false);

    const renderPageContent = (daysArray: Date[], isAdjacentPage: boolean = false) => {
        if (viewMode === 'DAY') {
            if (isAdjacentPage || (transitionType === 'DAY' && isLoadingData)) {
                return <DailyLoadingPlaceholder date={daysArray[0]} />;
            }

            return (
                <StaffDailyView
                    date={daysArray[0]}
                    appointments={appointments}
                    employees={employees}
                    operatingHours={operatingHours}
                    isRefetching={isRefetching}
                    onRefresh={refetch}
                    onPressEmployees={handlePressEmployees}
                />
            );
        } else {
            return (
                <View style={styles.placeholderContainer}>
                    <Text style={styles.placeholderText}>Visão Semanal em Construção</Text>
                </View>
            );
        }
    };

    return (
        <View style={styles.container}>
            <AgendaHeader
                selectedDate={selectedDate}
                visibleDays={visibleDays}
                onOpenMonthPicker={handleOpenMonthPicker}
                onDayPress={handleHeaderDayPress}
                onNavigateDate={handleHeaderDateNavigation}
            />

            <ScrollView
                ref={scrollRef}
                horizontal
                pagingEnabled
                bounces={false}
                overScrollMode="never"
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleMomentumScrollEnd}
                contentOffset={{ x: WINDOW_WIDTH, y: 0 }}
                scrollEventThrottle={16}
                style={styles.pager}
            >
                <View style={{ width: WINDOW_WIDTH }}>
                    {renderPageContent(prevVisibleDays, true)}
                </View>
                <View style={{ width: WINDOW_WIDTH }}>
                    {renderPageContent(currentVisibleDays, false)}
                </View>
                <View style={{ width: WINDOW_WIDTH }}>
                    {renderPageContent(nextVisibleDays, true)}
                </View>
            </ScrollView>

            <MonthPickerModal
                isVisible={isMonthPickerVisible}
                onClose={handleCloseMonthPicker}
                selectedDate={selectedDate}
                onSelectMonth={handleSelectMonthYear}
                onResetToCurrentMonth={() => {
                    const today = new Date();
                    handleSelectMonthYear(
                        today.getFullYear(),
                        today.getMonth()
                    );
                }}
            />

            {!isToday && (
                <View style={styles.todayFabWrapper} pointerEvents="box-none">
                    <Animated.View
                        entering={FadeInDown.duration(200)}
                        exiting={FadeOutDown.duration(180)}
                    >
                        <Pressable
                            onPress={handleGoToToday}
                            style={({ pressed }) => [
                                styles.todayFab,
                                pressed && styles.todayFabPressed,
                            ]}
                        >
                            <Text style={styles.todayFabText}>Hoje</Text>
                        </Pressable>
                    </Animated.View>
                </View>
            )}

            <FabCustom color={Colors.corScreen} onPress={handleManualSchedule} />

            {transitionType === 'MAJOR' && isLoadingData && (
                <View style={styles.globalOverlay}>
                    <ActivityIndicator size="large" color="#FFFFFF" />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    pager: { flex: 1 },
    placeholderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
    placeholderText: { color: '#64748B' },
    todayFabWrapper: {
        position: 'absolute',
        bottom: a(20),
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 100,
    },
    todayFab: {
        height: td(40),
        paddingHorizontal: l(20),
        borderRadius: td(100),
        marginBottom:a(4),
        backgroundColor: Colors.white,
        borderWidth:1,
        borderColor:Colors.borderHairLine,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
    },
    todayFabPressed: {
        opacity: 0.85,
        transform: [{ scale: 0.97 }],
    },
    todayFabText: {
        color: Colors.corText,
        fontSize: td(13),
        fontFamily: fonts.robotoBold,
        letterSpacing: 0.5,
    },
    globalOverlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0,0,0,0.45)',
        zIndex: 1000,
        justifyContent: 'center',
        alignItems: 'center',
    }
});