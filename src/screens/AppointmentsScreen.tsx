import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { DateSlider } from '../components/DateSlider';
import { db } from '../config/firebase';
import { collection, query, where, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { generateNextDays } from '../utils/dateUtils';

const WEEK_DATES = generateNextDays(14); // Next 14 days

export const AppointmentsScreen = () => {
  const { role, userData } = useAuth();
  const [selectedDate, setSelectedDate] = useState(WEEK_DATES[0].id);
  
  const [appointments, setAppointments] = useState<any[]>([]);
  const [pastAppointments, setPastAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        if (role === 'customer' && userData?.uid) {
          const q = query(
            collection(db, 'appointments'),
            where('customerId', '==', userData.uid)
            // Note: orderBy('date') usually requires an index, for now we will sort Client-Side
          );
          const snap = await getDocs(q);
          const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          // Sort descending (newest / furthest out first)
          data.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
          
          // Only show 'upcoming' appointments in the active list
          const activeList = data.filter((item: any) => item.status === 'upcoming');
          const pastList = data.filter((item: any) => item.status === 'completed' || item.status === 'cancelled');
          
          setAppointments(activeList);
          setPastAppointments(pastList);
        } else if (role === 'barber' && userData?.email) {
          const safeEmail = userData.email.toLowerCase();
          
          let barberAppointmentsQuery;
          if (selectedDate) {
            const dateObj = WEEK_DATES.find(d => d.id === selectedDate);
            if (dateObj) {
              barberAppointmentsQuery = query(
                collection(db, 'shops', safeEmail, 'appointments'),
                where('date', '==', dateObj.fullDate)
              );
            } else {
              barberAppointmentsQuery = collection(db, 'shops', safeEmail, 'appointments');
            }
          } else {
            barberAppointmentsQuery = collection(db, 'shops', safeEmail, 'appointments');
          }
          
          const snap = await getDocs(barberAppointmentsQuery);
          const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          // Sort by time
          data.sort((a: any, b: any) => a.time.localeCompare(b.time));
          
          setAppointments(data);
        }
      } catch (err) {
        console.warn("Randevu getirme hatası", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAppointments();
  }, [role, userData, selectedDate]); // re-fetch if date changes just in case

  const handleCancelAppointment = (appointmentId: string, shopEmail: string) => {
    Alert.alert("Emin Misin?", "Bu randevuyu iptal etmek istediğine emin misin?", [
      { text: "Vazgeç", style: "cancel" },
      { text: "İptal Et", style: "destructive", onPress: async () => {
          try {
            setIsLoading(true);
            // Update global
            await updateDoc(doc(db, 'appointments', appointmentId), { status: 'cancelled' });
            // Update shop specifics
            if (shopEmail) {
              await updateDoc(doc(db, 'shops', shopEmail, 'appointments', appointmentId), { status: 'cancelled' });
            }
            // Update local state - move it to past
            const cancelledAppt = appointments.find(a => a.id === appointmentId);
            if (cancelledAppt) {
               setAppointments(prev => prev.filter(a => a.id !== appointmentId));
               setPastAppointments(prev => [{...cancelledAppt, status: 'cancelled'}, ...prev]);
            } else {
               // Fallback if barber is cancelling
               setAppointments(prev => prev.map(a => a.id === appointmentId ? { ...a, status: 'cancelled' } : a));
            }
          } catch (e) {
            Alert.alert("Hata", "İptal işlemi başarısız.");
          } finally {
            setIsLoading(false);
          }
      }}
    ]);
  };

  const renderCustomerItem = ({ item }: any) => {
    const firstService = item.services?.[0]?.name || 'Hizmet Seçilmedi';
    const extraServices = item.services?.length > 1 ? ` +${item.services.length - 1}` : '';
    
    return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Image source={{ uri: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=100&q=80' }} style={styles.shopImage} />
        <View style={{ flex: 1 }}>
          <Text style={styles.shopName}>{item.shopName}</Text>
          <Text style={styles.barberName}>Berber: {item.staffName}</Text>
        </View>
        <View style={[styles.statusBadge, item.status === 'completed' && styles.statusBadgeCompleted]}>
          <Text style={[styles.statusText, item.status === 'completed' && styles.statusTextCompleted]}>
            {item.status === 'upcoming' ? 'Yaklaşan' : item.status === 'cancelled' ? 'İptal' : 'Tamamlandı'}
          </Text>
        </View>
      </View>
      
      <View style={styles.divider} />
      
      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <Feather name="calendar" size={14} color={COLORS.accent} />
          <Text style={styles.detailText}>{item.date} • {item.time}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="scissors" size={14} color={COLORS.accent} />
          <Text style={styles.detailText}>{firstService}{extraServices}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="credit-card" size={14} color={COLORS.accent} />
          <Text style={styles.detailText}>₺{item.totalPrice}</Text>
        </View>
      </View>

      {item.status === 'upcoming' && (
        <View style={styles.actionsRow}>
          <TouchableOpacity 
             style={[styles.actionBtn, styles.cancelBtn]} 
             onPress={() => handleCancelAppointment(item.id, item.shopId)}
          >
             <Text style={styles.cancelBtnText}>İptal Et</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.primaryBtn]}>
             <Text style={styles.primaryBtnText}>Yol Tarifi Al</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
  };

  const renderBarberItem = ({ item }: any) => {
    const firstService = item.services?.[0]?.name || 'Hizmet Seçilmedi';
    const extraServices = item.services?.length > 1 ? ` +${item.services.length - 1}` : '';
    
    if (item.status === 'cancelled') return null; // Can hide cancelled from main view or fade them

    return (
    <View style={[styles.barberCard, { marginBottom: 16 }]}>
      <View style={styles.bookingCard}>
        {/* Top Header: Customer Info & Price */}
        <View style={styles.bookingHeader}>
          <View style={styles.customerAvatar}>
             <Text style={styles.customerAvatarText}>
               {item.customerName?.charAt(0).toUpperCase() || 'M'}
             </Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.customerName}>{item.customerName}</Text>
            <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>Personel: {item.staffName}</Text>
          </View>
          <Text style={styles.bookingPrice}>₺{item.totalPrice}</Text>
        </View>
        
        <View style={styles.divider} />
        
        {/* Middle: Date & Time Info */}
        <View style={styles.apptTimeRow}>
          <View style={styles.dateBadge}>
             <Feather name="calendar" size={14} color={COLORS.primary} />
             <Text style={styles.dateBadgeText}>{item.date}</Text>
          </View>
          <View style={styles.timeBadge}>
             <Feather name="clock" size={16} color={COLORS.accent} />
             <Text style={styles.timeBadgeText}>{item.time}</Text>
          </View>
        </View>

        {/* Bottom: Service & Action */}
        <View style={styles.bookingService}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1}}>
            <Feather name="scissors" size={16} color={COLORS.textMuted} />
            <Text style={styles.serviceText} numberOfLines={1}>{firstService}{extraServices}</Text>
          </View>
          {item.status === 'upcoming' && (
            <TouchableOpacity 
              style={styles.actionBtnCancel} 
              onPress={() => handleCancelAppointment(item.id, item.shopId)}
            >
              <Text style={styles.actionBtnCancelText}>İptal Et</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Randevular</Text>
      </View>

      {role === 'customer' && (
        <View style={styles.tabContainer}>
           <TouchableOpacity 
             style={[styles.tabBtn, activeTab === 'upcoming' && styles.tabBtnActive]} 
             onPress={() => setActiveTab('upcoming')}
           >
             <Text style={[styles.tabBtnText, activeTab === 'upcoming' && styles.tabBtnTextActive]}>Yaklaşan</Text>
           </TouchableOpacity>
           <TouchableOpacity 
             style={[styles.tabBtn, activeTab === 'past' && styles.tabBtnActive]} 
             onPress={() => setActiveTab('past')}
           >
             <Text style={[styles.tabBtnText, activeTab === 'past' && styles.tabBtnTextActive]}>Geçmiş</Text>
           </TouchableOpacity>
        </View>
      )}

      {role === 'barber' && (
        <View style={styles.calendarWrap}>
          <DateSlider dates={WEEK_DATES} selectedDateId={selectedDate} onSelectDate={setSelectedDate} />
        </View>
      )}

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : appointments.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Feather name="calendar" size={48} color={COLORS.border} />
          <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.primary, marginTop: 16 }}>Randevu Yok</Text>
          <Text style={{ fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginTop: 8 }}>Henüz alınmış bir randevunuz bulunmuyor.</Text>
        </View>
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={role === 'customer' ? renderCustomerItem : renderBarberItem}
          showsVerticalScrollIndicator={false}
        />
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 8,
    marginBottom: 24,
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabBtnTextActive: {
    color: COLORS.primary,
  },
  calendarWrap: {
    marginTop: 16,
    marginBottom: 24,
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
  },
  dateSelector: {
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  shopImage: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginRight: 12,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 4,
  },
  barberName: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  statusBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    color: '#D97706',
    fontSize: 12,
    fontWeight: '600',
  },
  statusBadgeCompleted: {
    backgroundColor: '#DCFCE7',
  },
  statusTextCompleted: {
    color: '#16A34A',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 16,
  },
  cardDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  cancelBtnText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 14,
  },
  
  // Barber Schedule Styles
  barberCard: {
    paddingHorizontal: 0,
    marginBottom: 16,
  },
  bookingCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  bookingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 0,
  },
  customerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 0,
  },
  customerAvatarText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bookingPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.accent,
  },

  apptTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 12,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  dateBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 119, 6, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 8,
  },
  timeBadgeText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.accent,
  },
  bookingService: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    gap: 0,
  },
  serviceText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
    flex: 1,
  },
  actionBtnCancel: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionBtnCancelText: {
    color: '#EF4444',
    fontWeight: '700',
    fontSize: 13,
  },
  newBadge: {
    backgroundColor: '#DBEAFE',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  newBadgeText: {
    fontSize: 10,
    color: '#2563EB',
    fontWeight: '600',
  },
});
