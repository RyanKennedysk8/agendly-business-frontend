
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsiveLayout } from '../../../src/hooks/useResponsiveLayout';
import { td } from '@/constants/responsive';
import { Colors } from '@/colors/color';
import { Sidebar } from '@/components/layout/sidebar/Sidebar';
import {
  configureReanimatedLogger,
  ReanimatedLogLevel,
} from 'react-native-reanimated';
import { LogBox } from 'react-native';

// Desativa os warnings de modo estrito causados por libs de terceiros no Reanimated
configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

// Silencia avisos de bibliotecas de terceiros no console de desenvolvimento
LogBox.ignoreLogs([
  '[Reanimated] Dependencies should only be used on the web',
  'There was an error during concurrent rendering',
]);

const TAB_SCREENS = [
  { name: 'home', title: 'Início', icon: 'home' },
  { name: 'agendamento', title: 'Agendamentos', icon: 'calendar' },
  { name: 'atendimento', title: 'Atendimento', icon: 'cart' },
  { name: 'profile', title: 'Perfil', icon: 'storefront' },
] as const;

export default function MainLayout() {
  const { isDesktop } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const renderStandardTabs = (isHidden: boolean) => (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: Colors.corText,
        tabBarInactiveTintColor: Colors.corTextSecondary,
        tabBarStyle: isHidden
          ? { display: 'none' }
          : [
              styles.tabBarContainer,
              {
                height: td(50) + insets.bottom,
                paddingBottom: insets.bottom || td(10),
              },
            ],
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      {TAB_SCREENS.map((screen) => (
        <Tabs.Screen
          key={screen.name}
          name={screen.name}
          options={{
            title: screen.title,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={
                  focused
                    ? (screen.icon as any)
                    : `${screen.icon}-outline`
                }
                size={td(20)}
                color={
                  focused
                    ? Colors.corText
                    : Colors.corTextSecondary
                }
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );

  if (isDesktop) {
    return (
      <View style={styles.webContainer}>
        <Sidebar />
        <View style={styles.webContent}>
          {renderStandardTabs(true)}
        </View>
      </View>
    );
  }

  return renderStandardTabs(false);
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.white,
  },
  webContent: {
    flex: 1,
    overflow: 'hidden',
  },
  tabBarContainer: {
    backgroundColor: Colors.white,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
  },
  tabBarItem: {
    alignItems: 'center',
    paddingTop: 5,
  },
  tabBarLabel: {
    fontSize: td(10),
  },
});
