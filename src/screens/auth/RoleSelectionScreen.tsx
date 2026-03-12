import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../../theme';

export const RoleSelectionScreen = ({ navigation }: any) => {
  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { marginLeft: 0 }]}>Hemen Başlayalım</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.subtitle}>Uygulamayı hangi amaçla kullanmak istiyorsunuz?</Text>

        <TouchableOpacity 
          style={styles.card} 
          activeOpacity={0.9} 
          onPress={() => navigation.navigate('CustomerRegister')}
        >
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=500&q=80' }} 
            style={styles.cardImage} 
          />
          <View style={styles.cardOverlay} />
          <View style={styles.cardContent}>
            <View style={styles.iconCircle}>
              <Feather name="scissors" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.cardTextContainer}>
              <Text style={styles.cardTitle}>Müşteri Ol</Text>
              <Text style={styles.cardDesc}>Randevu al, favori berberlerini takip et ve yeni tarzlar keşfet.</Text>
            </View>
            <Feather name="chevron-right" size={24} color={COLORS.white} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.card} 
          activeOpacity={0.9} 
          onPress={() => navigation.navigate('BarberRegister')}
        >
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1593702275687-f8b402bf1ef5?w=500&q=80' }} 
            style={styles.cardImage} 
          />
          <View style={styles.cardOverlay} />
          <View style={styles.cardContent}>
            <View style={styles.iconCircle}>
              <Feather name="briefcase" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.cardTextContainer}>
              <Text style={styles.cardTitle}>Berber / Kurumsal</Text>
              <Text style={styles.cardDesc}>Dükkanını yönet, çalışanlarını ekle ve müşteri ağını büyüt.</Text>
            </View>
            <Feather name="chevron-right" size={24} color={COLORS.white} />
          </View>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
    marginLeft: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 100,},
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
    marginBottom: 32,
    lineHeight: 24,
  },
  card: {
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    resizeMode: 'cover',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 18,
  }
});
