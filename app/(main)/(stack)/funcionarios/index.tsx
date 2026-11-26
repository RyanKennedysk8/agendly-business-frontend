import { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, Platform, Image, RefreshControl } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { l, a, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { SearchHeaderScreens } from '@/components/layout/header';
import { Colors } from '@/colors/color';
import { FabCustom } from '@/components/shared/FabCustom';

import { useCompanyEmployees, EmployeeSummaryDTO } from '@/hooks/useCompanyEmployees';
import { SkeletonList, EmployeeSkeleton } from '@/components/shared/SkeletonList';
import { useManualAppointmentStore } from '@/store/useManualAppointmentStore';

export default function FuncionariosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isSelectMode = mode === 'select';

  const setEmployee = useManualAppointmentStore((state) => state.setEmployee);
  const selectedEmployeeId = useManualAppointmentStore((state) => state.employee?.id);

  const [searchText, setSearchText] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { data: employees = [], isLoading, refetch } = useCompanyEmployees();

  const filteredEmployees = useMemo(() => {
    if (!searchText.trim()) return employees;
    const lowerSearch = searchText.toLowerCase().trim();
    return employees.filter((emp) => emp.name.toLowerCase().includes(lowerSearch));
  }, [searchText, employees]);

  const handleNewEmployee = () => {
    router.push('/(main)/(stack)/funcionarios/novo-funcionario' as any);
  };

  const handleEditEmployee = useCallback(
    (id: string) => {
      router.push({ pathname: '/(main)/(stack)/funcionarios/novo-funcionario', params: { id } } as any);
    },
    [router]
  );

  const handleSelectEmployee = useCallback(
    (item: EmployeeSummaryDTO | null) => {
      if (!item) {
        setEmployee(null);
      } else {
        setEmployee({
          id: item.id,
          name: item.name,
          photoUrl: item.photoUrl,
          specificOperatingHours: item.specificOperatingHours,
        });
      }
      router.back();
    },
    [setEmployee, router]
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: EmployeeSummaryDTO }) => {
      const initials = item.name ? item.name.substring(0, 2).toUpperCase() : '?';
      const hasCustomHours = item.specificOperatingHours && item.specificOperatingHours.length > 0;
      const isSelected = isSelectMode && selectedEmployeeId === item.id;

      return (
        <Pressable
          style={styles.card}
          onPress={() => (isSelectMode ? handleSelectEmployee(item) : handleEditEmployee(item.id))}
        >
          <View style={styles.avatarContainer}>
            {item.photoUrl ? (
              <Image source={{ uri: item.photoUrl }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
          </View>

          <View style={styles.infoContainer}>
            <Text style={styles.employeeName} numberOfLines={1}>
              {item.name}
            </Text>

            <View style={styles.metaRow}>
              {hasCustomHours ? (
                <View style={styles.statusWrapper}>
                  <Ionicons name="time" size={td(14)} color={Colors.green} />
                  <Text style={styles.metaText}>Horários personalizados</Text>
                </View>
              ) : (
                <View style={styles.statusWrapper}>
                  <Ionicons name="calendar-outline" size={td(14)} color={Colors.corTextLight} />
                  <Text style={[styles.metaText, { color: Colors.corTextLight }]}>Horário padrão da loja</Text>
                </View>
              )}
            </View>
          </View>

          <Ionicons
            name={isSelected ? 'checkmark-circle' : 'chevron-forward'}
            size={td(20)}
            color={isSelected ? Colors.corButton : '#CBD5E1'}
          />
        </Pressable>
      );
    },
    [isSelectMode, selectedEmployeeId, handleSelectEmployee, handleEditEmployee]
  );

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ headerShown: false }} />

      <SearchHeaderScreens
        title={isSelectMode ? 'Selecionar Profissional' : 'Minha Equipe'}
        onBack={() => router.back()}
        searchValue={searchText}
        onSearchChange={setSearchText}
        placeHolder="Buscar profissional..."
      />

      <View style={styles.listContainer}>
        {isLoading ? (
          <SkeletonList count={7} ItemComponent={EmployeeSkeleton} contentContainerStyle={styles.listContent} />
        ) : (
          <FlashList
            data={filteredEmployees}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            extraData={`${searchText}-${isSelectMode}-${selectedEmployeeId}`}
            contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + a(100) }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            alwaysBounceVertical={false}
            overScrollMode="never"
            ListHeaderComponent={
              isSelectMode && !searchText.trim() ? (
                <>
                  <Pressable style={styles.card} onPress={() => handleSelectEmployee(null)}>
                    <View style={styles.avatarContainer}>
                      <View style={styles.avatarFallback}>
                        <Ionicons name="people-outline" size={td(20)} color="#64748B" />
                      </View>
                    </View>
                    <View style={styles.infoContainer}>
                      <Text style={styles.employeeName}>Qualquer profissional</Text>
                      <Text style={[styles.metaText, { color: Colors.corTextLight }]}>
                        Atribuição automática pela agenda
                      </Text>
                    </View>
                    <Ionicons
                      name={!selectedEmployeeId ? 'checkmark-circle' : 'chevron-forward'}
                      size={td(20)}
                      color={!selectedEmployeeId ? Colors.corButton : '#CBD5E1'}
                    />
                  </Pressable>
                  <View style={styles.separator} />
                </>
              ) : null
            }
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[Colors.corButton]}
                tintColor={Colors.corButton}
              />
            }
            scrollEventThrottle={16}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="people-circle-outline" size={td(48)} color="#E2E8F0" />
                <Text style={styles.emptyTitle}>Nenhum profissional encontrado</Text>
                <Text style={styles.emptySubtitle}>
                  {searchText ? 'Tente buscar por outro nome.' : 'Cadastre sua equipe para começar os agendamentos.'}
                </Text>
              </View>
            }
          />
        )}
      </View>

      <FabCustom onPress={handleNewEmployee} label="Novo Funcionário" />
    </KeyboardAvoidingView>
  );
}


const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  listContainer: { flex: 1 },
  listContent: { paddingTop: a(10) },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: l(20),
    paddingVertical: a(14),
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderHairLine,
    marginLeft: l(76),
  },
  avatarContainer: { marginRight: l(16) },
  avatarImage: {
    width: td(44),
    height: td(44),
    borderRadius: td(22),
    backgroundColor: Colors.corButtonDisable || '#E2E8F0',
  },
  avatarFallback: {
    width: td(44),
    height: td(44),
    borderRadius: td(22),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderHairLine,
  },
  avatarText: {
    fontSize: td(16),
    fontFamily: fonts?.robotoBold,
    color: '#FF7A00',
  },
  infoContainer: { flex: 1, justifyContent: 'center' },
  employeeName: {
    fontSize: td(16),
    fontFamily: fonts?.robotoBold || 'System',
    color: '#1E293B',
    marginBottom: a(4),
  },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  statusWrapper: { flexDirection: 'row', alignItems: 'center', gap: l(6) },
  metaText: {
    fontSize: td(13),
    fontFamily: fonts?.robotoMedium || 'System',
    color: Colors.green || '#10B981',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: a(80),
    paddingHorizontal: l(40),
  },
  emptyTitle: {
    marginTop: a(16),
    fontSize: td(16),
    fontFamily: fonts?.robotoBold || 'System',
    color: '#1E293B',
  },
  emptySubtitle: {
    marginTop: a(8),
    fontSize: td(14),
    fontFamily: fonts?.robotoRegular || 'System',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: td(20),
  },
});