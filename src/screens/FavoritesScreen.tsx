import React from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { ShopCard } from '../components/ShopCard';

const FAVORITE_SHOPS = [
  { id: '1', email: 'barber@test.com', name: 'Gatsby Gentleman\'s Club', location: 'Kadıköy, İstanbul', rating: 4.9, reviews: 124, distance: '1.2 km', image: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=500&q=80' },
  { id: '2', email: 'barber2@test.com', name: 'The Royal Cut', location: 'Beşiktaş, İstanbul', rating: 4.8, reviews: 89, distance: '3.5 km', image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=500&q=80' },
];

export const FavoritesScreen = () => {
  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favorilerim</Text>
      </View>

      <FlatList
        data={FAVORITE_SHOPS}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <ShopCard shop={item} onPress={() => {}} />
            <TouchableOpacity style={styles.heartBtn}>
              <Feather name="heart" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="heart" size={48} color={COLORS.border} />
            <Text style={styles.emptyStateText}>Henüz favori berberin yok.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  listContent: {
    padding: 24,
    paddingBottom: 100,},
  cardWrapper: {
    position: 'relative',
  },
  heartBtn: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: COLORS.accent,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyStateText: {
    marginTop: 16,
    color: COLORS.textMuted,
    fontSize: 16,
  }
});
