import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, ActivityIndicator, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { COLORS } from '../theme';

import { DateSlider } from '../components/DateSlider';
import { ShopCard, ShopData } from '../components/ShopCard';
import { ShopDetailsScreen } from './ShopDetailsScreen';
import { getNearbyBarbers } from '../services/api';
import { generateNextDays } from '../utils/dateUtils';

const DATES = generateNextDays(14);

export const HomeScreen = () => {
  const [selectedDate, setSelectedDate] = useState(DATES[0].id);
  const [selectedService, setSelectedService] = useState('scissors');
  
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [address, setAddress] = useState<string>('Konum aranıyor...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  
  const [shops, setShops] = useState<ShopData[]>([]);
  const [loadingShops, setLoadingShops] = useState<boolean>(true);
  
  const [selectedShop, setSelectedShop] = useState<ShopData | null>(null);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Konum izni reddedildi');
        setAddress('İstanbul, TR'); // Varsayılan
        fetchShops(null);
        return;
      }

      try {
        let currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
        
        // Reverse Geocoding for UI display
        let reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude
        });
        
        if (reverseGeocode && reverseGeocode.length > 0) {
          const loc = reverseGeocode[0];
          setAddress(`${loc.district || loc.city}, ${loc.region || loc.country}`);
        } else {
          setAddress('Konum Bulunamadı');
        }

        fetchShops(currentLocation);
      } catch (e) {
        setErrorMsg('Konum alınamadı');
        setAddress('İstanbul, TR');
        fetchShops(null);
      }
    })();
  }, []);

  const fetchShops = async (loc: Location.LocationObject | null) => {
    setLoadingShops(true);
    const nearbyShops = await getNearbyBarbers(loc);
    setShops(nearbyShops);
    setLoadingShops(false);
  };

  const filteredShops = useMemo(() => {
    if (!searchQuery) return shops;
    return shops.filter(shop => shop.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [shops, searchQuery]);

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80' }} 
            style={styles.avatar} 
          />
          <View>
            <Text style={styles.greeting}>İyi Günler,</Text>
            <Text style={styles.userName}>Berke.</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.iconBtn}>
          <Feather name="bell" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Marketplace Search */}
        <View style={styles.searchInputContainer}>
          <Feather name="search" size={20} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Berber dükkanı veya usta ara..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Location & Date Bar */}
        <View style={styles.searchSection}>
          <View style={styles.locationContainer}>
            <Feather name="map-pin" size={18} color={COLORS.accent} />
            <View style={styles.locationTextContainer}>
              <Text style={styles.locationLabel}>Mevcut Konum</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={styles.locationValue}>{address}</Text><Feather name="chevron-down" size={14} color={COLORS.white} />
              </View>
            </View>
          </View>
          
          <DateSlider 
            dates={DATES} 
            selectedDateId={selectedDate} 
            onSelectDate={setSelectedDate} 
          />
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Hizmet Ara</Text>
          <TouchableOpacity><Text style={styles.seeAll}>Tümü</Text></TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.servicesScroll}>
          <TouchableOpacity 
            style={[styles.serviceCard, selectedService === 'scissors' && styles.serviceCardActive]}
            onPress={() => setSelectedService('scissors')}
          >
            <View style={[styles.serviceIcon, selectedService === 'scissors' && styles.serviceIconActive]}>
              <Feather name="scissors" size={22} color={selectedService === 'scissors' ? COLORS.accent : COLORS.primary} />
            </View>
            <Text style={[styles.serviceText, selectedService === 'scissors' && styles.serviceTextActive]}>Saç Kesimi</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.serviceCard, selectedService === 'beard' && styles.serviceCardActive]}
            onPress={() => setSelectedService('beard')}
          >
            <View style={[styles.serviceIcon, selectedService === 'beard' && styles.serviceIconActive]}>
              <Feather name="wind" size={22} color={selectedService === 'beard' ? COLORS.accent : COLORS.primary} />
            </View>
            <Text style={[styles.serviceText, selectedService === 'beard' && styles.serviceTextActive]}>Sakal Tıraşı</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.serviceCard, selectedService === 'skin' && styles.serviceCardActive]}
            onPress={() => setSelectedService('skin')}
          >
            <View style={[styles.serviceIcon, selectedService === 'skin' && styles.serviceIconActive]}>
              <Feather name="sun" size={22} color={selectedService === 'skin' ? COLORS.accent : COLORS.primary} />
            </View>
            <Text style={[styles.serviceText, selectedService === 'skin' && styles.serviceTextActive]}>Cilt Bakımı</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Nearest Shops */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sana En Yakın Berberler</Text>
          <TouchableOpacity><Text style={styles.seeAll}>Haritada Gör</Text></TouchableOpacity>
        </View>

        <View style={styles.shopsContainer}>
          {loadingShops ? (
            <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 24 }} />
          ) : filteredShops.length === 0 ? (
            <Text style={{ textAlign: 'center', marginTop: 24, color: COLORS.textMuted }}>Berber bulunamadı.</Text>
          ) : (
            filteredShops.map((shop) => (
               <ShopCard 
                 key={shop.id} 
                 shop={shop} 
                 onPress={() => setSelectedShop(shop)} 
               />
            ))
          )}
        </View>
        
      </ScrollView>

      {/* Shop Details Modal Overlay */}
      <Modal
        visible={!!selectedShop}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedShop(null)}
      >
        {selectedShop && <ShopDetailsScreen shop={selectedShop} onClose={() => setSelectedShop(null)} />}
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    paddingTop: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  greeting: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    marginHorizontal: 24,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.primary,
  },
  searchSection: {
    backgroundColor: COLORS.primary,
    marginHorizontal: 24,
    marginTop: 8,
    marginBottom: 24,
    borderRadius: 24,
    padding: 24,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 5,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  locationTextContainer: {},
  locationLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginBottom: 2,
  },
  locationValue: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.accent,
  },
  servicesScroll: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 16,
  },
  serviceCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    minWidth: 110,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  serviceCardActive: {
    borderColor: COLORS.accent,
    backgroundColor: '#FAF5F2', 
  },
  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  serviceIconActive: {
    backgroundColor: COLORS.primary,
  },
  serviceText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  serviceTextActive: {
    color: COLORS.primary,
  },
  shopsContainer: {
    paddingHorizontal: 24,
  },
});
