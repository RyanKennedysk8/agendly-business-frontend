import React, { memo, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, Pattern, Line, Rect } from 'react-native-svg';
import { generateTimeSlots, MINUTE_HEIGHT } from '../../utils/calendarMetrics';
import { getDailyWorkBounds, isSlotClosedForEmployee } from '@/utils/workTimeEngine';
import { CalendarColors } from './styles/constants/calendarColors';
import { td } from '@/constants/responsive';

interface TimeGridProps {
    date: Date;
    operatingHours: any[];
    employee: any;
    startHour?: number;
    endHour?: number;
}

interface ClosedBlock {
    top: number;
    height: number;
    key: string;
}

const SLOT_DURATION = 15;
const SLOT_HEIGHT = SLOT_DURATION * MINUTE_HEIGHT;

export const TimeGrid = memo(({
    date,
    operatingHours,
    employee,
    startHour: propStart,
    endHour: propEnd,
}: TimeGridProps) => {
    const fallbackBounds = getDailyWorkBounds(operatingHours, date);
    const startHour = propStart ?? fallbackBounds.startHour;
    const endHour = propEnd ?? fallbackBounds.endHour;

    const slots = useMemo(
        () => generateTimeSlots(SLOT_DURATION, startHour, endHour),
        [startHour, endHour]
    );

    const closedBlocks = useMemo<ClosedBlock[]>(() => {
        const blocks: ClosedBlock[] = [];
        let currentStartIndex: number | null = null;

        slots.forEach((time, index) => {
            const closed = isSlotClosedForEmployee(employee, date, time, operatingHours);

            if (closed && currentStartIndex === null) {
                currentStartIndex = index;
            } else if (!closed && currentStartIndex !== null) {
                const count = index - currentStartIndex;
                blocks.push({
                    key: `closed-${currentStartIndex}-${index}`,
                    top: currentStartIndex * SLOT_HEIGHT,
                    height: count * SLOT_HEIGHT,
                });
                currentStartIndex = null;
            }
        });

        if (currentStartIndex !== null) {
            const count = slots.length - currentStartIndex;
            blocks.push({
                key: `closed-${currentStartIndex}-${slots.length}`,
                top: currentStartIndex * SLOT_HEIGHT,
                height: count * SLOT_HEIGHT,
            });
        }

        return blocks;
    }, [slots, employee, date, operatingHours]);

    const safeEmployeeId = String(employee?.id ?? 'default').replace(/[^a-zA-Z0-9_-]/g, '');
    const patternId = `hatch-${safeEmployeeId}`;

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* Linhas horizontais: hora cheia mais escura, intervalos de 15 min mais claros */}
            {slots.map((time, index) => {
                const top = index * SLOT_HEIGHT;
                const isFullHour = time.endsWith(':00');

                return (
                    <View
                        key={`line-${index}`}
                        style={[
                            styles.gridLineBase,
                            { top },
                            isFullHour ? styles.gridLineHour : styles.gridLineQuarter,
                        ]}
                    />
                );
            })}

            {/* Blocos fechados mesclados com hachura diagonal contínua */}
            {closedBlocks.map((block) => (
                <View
                    key={block.key}
                    style={[
                        styles.closedBlockContainer,
                        {
                            top: block.top + 1,
                            height: block.height -1,
                        },
                    ]}
                >
                    <Svg width="100%" height="100%">
                        <Defs>
                            <Pattern
                                id={patternId}
                                width={10}
                                height={10}
                                patternUnits="userSpaceOnUse"
                                patternTransform="rotate(45)"
                            >
                                <Line
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="10"
                                    stroke={CalendarColors.hourLine || '#E2E8F0'}
                                    strokeWidth="2.5"
                                    strokeOpacity={0.7}
                                />
                            </Pattern>
                        </Defs>
                        <Rect
                            width="100%"
                            height="100%"
                            fill={`url(#${patternId})`}
                        />
                    </Svg>
                </View>
            ))}
        </View>
    );
});

TimeGrid.displayName = 'TimeGrid';

const styles = StyleSheet.create({
    gridLineBase: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 1,
    },
    gridLineHour: {
        backgroundColor: "#B6C2D0"
    },
    gridLineQuarter: {
        backgroundColor: '#E2E8F0',
    },
    closedBlockContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        paddingTop:1,
        backgroundColor:'#F5F5F5',
        borderRadius: td(4),
        overflow: 'hidden',
    },
});