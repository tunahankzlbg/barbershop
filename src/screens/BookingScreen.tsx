import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { db } from '../config/firebase';
import { collection, doc, setDoc, query, where, getDocs } from 'firebase/firestore';
import { DateSlider } from '../components/DateSlider';
import { ShopData } from '../components/ShopCard';
import { StaffMember } from './ManageStaffScreen';
import { generateNextDays } from '../utils/dateUtils';

const WEEK_DATES = generateNextDays(14); // Next 14 days

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'
];

interface BookingScreenProps {
  shop: ShopData;
  staffId: string;
  staff: StaffMember;
  services: any[];
  products?: any[];
  onClose: () => void;
  onSuccess: () => void;
}

export const BookingScreen = ({ shop, staffId, staff, services, products = [], onClose, onSuccess }: BookingScreenProps) => {
  const { userData } = useAuth();
  const [selectedDate, setSelectedDate] = useState(WEEK_DATES[0].id);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  const totalDuration = services.reduce((acc, curr) => acc + (parseInt(curr.duration) || 0), 0);
  const totalPrice = services.reduce((acc, curr) => acc + (parseFloat(curr.price) || 0), 0) + 
                     products.reduce((acc, curr) => acc + (parseFloat(curr.price) || 0), 0);

  // Fetch booked slots for the selected date and staff
  React.useEffect(() => {
    const fetchBookedSlots = async () => {
      setIsLoadingSlots(true);
      try {
        const dateObj = WEEK_DATES.find(d => d.id === selectedDate);
        if (!dateObj) return;
        
        const q = query(
          collection(db, 'appointments'),
          where('shopId', '==', shop.email.toLowerCase()),
          where('staffId', '==', staffId),
          where('date', '==', dateObj.fullDate),
          where('status', 'in', ['upcoming', 'confirmed'])
        );
        
        const snapshot = await getDocs(q);
        const booked = snapshot.docs.map(doc => doc.data().time as string);
        setBookedSlots(booked);
      } catch (error) {
        console.error("Error fetching slots:", error);
      } finally {
        setIsLoadingSlots(false);
      }
    };

    fetchBookedSlots();
  }, [selectedDate, staffId]);

  const handleBookAppointment = async () => {
    if (!selectedTime) return;
    
    setIsBooking(true);
    try {
      const dateObj = WEEK_DATES.find(d => d.id === selectedDate);
      const appointmentId = Date.now().toString();
      
      const appointmentPayload = {
        id: appointmentId,
        shopId: shop.email.toLowerCase(),
        shopName: shop.name,
        staffId: staffId,
        staffName: staff?.name || 'Belirtilmemiş',
        customerId: userData?.uid || userData?.email || 'Unknown',
        customerName: userData?.name || 'Müşteri',
        customerPhone: userData?.phone || '',
        services: services,
        products: products,
        totalDuration,
        totalPrice,
        date: dateObj?.fullDate || new Date().toISOString().split('T')[0],
        time: selectedTime,
        status: 'upcoming', // upcoming, completed, cancelled
        createdAt: new Date().toISOString(),
      };

      // 1. Save to global appointments collection
      await setDoc(doc(db, 'appointments', appointmentId), appointmentPayload);
      
      // 2. Also save to shop's subcollection for easier querying by barber
      await setDoc(doc(db, 'shops', shop.email.toLowerCase(), 'appointments', appointmentId), appointmentPayload);

      Alert.alert('Başarılı', 'Randevunuz başarıyla oluşturuldu!', [
        { text: 'Tamam', onPress: onSuccess }
      ]);
      
    } catch (e) {
      console.warn("Randevu hatası", e);
      Alert.alert('Hata', 'Randevu oluşturulurken bir sorun oluştu.');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.white }]}>
      <StatusBar style="dark" backgroundColor={COLORS.white} translucent={false} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Feather name="x" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Randevu Özeti</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.shopName}>{shop.name}</Text>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Berber:</Text>
            <Text style={styles.summaryValue}>{staff?.name || 'Seçilmedi'}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Hizmetler:</Text>
            <View style={{ alignItems: 'flex-end' }}>
              {services.map(s => (
                <Text key={`s-${s.id}`} style={styles.summaryValue}>{s.name} ({s.duration} dk)</Text>
              ))}
            </View>
          </View>
          {products && products.length > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Ürünler:</Text>
              <View style={{ alignItems: 'flex-end' }}>
                {products.map(p => (
                  <Text key={`p-${p.id}`} style={styles.summaryValue}>{p.name}</Text>
                ))}
              </View>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabelBold}>Toplam Süre:</Text>
            <Text style={styles.summaryValueBold}>{totalDuration} dk</Text>
          </View>
          <View style={[styles.summaryRow, { marginTop: 4 }]}>
            <Text style={styles.summaryLabelBold}>Toplam Tutar:</Text>
            <Text style={styles.summaryValueBold}>₺{totalPrice}</Text>
          </View>
        </View>

        {/* Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tarih Seçin</Text>
          <DateSlider dates={WEEK_DATES} selectedDateId={selectedDate} onSelectDate={(id) => {
            setSelectedDate(id);
            setSelectedTime(null);
          }} />
        </View>

        {/* Time Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Saat Seçin</Text>
          {isLoadingSlots ? (
            <ActivityIndicator style={{ marginTop: 20 }} color={COLORS.primary} />
          ) : (
            <View style={styles.timeGrid}>
              {TIME_SLOTS.map(time => {
                const isSelected = selectedTime === time;
                const isBooked = bookedSlots.includes(time);
                
                return (
                  <TouchableOpacity 
                    key={time} 
                    style={[
                      styles.timeSlot, 
                      isSelected && styles.timeSlotSelected,
                      isBooked && styles.timeSlotBooked
                    ]}
                    onPress={() => !isBooked && setSelectedTime(time)}
                    disabled={isBooked}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.timeSlotText, 
                      isSelected && styles.timeSlotTextSelected,
                      isBooked && styles.timeSlotTextBooked
                    ]}>{time}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Booking Action */}
      <View style={styles.footerBar}>
        <TouchableOpacity 
          style={[styles.bookBtn, (!selectedTime || isBooking) && styles.bookBtnDisabled]}
          disabled={!selectedTime || isBooking}
          onPress={handleBookAppointment}
        >
          {isBooking ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.bookBtnText}>Randevuyu Onayla</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  content: {
    padding: 24,
    paddingBottom: 100,
    backgroundColor: COLORS.secondary,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shopName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.primary,
    marginBottom: 4,
  },
  summaryLabelBold: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  summaryValueBold: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.accent,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 16,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeSlot: {
    width: '30%',
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  timeSlotSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  timeSlotText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  timeSlotTextSelected: {
    color: COLORS.white,
  },
  timeSlotBooked: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
    opacity: 0.5,
  },
  timeSlotTextBooked: {
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  footerBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bookBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  bookBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  bookBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  }
});
