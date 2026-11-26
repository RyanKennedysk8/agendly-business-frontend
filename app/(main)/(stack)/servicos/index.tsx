import React, { useState, useMemo, useCallback, useEffect, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  ListRenderItemInfo,
} from 'react-native';
import ReorderableList, {
  ReorderableListReorderEvent,
  reorderItems,
  useReorderableDrag,
} from 'react-native-reorderable-list';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { l, a, td } from '@/constants/responsive';
import { fonts } from '@/assets/fonts/fonts';
import { SearchHeaderScreens } from '@/components/layout/header';
import { Colors } from '@/colors/color';

import { useCompanyServices } from '@/hooks/useCompanyServices';
import { useCompanyCategories } from '@/hooks/useCompanyCategories';
import { useServiceMutations } from '@/hooks/useServiceMutations';
import { useCategoryMutations } from '@/hooks/useCategoryMutations';
import { useManualAppointmentStore } from '@/store/useManualAppointmentStore';

import { FabCustom } from '@/components/shared/FabCustom';
import { ServiceResponseDTO, ServiceCategoryResponseDTO } from '@/types/company';
import { SkeletonList, ServiceSkeleton } from '@/components/shared/SkeletonList';

const EMPTY_SERVICES: ServiceResponseDTO[] = [];
const EMPTY_CATEGORIES: ServiceCategoryResponseDTO[] = [];

type ListItem =
  | { type: 'CATEGORY'; id: string; name: string; displayOrder: number }
  | {
      type: 'SERVICE';
      id: string;
      name: string;
      price: number;
      duration: number;
      categoryId: string | null;
      displayOrder: number;
    };

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatDuration = (min: number) =>
  min < 60
    ? `${min} min`
    : `${Math.floor(min / 60)}h ${min % 60 > 0 ? (min % 60) + 'm' : ''}`;

const keyExtractor = (item: ListItem) => `${item.type}_${item.id}`;

// ============================================================================
// COMPONENTES DE LINHA MEMOIZADOS
// ============================================================================

interface CategoryRowProps {
  item: Extract<ListItem, { type: 'CATEGORY' }>;
  isCategoryMode: boolean;
  isSelectMode: boolean;
  onPress: (id: string, name: string) => void;
}

const CategoryItemRow = memo(
  ({ item, isCategoryMode, isSelectMode, onPress }: CategoryRowProps) => {
    const drag = useReorderableDrag();
    const isNoCategory = item.id === 'NO_CATEGORY';

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        delayLongPress={150}
        onLongPress={!isSelectMode && isCategoryMode && !isNoCategory ? drag : undefined}
        onPress={() => {
          if (!isSelectMode && !isNoCategory && !isCategoryMode) {
            onPress(item.id, item.name);
          }
        }}
        disabled={isNoCategory || isSelectMode}
        style={styles.categoryHeader}
      >
        <View style={styles.rowCenter}>
          {!isSelectMode && isCategoryMode && !isNoCategory && (
            <Ionicons name="reorder-three-outline" size={td(24)} color={Colors.gray} />
          )}
          <Text
            style={[
              styles.categoryTitle,
              (isNoCategory || !isCategoryMode || isSelectMode) && { marginLeft: 0 },
            ]}
          >
            {item.name}
          </Text>
        </View>
        {!isSelectMode && !isCategoryMode && !isNoCategory && (
          <Ionicons name="chevron-forward" size={td(20)} color={Colors.gray} />
        )}
      </TouchableOpacity>
    );
  }
);

interface ServiceRowProps {
  item: Extract<ListItem, { type: 'SERVICE' }>;
  isSelectMode: boolean;
  isSelected: boolean;
  onPress: (item: Extract<ListItem, { type: 'SERVICE' }>) => void;
}

const ServiceItemRow = memo(
  ({ item, isSelectMode, isSelected, onPress }: ServiceRowProps) => {
    const drag = useReorderableDrag();

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        delayLongPress={150}
        onLongPress={!isSelectMode ? drag : undefined}
        onPress={() => onPress(item)}
        style={styles.serviceCard}
      >
        {!isSelectMode && (
          <View style={styles.dragHandle}>
            <Ionicons name="reorder-three-outline" size={td(26)} color={Colors.gray} />
          </View>
        )}
        <View style={styles.dragHandleBottom}>
          <View style={styles.rowMain}>
            <View style={styles.verticalBar} />
            <View style={styles.serviceInfo}>
              <Text style={styles.serviceName}>{item.name}</Text>
              <Text style={styles.serviceDuration}>{formatDuration(item.duration)}</Text>
            </View>
          </View>
          <View style={styles.priceWrapper}>
            <Text style={styles.servicePrice}>{formatCurrency(item.price)}</Text>
            <Ionicons
              name={isSelected ? 'checkmark-circle' : 'chevron-forward'}
              size={td(isSelected ? 20 : 16)}
              color={isSelected ? Colors.corButton : Colors.gray}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  }
);

