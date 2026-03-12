import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Image, TouchableOpacity, FlatList, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { ShopData } from '../components/ShopCard';
import { db } from '../config/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { StaffMember } from './ManageStaffScreen';
import { BookingScreen } from './BookingScreen'; 

export const ShopDetailsScreen = ({ shop, onClose }: { shop: ShopData, onClose: () => void }) => {
  const [services, setServices] = useState<any[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(true);

  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(true);

  const [products, setProducts] = useState<any[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  const [selectedServices, setSelectedServices] = useState<any[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'services' | 'about' | 'reviews'>('services');

  useEffect(() => {
    const fetchServicesAndStaff = async () => {
      try {
        const safeEmail = shop.email.toLowerCase();
        
        // Fetch Services
        const qServices = query(collection(db, 'shops', safeEmail, 'services'));
        const snapServices = await getDocs(qServices);
        // Filter locally since old records might not have the isActive field
        const activeServices = snapServices.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter((s: any) => s.isActive !== false);
        setServices(activeServices);

        // Fetch Staff
        const snapStaff = await getDocs(collection(db, 'shops', safeEmail, 'staff'));
        setStaffList(snapStaff.docs.map(doc => ({ id: doc.id, ...doc.data() } as StaffMember)));

        // Fetch Products
        const snapProducts = await getDocs(collection(db, 'shops', safeEmail, 'products'));
        const activeProducts = snapProducts.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter((p: any) => p.isActive !== false);
        setProducts(activeProducts);

      } catch (err) {
        console.warn('Veriler alınırken hata', err);
      } finally {
        setIsLoadingServices(false);
        setIsLoadingStaff(false);
        setIsLoadingProducts(false);
      }
    };

    if (shop.email) {
      fetchServicesAndStaff();
    } else {
      setIsLoadingServices(false);
      setIsLoadingStaff(false);
    }
  }, [shop.email]);

  const toggleService = (service: any) => {
    setSelectedServices(prev => 
      prev.some(s => s.id === service.id) 
        ? prev.filter(s => s.id !== service.id) 
        : [...prev, service]
    );
  };

  const toggleProduct = (product: any) => {
    setSelectedProducts(prev => 
      prev.some(p => p.id === product.id) 
        ? prev.filter(p => p.id !== product.id) 
        : [...prev, product]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      {/* Header Image & Back Button */}
      <View style={styles.imageHeader}>
        <Image source={{ uri: shop.image }} style={styles.headerImage} />
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Feather name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.favoriteBtn}>
          <Feather name="heart" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* Shop Info */}
        <View style={styles.infoSection}>
          <View style={styles.titleRow}>
            <View style={{flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8}}>
              <Text style={styles.shopName} numberOfLines={1}>{shop.name}</Text>
              <View style={[styles.statusBadge, { 
                backgroundColor: shop.isOpen !== false ? 'rgba(15, 23, 42, 0.08)' : COLORS.secondary,
                borderWidth: shop.isOpen !== false ? 0 : 1,
                borderColor: COLORS.border
              }]}>
                <Text style={[styles.statusText, { color: shop.isOpen !== false ? COLORS.primary : COLORS.textMuted }]}>
                  {shop.isOpen !== false ? 'AÇIK' : 'KAPALI'}
                </Text>
              </View>
            </View>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={12} color="#EAB308" />
              <Text style={styles.ratingText}>{shop.rating}</Text>
            </View>
          </View>
          <Text style={styles.locationText}>
            <Feather name="map-pin" size={14} color={COLORS.textMuted} /> {shop.location} • {shop.distance}
          </Text>
          <Text style={styles.aboutText}>Modern kesim teknikleri ve geleneksel tıraş ritüellerini bir araya getiren prestijli bir salon.</Text>
        </View>

        {/* Custom Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'services' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('services')}
          >
            <Text style={[styles.tabText, activeTab === 'services' && styles.tabTextActive]}>Hizmetler</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'about' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('about')}
          >
            <Text style={[styles.tabText, activeTab === 'about' && styles.tabTextActive]}>Hakkında</Text>
          </TouchableOpacity>
          <TouchableOpacity 
             style={[styles.tabBtn, activeTab === 'reviews' && styles.tabBtnActive]} 
             onPress={() => setActiveTab('reviews')}
          >
            <Text style={[styles.tabText, activeTab === 'reviews' && styles.tabTextActive]}>Yorumlar ({shop.reviews || 0})</Text>
          </TouchableOpacity>
        </View>

        {/* TABS CONTENT */}
        {activeTab === 'services' && (
          <>
            {/* Services Selection */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Hizmet Seçin</Text>
              {isLoadingServices ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
              ) : services.length === 0 ? (
                <Text style={{ color: COLORS.textMuted, marginTop: 12 }}>Bu dükkan henüz aktif bir hizmet eklememiş.</Text>
              ) : (
                <View style={styles.servicesList}>
                  {services.map((service) => {
                    const isSelected = selectedServices.some(s => s.id === service.id);
                    return (
                      <TouchableOpacity 
                        key={service.id} 
                        style={[styles.serviceCard, isSelected && styles.serviceCardSelected]}
                        onPress={() => toggleService(service)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.serviceInfo}>
                          <Text style={[styles.serviceName, isSelected && styles.textSelected]}>{service.name}</Text>
                          <Text style={[styles.serviceDuration, isSelected && styles.textSelected]}>{service.duration} dk</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <Text style={[styles.servicePrice, isSelected && styles.textSelected]}>₺{service.price}</Text>
                          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                            {isSelected && <Feather name="check" size={12} color={COLORS.white} />}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Products Selection */}
            {products.length > 0 && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Ek Ürünler (İsteğe Bağlı)</Text>
                <View style={styles.servicesList}>
                  {products.map((product) => {
                    const isSelected = selectedProducts.some(p => p.id === product.id);
                    return (
                      <TouchableOpacity 
                        key={product.id} 
                        style={[styles.serviceCard, isSelected && styles.serviceCardSelected]}
                        onPress={() => toggleProduct(product)}
                        activeOpacity={0.7}
                      >
                        {product.image && (
                          <Image source={{ uri: product.image }} style={{ width: 40, height: 40, borderRadius: 8, marginRight: 12 }} />
                        )}
                        <View style={styles.serviceInfo}>
                          <Text style={[styles.serviceName, isSelected && styles.textSelected]}>{product.name}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <Text style={[styles.servicePrice, isSelected && styles.textSelected]}>₺{product.price}</Text>
                          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                            {isSelected && <Feather name="check" size={12} color={COLORS.white} />}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Staff Selection */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Berber Seçin</Text>
              {isLoadingStaff ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
              ) : staffList.length === 0 ? (
                <Text style={{ color: COLORS.textMuted, marginTop: 12 }}>Bu dükkanda henüz berber bulunmuyor.</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.staffScroll}>
                  {staffList.map((member) => {
                    const isSelected = selectedStaff === member.id;
                    return (
                      <TouchableOpacity 
                        key={member.id} 
                        style={[styles.staffCard, isSelected && styles.staffCardSelected]}
                        onPress={() => setSelectedStaff(member.id)}
                        activeOpacity={0.7}
                      >
                        <Image source={{ uri: member.avatar }} style={styles.staffAvatar} />
                        <Text style={[styles.staffName, isSelected && styles.textSelected]}>{member.name}</Text>
                        <Text style={[styles.staffRole, isSelected && styles.textSelected]}>{member.role}</Text>
                        <View style={styles.staffRating}>
                          <Ionicons name="star" size={10} color={isSelected ? COLORS.white : "#EAB308"} />
                          <Text style={[styles.staffRatingText, isSelected && styles.textSelected]}>5.0</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </>
        )}

        {activeTab === 'about' && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>İletişim & Konum</Text>
            
            <View style={styles.detailCard}>
               <View style={styles.detailRow}>
                 <Feather name="map" size={20} color={COLORS.primary} />
                 <Text style={[styles.detailText, { flex: 1, marginLeft: 12 }]}>{shop.location}</Text>
               </View>
               <View style={styles.detailDivider} />
               <View style={styles.detailRow}>
                 <Feather name="phone" size={20} color={COLORS.primary} />
                 <Text style={[styles.detailText, { flex: 1, marginLeft: 12 }]}>+90 555 123 4567</Text>
               </View>
               <View style={styles.detailDivider} />
               <View style={styles.detailRow}>
                 <Feather name="mail" size={20} color={COLORS.primary} />
                 <Text style={[styles.detailText, { flex: 1, marginLeft: 12 }]}>{shop.email}</Text>
               </View>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 32 }]}>Çalışma Saatleri</Text>
            <View style={styles.detailCard}>
               {['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map((day, idx) => (
                 <View key={day} style={[{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 }, idx !== 6 && { borderBottomWidth: 1, borderBottomColor: COLORS.border }]}>
                   <Text style={{ color: COLORS.textMuted, fontSize: 16 }}>{day}</Text>
                   <Text style={{ color: idx === 6 ? '#EF4444' : COLORS.primary, fontWeight: '600', fontSize: 16 }}>
                     {idx === 6 ? 'Kapalı' : (shop.workingHours || '09:00 - 20:00')}
                   </Text>
                 </View>
               ))}
            </View>
          </View>
        )}

        {activeTab === 'reviews' && (
          <View style={styles.sectionContainer}>
             <View style={styles.ratingOverview}>
               <Text style={styles.bigRatingText}>{shop.rating}</Text>
               <View style={{ marginLeft: 16 }}>
                 <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
                   {[1,2,3,4,5].map(i => <Ionicons key={i} name="star" size={16} color="#EAB308" />)}
                 </View>
                 <Text style={{ color: COLORS.textMuted }}>{shop.reviews} değerlendirme</Text>
               </View>
             </View>

             <View style={styles.reviewCard}>
               <View style={styles.reviewHeader}>
                 <Image source={{ uri: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&q=80' }} style={{ width: 40, height: 40, borderRadius: 20 }} />
                 <View style={{ marginLeft: 12 }}>
                   <Text style={{ fontWeight: '700', color: COLORS.primary }}>Ahmet Yılmaz</Text>
                   <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>2 gün önce</Text>
                 </View>
                 <View style={{ flex: 1 }} />
                 <View style={{ flexDirection: 'row' }}>
                   {[1,2,3,4,5].map(i => <Ionicons key={i} name="star" size={12} color="#EAB308" />)}
                 </View>
               </View>
               <Text style={{ marginTop: 12, color: COLORS.primary, lineHeight: 22 }}>
                 Harika bir kesimdi. Temiz, özenli ve çok profesyoneller! Kesinlikle bir sonraki sefer de buradayım.
               </Text>
             </View>
             
             <View style={styles.reviewCard}>
               <View style={styles.reviewHeader}>
                 <Image source={{ uri: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=100&q=80' }} style={{ width: 40, height: 40, borderRadius: 20 }} />
                 <View style={{ marginLeft: 12 }}>
                   <Text style={{ fontWeight: '700', color: COLORS.primary }}>Can Özkan</Text>
                   <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>1 hafta önce</Text>
                 </View>
                 <View style={{ flex: 1 }} />
                 <View style={{ flexDirection: 'row' }}>
                   {[1,2,3,4].map(i => <Ionicons key={i} name="star" size={12} color="#EAB308" />)}
                   <Ionicons name="star-outline" size={12} color="#EAB308" />
                 </View>
               </View>
               <Text style={{ marginTop: 12, color: COLORS.primary, lineHeight: 22 }}>
                 Servis güzeldi ama biraz bekledim. Beklemeye değer bir tıraş oldu, tavsiye edilir.
               </Text>
             </View>
          </View>
        )}

        <View style={{height: 100}} />
      </ScrollView>

      {/* Floating Booking Bar */}
      <View style={styles.floatingBar}>
        <View style={styles.floatingInfo}>
          <Text style={styles.totalLabel}>Toplam Tutar</Text>
          <Text style={styles.totalPrice}>
            {(selectedServices.length > 0 || selectedProducts.length > 0)
              ? '₺' + (
                  selectedServices.reduce((acc, curr) => acc + (parseFloat(curr.price) || 0), 0) +
                  selectedProducts.reduce((acc, curr) => acc + (parseFloat(curr.price) || 0), 0)
                )
              : '—'}
          </Text>
        </View>
        <TouchableOpacity 
          style={[styles.continueBtn, (selectedServices.length === 0 || !selectedStaff || shop.isOpen === false) && styles.continueBtnDisabled]}
          disabled={selectedServices.length === 0 || !selectedStaff || shop.isOpen === false}
          onPress={() => setShowBookingModal(true)}
        >
          <Text style={styles.continueBtnText}>
            {shop.isOpen !== false ? (
              <>Tarih Seç <Feather name="arrow-right" size={16} /></>
            ) : (
              'Dükkan Kapalı'
            )}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Booking Screen Overlay (Not a Native Modal to prevent freeze bug) */}
      {showBookingModal && (
        <View style={StyleSheet.absoluteFill}>
          <BookingScreen 
            shop={shop} 
            staffId={selectedStaff!} 
            staff={staffList.find(s => s.id === selectedStaff)!}
            services={selectedServices}
            products={selectedProducts}
            onClose={() => setShowBookingModal(false)}
            onSuccess={() => {
              setShowBookingModal(false);
              onClose(); // Close details screen as well
            }}
          />
        </View>
      )}

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  imageHeader: {
    position: 'relative',
    height: 250,
    width: '100%',
  },
  headerImage: {
    width: '100%',
    height: '100%',
  },
  backBtn: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  favoriteBtn: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  content: {
    paddingTop: 24,
    paddingBottom: 100,},
  infoSection: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  shopName: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF9C3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#854D0E',
  },
  locationText: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 16,
  },
  aboutText: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 22,
  },
  sectionContainer: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  servicesList: {
    paddingHorizontal: 24,
    gap: 12,
  },
  serviceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  serviceCardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 4,
  },
  serviceDuration: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  textSelected: {
    color: COLORS.white,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  staffScroll: {
    paddingHorizontal: 24,
    gap: 16,
  },
  staffCard: {
    width: 120,
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  staffCardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  staffAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 12,
  },
  staffName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 2,
  },
  staffRole: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: 8,
  },
  staffRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  staffRatingText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  floatingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
  },
  floatingInfo: {
    flex: 1,
  },
  totalLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: '800',
    color: '#16A34A',
  },
  continueBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 16,
  },
  continueBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  continueBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    
  },
  
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailText: {
    fontSize: 15,
    color: COLORS.primary,
  },
  detailDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 32,
  },
  ratingOverview: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  bigRatingText: {
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.primary,
  },
  reviewCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  }
});
