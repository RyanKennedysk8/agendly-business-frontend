import React, { useState, useMemo, useRef, useEffect, ComponentRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  interpolateColor,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';

interface DateTimeWheelPickerProps {
  visible: boolean;
  title?: string;
  initialDate: Date;
  onCancel: () => void;
  onConfirm: (date: Date) => void;
}

interface WheelOption<T> {
  key: string;
  label: string;
  value: T;
}

const ITEM_HEIGHT = a(36);
const VISIBLE_ROWS = 5;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const VERTICAL_PADDING = (PICKER_HEIGHT - ITEM_HEIGHT) / 2;

const formatDayOptionLabel = (date: Date): string => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (target.getTime() === today.getTime()) {
    return 'Hoje';
  }

  const weekdayShort = target
    .toLocaleDateString('pt-BR', { weekday: 'short' })
    .replace('.', '');
  const capWeekday = weekdayShort.charAt(0).toUpperCase() + weekdayShort.slice(1);
  const dayNum = target.getDate();
  const monthShort = target
    .toLocaleDateString('pt-BR', { month: 'short' })
    .replace('.', '');

  return `${capWeekday}. ${dayNum} de ${monthShort}.`;
};

interface AnimatedWheelItemProps {
  label: string;
  index: number;
  scrollY: SharedValue<number>;
  onPress: () => void;
}

const AnimatedWheelItem = React.memo(
  ({ label, index, scrollY, onPress }: AnimatedWheelItemProps) => {
    const centerOffset = index * ITEM_HEIGHT;

    const animatedTextStyle = useAnimatedStyle(() => {
      const inputRange = [
        centerOffset - ITEM_HEIGHT * 2,
        centerOffset - ITEM_HEIGHT,
        centerOffset,
        centerOffset + ITEM_HEIGHT,
        centerOffset + ITEM_HEIGHT * 2,
      ];

      const opacity = interpolate(
        scrollY.value,
        inputRange,
        [0.18, 0.5, 1, 0.5, 0.18],
        Extrapolation.CLAMP
      );

      const scale = interpolate(
        scrollY.value,
        inputRange,
        [0.88, 0.94, 1.08, 0.94, 0.88],
        Extrapolation.CLAMP
      );

      const color = interpolateColor(
        scrollY.value,
        [centerOffset - ITEM_HEIGHT * 0.6, centerOffset, centerOffset + ITEM_HEIGHT * 0.6],
        ['#94A3B8', Colors.corTextTitle || '#0F172A', '#94A3B8']
      );

      return {
        opacity,
        color,
        transform: [{ scale }],
      };
    });

    return (
      <TouchableOpacity
        style={[styles.wheelItem, { height: ITEM_HEIGHT }]}
        activeOpacity={0.7}
        onPress={onPress}
      >
        <Animated.Text numberOfLines={1} style={[styles.wheelItemText, animatedTextStyle]}>
          {label}
        </Animated.Text>
      </TouchableOpacity>
    );
  }
);

