import React from 'react';
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme';

const MOCK_MESSAGES = [
  { id: '1', shopName: 'Gatsby Gentleman\'s Club', barber: 'Kemal Usta', lastMessage: 'Yarın saat 14:00 kahveniz hazır olacak.', time: '10:42', unread: 2, avatar: 'https://images.unsplash.com/photo-1618077360395-f3068be8e001?w=100&q=80' },
  { id: '2', shopName: 'The Royal Cut', barber: 'Emre Bey', lastMessage: 'Randevunuzu onayladım. Görüşmek üzere!', time: 'Dün', unread: 0, avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&q=80' },
  { id: '3', shopName: 'Barber Shop X', barber: 'Mert', lastMessage: 'Merhaba Berkecim, nasılsın?', time: 'Pzt', unread: 0, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80' },
];

export const MessagesScreen = () => {
  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mesajlar & Randevular</Text>
      </View>

      <FlatList
        data={MOCK_MESSAGES}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.messageCard}>
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
            <View style={styles.messageContent}>
              <View style={styles.titleRow}>
                <Text style={styles.shopName}>{item.shopName}</Text>
                <Text style={styles.time}>{item.time}</Text>
              </View>
              <Text style={styles.barberName}>{item.barber}</Text>
              <View style={styles.descRow}>
                <Text style={[styles.lastMessage, item.unread > 0 && { color: COLORS.primary, fontWeight: '600' }]} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
                {item.unread > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{item.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}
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
  listContainer: {
    padding: 24,
    gap: 16,
    paddingBottom: 100,},
  messageCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 16,
  },
  messageContent: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  time: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  barberName: {
    fontSize: 13,
    color: COLORS.accent,
    marginBottom: 6,
    fontWeight: '500',
  },
  descRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  lastMessage: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textMuted,
  },
  unreadBadge: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
  },
  unreadText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  }
});
