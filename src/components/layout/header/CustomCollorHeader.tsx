import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { a, l, td } from '@constants/responsive';
import { Colors } from '@colors/color';
import { fonts } from '@assets/fonts/fonts';

type CustomCollorHeaderProps = {
  title: string;
  onBack: () => void;
  iconRight?: keyof typeof Ionicons.glyphMap;
  onPressRight?: () => void;
};

export const CustomCollorHeader = ({ title, onBack, iconRight, onPressRight }: CustomCollorHeaderProps) => (
  <View style={styles.containerCategory}>
    <TouchableOpacity onPress={onBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
      <Ionicons name="chevron-back-outline" size={td(24)} color={Colors.white} />
    </TouchableOpacity>
    <Text style={styles.titleProfile}>{title}</Text>
    {iconRight ? (
      <TouchableOpacity onPress={onPressRight} style={{ width: td(20) }}>
        <Ionicons name={iconRight} size={td(20)} color={Colors.black} />
      </TouchableOpacity>
    ) : (
      <View style={{ width: td(20) }} />
    )}
  </View>
);

const styles = StyleSheet.create({
  containerCategory: {
    flexDirection: 'row',
    backgroundColor: Colors.corButton,
    alignItems: 'center',
    justifyContent: 'space-between', 
    height: a(40),
    paddingHorizontal: l(10),
    marginHorizontal: l(5),
    marginVertical: a(5),
    marginBottom:a(10),
    borderRadius: td(8)
  },
  titleProfile: {
    fontSize: td(14),
    fontFamily: fonts.robotoMedium,
    color: Colors.white,
    textAlign: 'center'
  }
});