interface SingleWheelProps<T> {
  options: WheelOption<T>[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  flex?: number;
  width?: number;
}

function SingleWheel<T>({
  options,
  selectedIndex,
  onSelectIndex,
  flex,
  width,
}: SingleWheelProps<T>) {
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const scrollY = useSharedValue(Math.max(0, selectedIndex) * ITEM_HEIGHT);

  useEffect(() => {
    const targetY = Math.max(0, selectedIndex) * ITEM_HEIGHT;
    scrollY.value = targetY;

    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: targetY,
        animated: false,
      });
    }, 30);

    return () => clearTimeout(timer);
  }, [selectedIndex, options.length, scrollY]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const syncIndexFromOffset = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    const idx = Math.round(offsetY / ITEM_HEIGHT);
    const clampedIdx = Math.max(0, Math.min(options.length - 1, idx));
    if (clampedIdx !== selectedIndex) {
      onSelectIndex(clampedIdx);
    }
  };

  const scrollToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(options.length - 1, nextIdx));
    onSelectIndex(clamped);
    scrollRef.current?.scrollTo({
      y: clamped * ITEM_HEIGHT,
      animated: true,
    });
  };

  return (
    <View
      style={[
        styles.columnWrapper,
        flex ? { flex } : undefined,
        width ? { width } : undefined,
      ]}
    >
      <TouchableOpacity
        style={styles.arrowIndicator}
        onPress={() => scrollToIndex(selectedIndex - 1)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        activeOpacity={0.6}
      >
        <Ionicons name="chevron-up" size={td(18)} color="#94A3B8" />
      </TouchableOpacity>

      <View style={{ height: PICKER_HEIGHT, width: '100%' }}>
        <Animated.ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={scrollHandler}
          onMomentumScrollEnd={syncIndexFromOffset}
          onScrollEndDrag={syncIndexFromOffset}
          contentContainerStyle={{ paddingVertical: VERTICAL_PADDING }}
        >
          {options.map((opt, idx) => (
            <AnimatedWheelItem
              key={opt.key}
              label={opt.label}
              index={idx}
              scrollY={scrollY}
              onPress={() => scrollToIndex(idx)}
            />
          ))}
        </Animated.ScrollView>
      </View>

      <TouchableOpacity
        style={styles.arrowIndicator}
        onPress={() => scrollToIndex(selectedIndex + 1)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        activeOpacity={0.6}
      >
        <Ionicons name="chevron-down" size={td(18)} color="#94A3B8" />
      </TouchableOpacity>
    </View>
  );
}

export const DateTimeWheelPicker: React.FC<DateTimeWheelPickerProps> = ({
  visible,
  title = 'Data e hora de início',
  initialDate,
  onCancel,
  onConfirm,
}) => {
  const insets = useSafeAreaInsets();

  const dateOptions = useMemo<WheelOption<Date>[]>(() => {
    const now = new Date();
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const list: WheelOption<Date>[] = [];

    for (let offset = -15; offset <= 90; offset++) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      list.push({
        key: d.toISOString(),
        label: formatDayOptionLabel(d),
        value: d,
      });
    }
    return list;
  }, []);

  const hourOptions = useMemo<WheelOption<number>[]>(() => {
    return Array.from({ length: 24 }, (_, h) => ({
      key: `h-${h}`,
      label: String(h).padStart(2, '0'),
      value: h,
    }));
  }, []);

  const minuteOptions = useMemo<WheelOption<number>[]>(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const m = i * 5;
      return {
        key: `m-${m}`,
        label: String(m).padStart(2, '0'),
        value: m,
      };
    });
  }, []);

  const [dayIdx, setDayIdx] = useState(15);
  const [hourIdx, setHourIdx] = useState(9);
  const [minuteIdx, setMinuteIdx] = useState(0);

  useEffect(() => {
    if (!visible) return;

    const targetDay = new Date(
      initialDate.getFullYear(),
      initialDate.getMonth(),
      initialDate.getDate()
    ).getTime();

    const foundDayIdx = dateOptions.findIndex((d) => d.value.getTime() === targetDay);
    setDayIdx(foundDayIdx >= 0 ? foundDayIdx : 15);
    setHourIdx(initialDate.getHours());

    const roundedMinute = Math.round(initialDate.getMinutes() / 5) * 5;
    const safeMin = roundedMinute >= 60 ? 55 : roundedMinute;
    setMinuteIdx(Math.floor(safeMin / 5));
  }, [visible, initialDate, dateOptions]);

  const handleConfirm = () => {
    const chosenDay = dateOptions[dayIdx]?.value || new Date();
    const chosenHour = hourOptions[hourIdx]?.value ?? 0;
    const chosenMinute = minuteOptions[minuteIdx]?.value ?? 0;

    const finalDate = new Date(
      chosenDay.getFullYear(),
      chosenDay.getMonth(),
      chosenDay.getDate(),
      chosenHour,
      chosenMinute,
      0,
      0
    );

    onConfirm(finalDate);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View style={styles.screen}>
        <View style={[styles.header, { paddingTop: insets.top + a(10) }]}>
          <TouchableOpacity
            onPress={onCancel}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={td(22)} color={Colors.corTextTitle} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={{ width: td(32) }} />
        </View>

        <View style={styles.wheelStage}>
          <View style={styles.selectionBand} pointerEvents="none" />

          <View style={styles.columnsRow}>
            <SingleWheel
              options={dateOptions}
              selectedIndex={dayIdx}
              onSelectIndex={setDayIdx}
              flex={1.55}
            />
            <SingleWheel
              options={hourOptions}
              selectedIndex={hourIdx}
              onSelectIndex={setHourIdx}
              width={l(58)}
            />
            <SingleWheel
              options={minuteOptions}
              selectedIndex={minuteIdx}
              onSelectIndex={setMinuteIdx}
              width={l(58)}
            />
          </View>
        </View>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, a(24)) }]}>
          <TouchableOpacity style={styles.btnOk} activeOpacity={0.85} onPress={handleConfirm}>
            <Text style={styles.btnOkText}>OK</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: l(16),
    paddingBottom: a(14),
    backgroundColor: Colors.white,
  },
  backBtn: {
    width: td(32),
    height: td(32),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: td(17),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
  },
  wheelStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: l(16),
    position: 'relative',
  },
  selectionBand: {
    position: 'absolute',
    left: l(16),
    right: l(16),
    height: ITEM_HEIGHT,
    backgroundColor: '#F1F5F9',
    borderRadius: td(8),
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: l(6),
  },
  columnWrapper: {
    alignItems: 'center',
  },
  arrowIndicator: {
    paddingVertical: a(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItem: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: l(4),
  },
  wheelItemText: {
    fontSize: td(16),
    fontFamily: fonts.robotoMedium,
  },
  footer: {
    paddingHorizontal: l(16),
    paddingTop: a(12),
    backgroundColor: Colors.white,
  },
  btnOk: {
    backgroundColor: '#1b1b1b',
    height: a(48),
    borderRadius: td(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnOkText: {
    fontSize: td(14),
    fontFamily: fonts.robotoBold,
    color: Colors.white,
    letterSpacing: 0.6,
  },
});