// ============================================================================
// TELA PRINCIPAL
// ============================================================================

export default function ServicosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isSelectMode = mode === 'select';

  const setService = useManualAppointmentStore((state) => state.setService);
  const selectedServiceId = useManualAppointmentStore((state) => state.service?.id);

  const [searchText, setSearchText] = useState('');
  const [isCategoryMode, setIsCategoryMode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [isCategoryModalVisible, setCategoryModalVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<{ id: string; name: string } | null>(null);

  const {
    data: services = EMPTY_SERVICES,
    isLoading: isLoadingSvc,
    refetch: refetchSvc,
  } = useCompanyServices();
  const {
    data: categories = EMPTY_CATEGORIES,
    isLoading: isLoadingCat,
    refetch: refetchCat,
  } = useCompanyCategories();

  const { reorderServices } = useServiceMutations();
  const { createCategory, updateCategory, deleteCategory, reorderCategories } =
    useCategoryMutations();

  const [optimisticServices, setOptimisticServices] = useState<ServiceResponseDTO[] | null>(null);
  const [optimisticCategories, setOptimisticCategories] = useState<
    ServiceCategoryResponseDTO[] | null
  >(null);

  useEffect(() => {
    if (!reorderServices.isPending) {
      setOptimisticServices(null);
    }
  }, [services, reorderServices.isPending]);

  useEffect(() => {
    if (!reorderCategories.isPending) {
      setOptimisticCategories(null);
    }
  }, [categories, reorderCategories.isPending]);

  const activeServices = optimisticServices ?? services;
  const activeCategories = optimisticCategories ?? categories;

  const structuredData = useMemo(() => {
    if (isLoadingSvc || isLoadingCat) return [];

    const flatList: ListItem[] = [];

    flatList.push({
      type: 'CATEGORY',
      id: 'NO_CATEGORY',
      name: 'Sem categoria',
      displayOrder: -1,
    });

    if (!isCategoryMode || isSelectMode) {
      const noCatServices = activeServices
        .filter((s) => !s.categoryId)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

      noCatServices.forEach((s) => {
        flatList.push({
          type: 'SERVICE',
          id: s.id,
          name: s.name,
          price: s.price,
          duration: s.durationInMinutes,
          categoryId: null,
          displayOrder: s.displayOrder ?? 0,
        });
      });
    }

    const sortedCategories = [...activeCategories].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
    );
    sortedCategories.forEach((cat) => {
      flatList.push({
        type: 'CATEGORY',
        id: cat.id,
        name: cat.name,
        displayOrder: cat.displayOrder ?? 0,
      });

      if (!isCategoryMode || isSelectMode) {
        const catServices = activeServices
          .filter((s) => s.categoryId === cat.id)
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

        catServices.forEach((s) => {
          flatList.push({
            type: 'SERVICE',
            id: s.id,
            name: s.name,
            price: s.price,
            duration: s.durationInMinutes,
            categoryId: cat.id,
            displayOrder: s.displayOrder ?? 0,
          });
        });
      }
    });

    return flatList;
  }, [activeServices, activeCategories, isLoadingSvc, isLoadingCat, isCategoryMode, isSelectMode]);

  const filteredData = useMemo(() => {
    if (!searchText.trim()) return structuredData;
    const lowerSearch = searchText.toLowerCase().trim();
    return structuredData.filter(
      (item) => item.type === 'SERVICE' && item.name.toLowerCase().includes(lowerSearch)
    );
  }, [searchText, structuredData]);

  const handleReorder = useCallback(
    ({ from, to }: ReorderableListReorderEvent) => {
      if (isSelectMode) return;

      const newData = reorderItems(filteredData, from, to);

      if (isCategoryMode) {
        const updatedCategories: { id: string; position: number }[] = [];
        let cOrder = 0;

        newData.forEach((item) => {
          if (item.type === 'CATEGORY' && item.id !== 'NO_CATEGORY') {
            updatedCategories.push({ id: item.id, position: cOrder++ });
          }
        });

        if (updatedCategories.length > 0) {
          setOptimisticCategories(
            activeCategories.map((c) => {
              const up = updatedCategories.find((uc) => uc.id === c.id);
              return up ? { ...c, displayOrder: up.position } : c;
            })
          );
          reorderCategories.mutate(updatedCategories);
          Toast.show({
            type: 'success',
            text1: 'Ordem atualizada',
            text2: 'A nova ordem das categorias foi salva.',
          });
        }
      } else {
        const updatedServices: { id: string; position: number; categoryId: string | null }[] = [];
        let currentCategoryId: string | null = null;
        let sOrder = 0;

        newData.forEach((item) => {
          if (item.type === 'CATEGORY') {
            currentCategoryId = item.id === 'NO_CATEGORY' ? null : item.id;
          } else if (item.type === 'SERVICE') {
            updatedServices.push({
              id: item.id,
              position: sOrder++,
              categoryId: currentCategoryId,
            });
          }
        });

        if (updatedServices.length > 0) {
          setOptimisticServices(
            activeServices.map((s) => {
              const up = updatedServices.find((us) => us.id === s.id);
              return up ? { ...s, displayOrder: up.position, categoryId: up.categoryId } : s;
            })
          );
          reorderServices.mutate(updatedServices);
          Toast.show({
            type: 'success',
            text1: 'Ordem atualizada',
            text2: 'A nova ordem dos serviços foi salva.',
          });
        }
      }
    },
    [
      isSelectMode,
      filteredData,
      isCategoryMode,
      activeCategories,
      activeServices,
      reorderCategories,
      reorderServices,
    ]
  );

  const toggleCategoryMode = useCallback(() => {
    setIsCategoryMode((prev) => !prev);
  }, []);

  const handleServicePress = useCallback(
    (item: Extract<ListItem, { type: 'SERVICE' }>) => {
      if (isSelectMode) {
        setService({
          id: item.id,
          name: item.name,
          price: item.price,
          durationInMinutes: item.duration,
        });
        router.back();
        return;
      }

      router.push({
        pathname: '/(main)/(stack)/servicos/novo-servico',
        params: { id: item.id },
      } as any);
    },
    [isSelectMode, setService, router]
  );

  const handleCategoryPress = useCallback(
    (id: string, name: string) => {
      Alert.alert('Opções da Categoria', `O que deseja fazer com "${name}"?`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Editar Nome',
          onPress: () => {
            setEditingCategory({ id, name });
            setNewCategoryName(name);
            setCategoryModalVisible(true);
          },
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirmar Exclusão',
              'Os serviços desta categoria ficarão "Sem categoria". Deseja continuar?',
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Sim, Excluir',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await deleteCategory.mutateAsync(id);
                      Toast.show({ type: 'success', text1: 'Categoria excluída' });
                    } catch (error) {
                      Toast.show({ type: 'error', text1: 'Erro ao excluir' });
                    }
                  },
                },
              ]
            );
          },
        },
      ]);
    },
    [deleteCategory]
  );

  const openNewCategoryModal = useCallback(() => {
    setEditingCategory(null);
    setNewCategoryName('');
    setCategoryModalVisible(true);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchSvc(), refetchCat()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchSvc, refetchCat]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ListItem>) => {
      if (item.type === 'CATEGORY') {
        return (
          <CategoryItemRow
            item={item}
            isCategoryMode={isCategoryMode}
            isSelectMode={isSelectMode}
            onPress={handleCategoryPress}
          />
        );
      }

      return (
        <ServiceItemRow
          item={item}
          isSelectMode={isSelectMode}
          isSelected={isSelectMode && selectedServiceId === item.id}
          onPress={handleServicePress}
        />
      );
    },
    [isCategoryMode, isSelectMode, selectedServiceId, handleCategoryPress, handleServicePress]
  );

  const isModalSaving = createCategory?.isPending || updateCategory?.isPending;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <SearchHeaderScreens
        title={isSelectMode ? 'Selecionar Serviço' : 'Serviços'}
        placeHolder="Pesquisar serviços"
        onBack={() => router.back()}
        searchValue={searchText}
        onSearchChange={setSearchText}
      />

      {!isSelectMode && (
        <View style={styles.createCategoryRow}>
          <TouchableOpacity style={styles.btnNewCategory} onPress={openNewCategoryModal}>
            <Ionicons name="add" size={td(20)} color={Colors.corText} />
            <Text style={styles.txtNewCategory}>Nova categoria</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnToggleMode} onPress={toggleCategoryMode}>
            <Ionicons
              name={isCategoryMode ? 'checkmark-done' : 'options-outline'}
              size={td(18)}
              color={isCategoryMode ? Colors.corButton : Colors.corTextLight}
            />
            <Text
              style={[
                styles.txtToggleMode,
                isCategoryMode && { color: Colors.corButton, fontFamily: fonts?.robotoBold },
              ]}
            >
              {isCategoryMode ? 'Concluir Organização' : 'Organizar Categorias'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={{ flex: 1 }}>
        {isLoadingSvc || isLoadingCat ? (
          <SkeletonList
            count={6}
            ItemComponent={ServiceSkeleton}
            contentContainerStyle={{ paddingTop: a(10) }}
            separatorStyle={{ display: 'none' }}
          />
        ) : (
          <ReorderableList
            data={filteredData}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            onReorder={handleReorder}
            dragEnabled={!isSelectMode && searchText.trim().length === 0}
            contentContainerStyle={{ paddingBottom: insets.bottom + a(90) }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[Colors.corButton || '#FF7A00']}
                tintColor={Colors.corButton || '#FF7A00'}
              />
            }
          />
        )}
      </View>

      {!isCategoryMode && (
        <FabCustom
          onPress={() => router.push('/(main)/(stack)/servicos/novo-servico' as any)}
          label="Novo serviço"
        />
      )}

      <Modal
        visible={isCategoryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Ex: Barba, Rosto..."
              placeholderTextColor={Colors.placeholder}
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              autoFocus
              editable={!isModalSaving}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => {
                  setNewCategoryName('');
                  setEditingCategory(null);
                  setCategoryModalVisible(false);
                }}
                disabled={isModalSaving}
              >
                <Text style={styles.modalBtnCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalBtnSave}
                onPress={async () => {
                  const categoryName = newCategoryName.trim();
                  if (!categoryName) return;

                  try {
                    if (editingCategory) {
                      await updateCategory.mutateAsync({
                        id: editingCategory.id,
                        data: { name: categoryName },
                      });
                      Toast.show({ type: 'success', text1: 'Categoria atualizada' });
                    } else {
                      await createCategory.mutateAsync({ name: categoryName });
                      Toast.show({ type: 'success', text1: 'Categoria criada' });
                    }

                    setNewCategoryName('');
                    setEditingCategory(null);
                    setCategoryModalVisible(false);
                  } catch (error) {
                    Toast.show({ type: 'error', text1: 'Erro ao salvar' });
                  }
                }}
                disabled={isModalSaving}
              >
                {isModalSaving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.modalBtnSaveText}>Salvar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowMain: {
    flexDirection: 'row',
  },
  createCategoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: a(10),
    paddingHorizontal: l(16),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  btnNewCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(6),
  },
  txtNewCategory: {
    fontSize: td(14),
    fontFamily: fonts?.robotoMedium,
    color: Colors.corText,
  },
  btnToggleMode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(4),
    backgroundColor: Colors.corContainer,
    paddingHorizontal: l(12),
    paddingVertical: a(8),
    borderRadius: td(20),
  },
  txtToggleMode: {
    fontSize: td(12),
    fontFamily: fonts?.robotoMedium,
    color: Colors.corTextLight,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: a(10),
    paddingHorizontal: l(10),
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderColor: Colors.borderHairLine,
  },
  categoryTitle: {
    fontSize: td(14),
    fontFamily: fonts?.robotoMedium,
    color: Colors.corText,
    marginLeft: l(8),
  },
  serviceCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: l(10),
    marginRight: l(5),
    backgroundColor: '#FFFFFF',
  },
  dragHandle: {
    width: l(30),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  dragHandleBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    paddingVertical: a(10),
  },
  verticalBar: {
    width: l(2),
    height: a(32),
    backgroundColor: Colors.corButton,
    borderRadius: td(2),
    marginRight: l(12),
  },
  serviceInfo: {},
  serviceName: {
    fontSize: td(14),
    fontFamily: fonts?.robotoRegular,
    color: Colors.corText,
    marginBottom: a(2),
  },
  serviceDuration: {
    fontSize: td(12),
    fontFamily: fonts?.robotoRegular || 'System',
    color: Colors.corTextLight,
  },
  priceWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(8),
  },
  servicePrice: {
    fontSize: td(15),
    fontFamily: fonts?.robotoMedium,
    color: Colors.corTextStrong,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: l(20),
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: td(16),
    padding: l(20),
  },
  modalTitle: {
    fontSize: td(16),
    fontFamily: fonts?.robotoBold,
    color: '#1E293B',
    marginBottom: a(16),
    textAlign: 'center',
  },
  modalInput: {
    height: a(46),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: td(10),
    paddingHorizontal: l(12),
    marginBottom: a(20),
  },
  modalActions: {
    flexDirection: 'row',
    gap: l(10),
    justifyContent: 'center',
  },
  modalBtnCancel: {
    height: a(40),
    width: '50%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: td(10),
  },
  modalBtnCancelText: {
    color: '#64748B',
    fontFamily: fonts?.robotoMedium,
  },
  modalBtnSave: {
    height: a(40),
    width: '50%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.corButton,
    borderRadius: td(10),
  },
  modalBtnSaveText: {
    color: '#FFF',
    fontFamily: fonts?.robotoMedium,
  },
});