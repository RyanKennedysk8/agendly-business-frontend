import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  ActivityIndicator, 
  Image, 
  TouchableOpacity 
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/contexts/AuthContext';
import { fonts } from '@/assets/fonts/fonts';
import { useMyCompany } from '@/hooks/useMyCompany'; 
import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { useOperatingHoursStore } from '@/store/useOperatingHoursStore';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface MenuItemProps {
  icon: IoniconsName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  isLast?: boolean;
  rightBadge?: string;
}

export default function PerfilScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const insets = useSafeAreaInsets();

  const { data: company, isLoading, isError, refetch } = useMyCompany();

  if (isLoading) {
    return (
      <View style={styles.centerContainer}> 
        <ActivityIndicator size="large" color="#FF7A00" />
      </View>
    );
  }

  if (isError || !company) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={td(40)} color="#94A3B8" />
        <Text style={styles.errorText}>Não foi possível carregar os dados da loja.</Text>
        
        {refetch && (
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()} activeOpacity={0.7}>
            <Text style={styles.retryBtnText}>Tentar novamente</Text>
          </TouchableOpacity>
        )}
 
        <TouchableOpacity style={styles.errorLogoutBtn} onPress={signOut} activeOpacity={0.7}>
          <Text style={styles.errorLogoutText}>Sair da conta</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Carrega os horários da loja no Zustand em modo de edição direta e abre a Stack compartilhada
  const handleOpenStoreHours = () => {
    useOperatingHoursStore.getState().loadFromApi({
      context: 'COMPANY',
      isEditingExistingCompany: true,
      apiHours: company.operatingHours,
    });
    router.push('/(shared)/horarios/' as any);
  };

  const bannerUrl = company.images && company.images.length > 0 ? company.images[0] : null;
  const dynamicBannerHeight = a(135) + insets.top;
  const isOpen = Boolean(company.isOpen);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <ScrollView 
        style={styles.container} 
        bounces={false} 
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: a(80) + insets.bottom }}
      >
        {/* CAPA / BANNER */}
        <View style={[styles.bannerContainer, { height: dynamicBannerHeight }]}>
          {bannerUrl ? (
            <Image source={{ uri: bannerUrl }} style={styles.bannerImage} />
          ) : (
            <View style={styles.bannerPlaceholder} />
          )}
          <View style={styles.bannerScrim} />
        </View>

        {/* HEADER DA LOJA (Padrão iFood / Instagram) */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarWrapper}>
              {company.logoUrl ? (
                <Image source={{ uri: company.logoUrl }} style={styles.logoImage} />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Text style={styles.logoInitials}>
                    {company.name.substring(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            {/* Status Pill discreto alinhado à direita da foto */}
            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, { backgroundColor: isOpen ? '#10B981' : '#94A3B8' }]} />
              <Text style={styles.statusLabel}>
                {isOpen ? 'Loja aberta' : 'Loja fechada'}
              </Text>
            </View>
          </View>

          <Text style={styles.companyName} numberOfLines={1}>
            {company.name}
          </Text>

          {/* Action Bar estilo Instagram ("Editar perfil" / "Horários") */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity 
              style={styles.secondaryActionButton} 
              activeOpacity={0.7}
              onPress={() => console.log('Editar Loja')}
            >
              <Text style={styles.secondaryActionText}>Editar perfil</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.secondaryActionButton} 
              activeOpacity={0.7}
              onPress={handleOpenStoreHours}
            >
              <Text style={styles.secondaryActionText}>Horários</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* DIVISOR DE BLOCO (Padrão iFood/Facebook) */}
        <View style={styles.sectionDivider} />

        {/* SEÇÃO: GESTÃO DA LOJA */}
        <View style={styles.listSection}>
          <Text style={styles.sectionHeaderTitle}>Gestão</Text>

          <MenuItem 
            icon="people-outline" 
            title="Meus Clientes" 
            subtitle="Base de clientes e histórico"
            onPress={() => router.push('/(main)/(stack)/clientes')} 
          />
          <MenuItem 
            icon="wallet-outline" 
            title="Financeiro" 
            subtitle="Faturamento e repasses"
            onPress={() => router.push('/(main)/(stack)/financeiro' as any)} 
          />
          <MenuItem 
            icon="grid-outline" 
            title="Catálogo de Serviços" 
            subtitle="Itens, preços e durações"
            onPress={() => router.push('/(main)/(stack)/servicos')} 
          />
          <MenuItem 
            icon="briefcase-outline" 
            title="Equipe e Profissionais" 
            subtitle="Colaboradores e permissões"
            onPress={() => router.push('/(main)/(stack)/funcionarios')} 
            isLast
          />
        </View>

        {/* DIVISOR DE BLOCO */}
        <View style={styles.sectionDivider} />

        {/* SEÇÃO: CONFIGURAÇÕES */}
        <View style={styles.listSection}>
          <Text style={styles.sectionHeaderTitle}>Configurações e Conta</Text>

          <MenuItem 
            icon="time-outline" 
            title="Horários de Funcionamento" 
            onPress={handleOpenStoreHours} 
          />
          
          {/* Botão de Sair integrado como linha nativa (estilo Instagram/iFood) */}
          <TouchableOpacity 
            style={styles.logoutRow} 
            onPress={signOut} 
            activeOpacity={0.6}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="log-out-outline" size={td(22)} color="#EF4444" />
              <Text style={styles.logoutRowText}>Sair da conta</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const MenuItem = ({ icon, title, subtitle, onPress, isLast = false }: MenuItemProps) => (
  <TouchableOpacity 
    style={styles.menuItem} 
    onPress={onPress} 
    activeOpacity={0.6}
  >
    <View style={styles.menuItemRow}>
      <Ionicons name={icon} size={td(22)} color="#0F172A" style={styles.menuIcon} />
      
      <View style={[styles.menuContentWrapper, !isLast && styles.menuInsetBorder]}>
        <View style={styles.menuTextColumn}>
          <Text style={styles.menuItemTitle}>{title}</Text>
          {subtitle && (
            <Text style={styles.menuItemSubtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={td(18)} color="#CBD5E1" />
      </View>
    </View>
  </TouchableOpacity>
);

// Mantenha o seu bloco const styles = StyleSheet.create({ ... }) original do PerfilScreen abaixo
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: Colors.white 
  },
  centerContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: Colors.white,
    paddingHorizontal: l(24)
  },

  // ERRO CLEAN
  errorText: { 
    fontSize: td(15), 
    color: '#475569', 
    fontFamily: fonts.robotoMedium,
    marginTop: a(10),
    textAlign: 'center'
  },
  retryBtn: {
    marginTop: a(16),
    backgroundColor: '#0F172A',
    paddingHorizontal: l(20),
    paddingVertical: a(10),
    borderRadius: td(8),
  },
  retryBtnText: {
    color: Colors.white,
    fontFamily: fonts.robotoBold, 
    fontSize: td(14),
  },
  errorLogoutBtn: {
    marginTop: a(20),
    padding: l(8),
  },
  errorLogoutText: {
    color: '#EF4444',
    fontFamily: fonts.robotoMedium,
    fontSize: td(14),
  },

  // BANNER
  bannerContainer: {
    width: '100%',
    backgroundColor: '#1E293B',
    position: 'relative',
  },
  bannerImage: { 
    width: '100%', 
    height: '100%', 
    resizeMode: 'cover' 
  },
  bannerPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1B1B1B',
  },
  bannerScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },

  // HEADER (Padrão iFood / Instagram)
  profileHeader: {
    paddingHorizontal: l(16),
    paddingBottom: a(18),
    backgroundColor: Colors.white,
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: -a(36),
    marginBottom: a(12),
  },
  avatarWrapper: {
    borderRadius: td(44),
    padding: td(3),
    backgroundColor: Colors.white,
  },
  logoImage: { 
    width: td(80), 
    height: td(80), 
    borderRadius: td(40),
    backgroundColor: '#F1F5F9',
  },
  logoPlaceholder: { 
    width: td(80), 
    height: td(80), 
    borderRadius: td(40), 
    backgroundColor: '#FF7A00', 
    justifyContent: 'center', 
    alignItems: 'center',
  },
  logoInitials: { 
    fontSize: td(24), 
    fontFamily: fonts.robotoBold, 
    color: Colors.white 
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: l(6),
    backgroundColor: '#F8FAFC',
    paddingHorizontal: l(10),
    paddingVertical: a(6),
    borderRadius: td(20),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: a(4),
  },
  statusDot: {
    width: td(7),
    height: td(7),
    borderRadius: td(4),
  },
  statusLabel: {
    fontSize: td(12),
    fontFamily: fonts.robotoMedium,
    color: '#334155',
  },
  companyName: { 
    fontSize: td(20), 
    fontFamily: fonts.robotoBold, 
    color: '#0F172A',
    letterSpacing: -0.3,
  },

  // BOTÕES RÁPIDOS ESTILO INSTAGRAM
  actionButtonsRow: {
    flexDirection: 'row',
    gap: l(8),
    marginTop: a(14),
  },
  secondaryActionButton: {
    flex: 1,
    backgroundColor: Colors.corContainer,
    paddingVertical: a(9),
    borderRadius: td(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: {
    fontSize: td(13),
    fontFamily: fonts.robotoBold,
    color: '#0F172A',
  },

  // FAIXA DIVISÓRIA DE SEÇÃO (Padrão iFood / Facebook)
  sectionDivider: {
    width: '100%',
    height: a(8),
    backgroundColor: '#F1F5F9',
  },

  // LISTAS NATIVAS FLAT
  listSection: {
    paddingTop: a(16),
    backgroundColor: Colors.white,
  },
  sectionHeaderTitle: { 
    fontSize: td(16), 
    fontFamily: fonts.robotoBold, 
    color: '#0F172A', 
    paddingHorizontal: l(16),
    marginBottom: a(6),
  },
  menuItem: {
    paddingLeft: l(16),
    backgroundColor: Colors.white,
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    width: l(28),
    marginRight: l(8),
  },
  menuContentWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: a(14),
    paddingRight: l(16),
  },
  menuInsetBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  menuTextColumn: {
    flex: 1,
    paddingRight: l(12),
  },
  menuItemTitle: { 
    fontSize: td(15), 
    fontFamily: fonts.robotoMedium, 
    color: '#0F172A',
  },
  menuItemSubtitle: {
    fontSize: td(12),
    fontFamily: fonts.robotoRegular ?? fonts.robotoMedium,
    color: '#64748B',
    marginTop: a(2),
  },

  // LOGOUT FLAT
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: l(16),
    paddingVertical: a(16),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutRowText: {
    fontSize: td(15),
    fontFamily: fonts.robotoMedium,
    color: '#EF4444',
    marginLeft: l(14),
  },
});