import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';

interface BottomNavProps {
  activeTab: string;
  onTabPress: (tab: string) => void;
}

export const BottomNav = ({ activeTab, onTabPress }: BottomNavProps) => {
  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity style={styles.navItem} onPress={() => onTabPress('explore')}>
        <Feather name="compass" size={24} color={activeTab === 'explore' ? COLORS.accent : COLORS.textMuted} />
        <Text style={[styles.navText, { color: activeTab === 'explore' ? COLORS.accent : COLORS.textMuted }]}>Keşfet</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.navItem} onPress={() => onTabPress('appointments')}>
        <Feather name="calendar" size={24} color={activeTab === 'appointments' ? COLORS.accent : COLORS.textMuted} />
        <Text style={[styles.navText, { color: activeTab === 'appointments' ? COLORS.accent : COLORS.textMuted }]}>Randevular</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.navItem} onPress={() => onTabPress('messages')}>
        <Feather name="message-square" size={24} color={activeTab === 'messages' ? COLORS.accent : COLORS.textMuted} />
        <Text style={[styles.navText, { color: activeTab === 'messages' ? COLORS.accent : COLORS.textMuted }]}>Mesajlar</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.navItem} onPress={() => onTabPress('profile')}>
        <Feather name="user" size={24} color={activeTab === 'profile' ? COLORS.accent : COLORS.textMuted} />
        <Text style={[styles.navText, { color: activeTab === 'profile' ? COLORS.accent : COLORS.textMuted }]}>Profil</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingBottom: 32, // safe area padding
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 10,
  },
  navItem: {
    alignItems: 'center',
    gap: 4,
  },
  navText: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 4,
  }
});
