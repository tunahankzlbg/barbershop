import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';

export interface ShopData {
  id: string; // Typically Barber's uid
  email: string; // Added to act as the Document ID for `shops/{email}/*` lookups
  name: string;
  location: string;
  rating: number;
  reviews: number;
  distance: string;
  image: string;
  isOpen?: boolean;
  workingHours?: string;
}

interface ShopCardProps {
  shop: ShopData;
  onPress: () => void;
}

export const ShopCard = ({ shop, onPress }: ShopCardProps) => {
  return (
    <TouchableOpacity style={[styles.shopCard, shop.isOpen === false && { opacity: 0.8 }]} onPress={onPress} activeOpacity={0.8} disabled={shop.isOpen === false}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: shop.image }} style={styles.shopImage} />
        <View style={[styles.statusBadge, { 
          backgroundColor: shop.isOpen !== false ? 'rgba(15, 23, 42, 0.8)' : 'rgba(248, 250, 252, 0.9)',
          borderWidth: shop.isOpen !== false ? 0 : 1,
          borderColor: COLORS.border
        }]}>
          <Text style={[styles.statusText, { color: shop.isOpen !== false ? COLORS.white : COLORS.textMuted }]}>
            {shop.isOpen !== false ? 'AÇIK' : 'KAPALI'}
          </Text>
        </View>
      </View>
      
      <View style={styles.shopInfo}>
        <View style={styles.shopTitleRow}>
          <Text style={styles.shopName} numberOfLines={1}>{shop.name}</Text>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={12} color="#EAB308" />
            <Text style={styles.ratingText}>{shop.rating}</Text>
          </View>
        </View>
        
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={12} color={COLORS.textMuted} />
          <Text style={styles.shopLocation}>{shop.location} • {shop.distance}</Text>
        </View>
        
        <View style={styles.shopBottomRow}>
          <Text style={styles.shopReviews}>({shop.reviews} Yorum)</Text>
          <View style={[styles.bookBtn, shop.isOpen === false && { backgroundColor: COLORS.border }]}>
            <Text style={[styles.bookBtnText, shop.isOpen === false && { color: COLORS.textMuted }]}>
              {shop.isOpen !== false ? 'Randevu Al' : 'Kapalı'}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  shopCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    flexDirection: 'row',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 16,
  },
  imageContainer: {
    position: 'relative',
  },
  shopImage: {
    width: 90,
    height: 90,
    borderRadius: 12,
  },
  statusBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  shopInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  shopTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    flex: 1,
    marginRight: 8,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF9C3',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#854D0E',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4, 
    marginBottom: 12 
  },
  shopLocation: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  shopBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  shopReviews: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  bookBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bookBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
});
