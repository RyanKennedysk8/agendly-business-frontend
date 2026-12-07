import React from 'react';
import { View, Text, StyleSheet, Pressable, TouchableOpacity } from 'react-native';
import { td, a, l } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { Colors } from '@/colors/color';
import { AppointmentDetail } from '@/types/appointments';
import { QueueItem } from './QueueItem';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';

interface DailyQueueProps {
  queue: AppointmentDetail[];
  onViewAll: () => void;
  onItemPress: (appointment: AppointmentDetail) => void;
}

export const DailyQueue: React.FC<DailyQueueProps> = ({
  queue,
  onViewAll,
  onItemPress,
}) => { 
  return (
    <View style={styles.section}>
      <TouchableOpacity style={styles.header} onPress={onViewAll} > 
        <Text style={styles.title}>Fila do Dia</Text>
        <Ionicons name="chevron-forward" size={td(18)} color={Colors.corScreenDisable} />
      </TouchableOpacity>

      <View style={[styles.container, queue.length === 0 && styles.containerEmpty]}>
        {queue.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="cafe-outline" size={td(32)} color={Colors.corText} />
            </View>
            <Text style={styles.emptyTitle}>Tudo tranquilo por aqui!</Text>
            <Text style={styles.emptySubtitle}>
              Nenhum agendamento previsto para hoje. Aproveite para organizar a loja ou adicionar um cliente manualmente.
            </Text>
          </View> 
        ) : (
          <FlashList
            data={queue}
            keyExtractor={(item) => item.appointmentId}
            renderItem={({ item, index }) => (
              <QueueItem
                item={item}
                isLast={index === queue.length - 1}
                onPress={onItemPress}
              />
            )}
            scrollEnabled={false}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: a(20),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: a(16),
    paddingVertical:a(5),
    marginHorizontal: l(5)
  },
  title: {
    fontSize: td(16),
    fontFamily: fonts.robotoMedium,
    color: Colors.corText,
  },
  btnViewAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(2),
  },
  link: {
    fontSize: td(13),
    fontFamily: fonts.robotoMedium,
    color: Colors.corButton,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: td(16),
    paddingHorizontal: l(16),
    borderWidth: 2,
    borderColor: Colors.borderHairLine,
  },
  containerEmpty: {
    paddingHorizontal: 0,
    borderStyle: 'dashed', // Estilo tracejado combina muito com estados vazios
    backgroundColor: Colors.white,
   
  },
  emptyState: {
    paddingVertical: a(40),
    paddingHorizontal: l(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconBox: {
    width: td(64),
    height: td(64),
    borderRadius: td(32),
    backgroundColor: Colors.corContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: a(16),
  },
  emptyTitle: {
    fontSize: td(16),
    fontFamily: fonts.robotoBold,
    color: Colors.corTextTitle,
    marginBottom: a(8),
  },
  emptySubtitle: {
    fontSize: td(13),
    fontFamily: fonts.robotoRegular,
    color: Colors.corTextInfo,
    textAlign: 'center',
    lineHeight: td(20),
  },
});