import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Image, Modal, TextInput, Alert, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { db } from '../config/firebase';
import { collection, query, where, getDocs, doc, setDoc, onSnapshot, updateDoc, deleteDoc } from 'firebase/firestore';
import { DateSlider } from '../components/DateSlider';
import { generateNextDays } from '../utils/dateUtils';

const WEEK_DATES = generateNextDays(14);

interface Appointment {
  id: string;
  customerName: string;
  customerId: string; // added
  date: string;       // added
  time: string;
  services: any[];
  status: string;
  totalPrice: number;
}

interface Product {
  id: string;
  name: string;
  price: string;
  image: string; // Base64
}

export const DashboardScreen = () => {
  const { user, mockRole } = useAuth();
  
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(false);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [isProductModalVisible, setProductModalVisible] = useState(false);
  
  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductImage, setNewProductImage] = useState<string | null>(null);
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Staff Modal State
  const [selectedStaff, setSelectedStaff] = useState<any | null>(null);
  const [isStaffModalVisible, setIsStaffModalVisible] = useState(false);

  const [selectedDashboardDate, setSelectedDashboardDate] = useState(WEEK_DATES[0].id);

  // Shop Open Status
  const [isShopOpen, setIsShopOpen] = useState<boolean>(true);
  const [isTogglingStatus, setIsTogglingStatus] = useState<boolean>(false);
  const [shopBanner, setShopBanner] = useState<string | null>(null);

  // 1. Fetch Today's Appointments & Shop Banner
  useEffect(() => {
    if (!user || !user.email) return;
    const safeEmail = user.email.toLowerCase();

    // Generate today's date in YYYY-MM-DD format
    const dateObj = WEEK_DATES.find(d => d.id === selectedDashboardDate);
    const formattedSelectedDate = dateObj ? dateObj.fullDate : WEEK_DATES[0].fullDate;

    let unsubscribeBanner: () => void;

    const fetchDashboardData = async () => {
      setIsLoadingAppointments(true);
      try {
        // Fetch Banner and open status (only once, not date dependent)
        const shopDocRef = doc(db, 'shops', safeEmail);
        unsubscribeBanner = onSnapshot(shopDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setIsShopOpen(data.isOpen !== false); // default true if not set
            setShopBanner(data.bannerImage || null);
          }
        });

        // Fetch Appointments for selected date
        const q = query(
          collection(db, 'appointments'),
          where('shopId', '==', safeEmail),
          where('date', '==', formattedSelectedDate)
        );

        const snapshot = await getDocs(q);
        const fetched = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as Appointment[];
        // Sort by time
        fetched.sort((a, b) => a.time.localeCompare(b.time));
        setAppointments(fetched);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setIsLoadingAppointments(false);
      }
    };

    fetchDashboardData();

    return () => {
      if (unsubscribeBanner) unsubscribeBanner();
    };
  }, [user?.email, selectedDashboardDate]); // Add selectedDashboardDate to dependencies

  // 2. Fetch Products realtime
  useEffect(() => {
    if (!user?.email) return;
    
    const unsubscribe = onSnapshot(
      collection(db, `shops/${user.email.toLowerCase()}/products`),
      (snapshot) => {
        const loadedProducts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Product[];
        setProducts(loadedProducts);
      },
      (error) => console.log('Products fetch error:', error)
    );

    return () => unsubscribe();
  }, [user?.email]);

  // Handle Cancel Appointment (Barber Side)
  const handleCancelAppointment = (appointmentId: string) => {
    Alert.alert("Emin Misin?", "Bu randevuyu iptal etmek istediğinize emin misiniz?", [
      { text: "Vazgeç", style: "cancel" },
      { text: "İptal Et", style: "destructive", onPress: async () => {
          try {
            if (!user?.email) return;
            const safeEmail = user.email.toLowerCase();
            // Update global
            await updateDoc(doc(db, 'appointments', appointmentId), { status: 'cancelled' });
            // Update shop specifics
            await updateDoc(doc(db, 'shops', safeEmail, 'appointments', appointmentId), { status: 'cancelled' });
            // Remove from local state today view
            setAppointments(prev => prev.filter(a => a.id !== appointmentId));
          } catch (e) {
            Alert.alert("Hata", "İptal işlemi başarısız.");
          }
      }}
    ]);
  };

  const handleToggleFavorite = (customerId: string) => {
    // For now, simple UI alert until a full CRM is built
    Alert.alert("Favoriye Eklendi", "Bu müşteri favorilerinize eklendi.");
  };

  // Handle Image Pick for Product
  const handlePickProductImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setNewProductImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const openAddModal = () => {
    setEditingProductId(null);
    setNewProductName('');
    setNewProductPrice('');
    setNewProductImage(null);
    setProductModalVisible(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProductId(product.id);
    setNewProductName(product.name);
    setNewProductPrice(product.price);
    setNewProductImage(product.image);
    setProductModalVisible(true);
  };

  // Save or Update Product
  const handleSaveProduct = async () => {
    if (!newProductName.trim() || !newProductPrice.trim() || !newProductImage || !user?.email) {
      Alert.alert('Eksik Bilgi', 'Lütfen ürün adı, fiyatı ve fotoğrafını eksiksiz girin.');
      return;
    }

    setIsSavingProduct(true);
    try {
      const productRef = doc(
        db, 
        `shops/${user.email.toLowerCase()}/products`, 
        editingProductId ? editingProductId : Date.now().toString()
      );
      
      await setDoc(productRef, {
        name: newProductName.trim(),
        price: newProductPrice.trim(),
        image: newProductImage,
        createdAt: new Date().toISOString()
      }, { merge: true });

      setProductModalVisible(false);
    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'Ürün kaydedilirken sorun oluştu.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = () => {
    Alert.alert(
      "Ürünü Sil", 
      "Bu ürünü silmek istediğinize emin misiniz?",
      [
        { text: "İptal", style: "cancel" },
        { 
          text: "Sil", 
          style: "destructive",
          onPress: async () => {
            if (!user?.email || !editingProductId) return;
            try {
              const productRef = doc(db, `shops/${user.email.toLowerCase()}/products`, editingProductId);
              await deleteDoc(productRef);
              setProductModalVisible(false);
            } catch (e) {
              Alert.alert('Hata', 'Ürün silinemedi.');
            }
          }
        }
      ]
    )
  };

  const handleToggleShopStatus = async () => {
    if (!user?.email) return;
    setIsTogglingStatus(true);
    try {
      const safeEmail = user.email.toLowerCase();
      const shopRef = doc(db, 'shops', safeEmail);
      const newStatus = !isShopOpen;
      setIsShopOpen(newStatus); // optimistic update
      await updateDoc(shopRef, {
        isOpen: newStatus
      });
      // Also update in nearby queryable nodes if necessary, but 'shops' acts as root.
    } catch (e) {
      console.error(e);
      Alert.alert('Hata', 'Dükkan durumu değiştirilemedi.');
      setIsShopOpen(isShopOpen); // revert on failure
    } finally {
      setIsTogglingStatus(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.white }]}>
      <StatusBar style="dark" backgroundColor={COLORS.white} translucent={false} />
      <View style={[styles.header, { backgroundColor: COLORS.white }]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, paddingRight: 8}}>
          <Text style={[styles.headerTitle, { flexShrink: 1 }]} numberOfLines={1}>Dükkan</Text>
          <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: isShopOpen ? 'rgba(15, 23, 42, 0.06)' : COLORS.secondary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, gap: 6, borderWidth: 1, borderColor: isShopOpen ? 'rgba(15, 23, 42, 0.1)' : COLORS.border, width: 100, justifyContent: 'center'}}>
             <Text style={{fontSize: 12, fontWeight: '700', color: isShopOpen ? COLORS.primary : COLORS.textMuted}}>
               {isShopOpen ? 'AÇIK' : 'KAPALI'}
             </Text>
             <Switch 
               value={isShopOpen} 
               onValueChange={handleToggleShopStatus}
               disabled={isTogglingStatus}
               trackColor={{ false: COLORS.border, true: COLORS.primary }}
               thumbColor={COLORS.white}
               style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
             />
          </View>
        </View>
        <View style={styles.headerActions}>
           <TouchableOpacity style={styles.headerIconBtn}>
             <Feather name="clock" size={20} color={COLORS.primary} />
           </TouchableOpacity>
           <TouchableOpacity style={styles.headerIconBtn}>
             <Feather name="bell" size={20} color={COLORS.primary} />
           </TouchableOpacity>
           <TouchableOpacity style={styles.headerIconBtn}>
             <Feather name="settings" size={20} color={COLORS.primary} />
           </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        Shop Banner Header (Read Only) */}
        <View style={{ marginBottom: 24, paddingHorizontal: 24, marginTop: 16 }}>
          {shopBanner ? (
            <Image 
              source={{ uri: shopBanner }} 
              style={{ width: '100%', height: 180, borderRadius: 24 }} 
              resizeMode="cover"
            />
          ) : (
            <View style={{ width: '100%', height: 180, borderRadius: 24, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed' }}>
              <Feather name="image" size={32} color={COLORS.textMuted} />
              <Text style={{ marginTop: 8, color: COLORS.textMuted, fontSize: 13, fontWeight: '500' }}>Dükkan fotoğrafı Profil'den eklenebilir</Text>
            </View>
          )}
        </View>

        {/* 
        {/* =========================================
            OWNER VIEW 
            ========================================= */}
        {mockRole === 'owner' && (
          <>
            {/* Live Shop Status (Mock) */}
            <View style={{ marginBottom: 24, paddingHorizontal: 24 }}>
              <Text style={styles.sectionTitle}>Canlı Dükkan Durumu</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -24 }} contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}>
                {[
                  { id: '1', name: 'Siz', status: 'dolu', avatar: 'https://i.pravatar.cc/150?u=siz' },
                  { id: '2', name: 'Ahmet Usta', status: 'boş', avatar: 'https://i.pravatar.cc/150?u=ahmet' },
                  { id: '3', name: 'Can', status: 'boş', avatar: 'https://i.pravatar.cc/150?u=can' },
                ].map((staff) => (
                  <TouchableOpacity 
                    key={staff.id} 
                    activeOpacity={0.8}
                    onPress={() => {
                      setSelectedStaff(staff);
                      setIsStaffModalVisible(true);
                    }}
                    style={{ 
                      flexDirection: 'row', 
                      alignItems: 'center', 
                      backgroundColor: COLORS.white, 
                      padding: 12, 
                      borderRadius: 16, 
                      borderWidth: 1, 
                      borderColor: COLORS.border,
                      minWidth: 140
                    }}
                  >
                    <Image source={{ uri: staff.avatar }} style={{ width: 40, height: 40, borderRadius: 20, marginRight: 10 }} />
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.primary }}>{staff.name}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: staff.status === 'dolu' ? '#EF4444' : '#10B981', marginRight: 6 }} />
                        <Text style={{ fontSize: 12, color: COLORS.textMuted, fontWeight: '500' }}>
                          {staff.status === 'dolu' ? 'Meşgul' : 'Müsait'}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

        {/* Date Selector */}
        <View style={styles.dateSelectorWrap}>
          <DateSlider 
            dates={WEEK_DATES} 
            selectedDateId={selectedDashboardDate} 
            onSelectDate={setSelectedDashboardDate} 
          />
        </View>

        {/* Appointments List for Today */}
        <View style={styles.appointmentsBox}>
          <Text style={styles.sectionTitle}>Günün Akışı (Timeline)</Text>
          {isLoadingAppointments ? (
            <ActivityIndicator style={{ padding: 20 }} color={COLORS.primary} />
          ) : appointments.length === 0 ? (
            <Text style={styles.emptyText}>Bu tarih için randevu bulunmuyor.</Text>
          ) : (
             <View style={[styles.appointmentsList, { paddingLeft: 12 }]}>
               {/* Vertical Timeline Line */}
               <View style={{ position: 'absolute', top: 20, bottom: 20, left: 32, width: 2, backgroundColor: COLORS.border }} />
               
               {appointments.map((appt, idx) => {
                 if (appt.status === 'cancelled') return null; // hide cancelled ones from today's list
                 
                 return (
                  <View key={idx} style={{ flexDirection: 'row', marginBottom: 20 }}>
                    <View style={{ width: 60, alignItems: 'flex-start', paddingTop: 16 }}>
                       <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.primary }}>{appt.time}</Text>
                       {/* Timeline Dot */}
                       <View style={{ position: 'absolute', right: -7, top: 20, width: 14, height: 14, borderRadius: 7, backgroundColor: COLORS.accent, borderWidth: 3, borderColor: COLORS.white, zIndex: 10 }} />
                    </View>

                    <View style={[styles.apptCard, { flex: 1, marginLeft: 16, marginBottom: 0 }]}>
                      {/* Top Row: Avatar & Details & Price */}
                      <View style={styles.apptTopRow}>
                        <View style={styles.apptAvatar}>
                           <Text style={styles.apptAvatarText}>
                             {appt.customerName.charAt(0).toUpperCase()}
                           </Text>
                        </View>
                        <View style={styles.apptDetailsCol}>
                          <Text style={styles.apptCustomerName}>{appt.customerName}</Text>
                          <Text style={styles.apptServiceText}>
                            {appt.services.map(s => s.name).join(', ')}
                          </Text>
                        </View>
                        <View style={styles.apptPriceCol}>
                          <Text style={styles.apptPriceText}>₺{appt.totalPrice}</Text>
                        </View>
                      </View>
                      
                      <View style={styles.apptDivider} />
                      
                      {/* Bottom Row: Actions */}
                      <View style={styles.apptActionRow}>
                         <TouchableOpacity style={styles.actionBtnCancel} onPress={() => handleCancelAppointment(appt.id)}>
                           <Feather name="x" size={16} color="#EF4444" />
                           <Text style={styles.actionBtnCancelText}>İptal Et</Text>
                         </TouchableOpacity>
                         <TouchableOpacity style={styles.actionBtnFavorite} onPress={() => handleToggleFavorite(appt.customerId)}>
                           <Feather name="heart" size={16} color={COLORS.primary} />
                           <Text style={styles.actionBtnFavoriteText}>Favori Ekle</Text>
                         </TouchableOpacity>
                      </View>

                    </View>
                  </View>
                 );
               })}
             </View>
          )}
        </View>
        </>
        )}

        {/* =========================================
            EMPLOYEE VIEW 
            ========================================= */}
        {mockRole === 'employee' && (
          <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
            <Text style={[styles.sectionTitle, { fontSize: 20 }]}>Sıradaki Müşterin</Text>
            {appointments.length > 0 ? (
              <View style={{ 
                backgroundColor: COLORS.accent, 
                borderRadius: 24, 
                padding: 24, 
                alignItems: 'center',
                shadowColor: COLORS.accent,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 8,
                marginTop: 8
              }}>
                <Feather name="clock" size={48} color={COLORS.white} style={{ marginBottom: 16, opacity: 0.9 }} />
                <Text style={{ color: COLORS.white, fontSize: 16, opacity: 0.9, fontWeight: '600' }}>{appointments[0].time} Randevusu</Text>
                <Text style={{ color: COLORS.white, fontSize: 32, fontWeight: '800', marginTop: 8, textAlign: 'center' }}>{appointments[0].customerName}</Text>
                <Text style={{ color: COLORS.white, fontSize: 16, opacity: 0.8, marginTop: 8, textAlign: 'center' }}>
                  {appointments[0].services.map(s => s.name).join(', ')}
                </Text>
              </View>
            ) : (
                <View style={{ backgroundColor: COLORS.white, padding: 32, borderRadius: 24, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, marginTop: 8 }}>
                  <Feather name="coffee" size={48} color={COLORS.border} style={{ marginBottom: 16 }} />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.primary }}>Şu an boşsunuz</Text>
                  <Text style={{ fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginTop: 8 }}>Bugün için sıradaki randevunuz bulunmuyor. Çay molası vakti!</Text>
                </View>
            )}
            
            {/* Employee's Timeline (Read Only) */}
            {appointments.length > 1 && (
              <View style={{ marginTop: 32 }}>
                <Text style={styles.sectionTitle}>Sonraki Randevular</Text>
                {appointments.slice(1).map((appt, idx) => (
                  <View key={idx} style={[styles.apptCard, { flexDirection: 'row', alignItems: 'center', padding: 12 }]}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary, width: 60 }}>{appt.time}</Text>
                    <View style={{ flex: 1, borderLeftWidth: 2, borderLeftColor: COLORS.border, paddingLeft: 16 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary }}>{appt.customerName}</Text>
                      <Text style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 4 }}>{appt.services.map(s => s.name).join(', ')}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Products Section */}
        <View style={styles.productsHeader}>
          <Text style={styles.sectionTitle}>Ürünlerim</Text>
          {mockRole === 'owner' && (
            <TouchableOpacity onPress={openAddModal}>
               <Feather name="plus-circle" size={24} color={COLORS.accent} />
            </TouchableOpacity>
          )}
        </View>
        
        {products.length === 0 ? (
          <Text style={styles.emptyText}>Henüz ürün eklemediniz.</Text>
        ) : (
          <View style={styles.productsGrid}>
            {products.map(prod => (
              <TouchableOpacity 
                activeOpacity={mockRole === 'owner' ? 0.7 : 1}
                key={prod.id} 
                style={styles.productCard} 
                onPress={() => mockRole === 'owner' ? openEditModal(prod) : null}
              >
                <Image source={{ uri: prod.image }} style={styles.productImage} />
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={2}>{prod.name}</Text>
                  <Text style={styles.productPrice}>₺{prod.price}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>

      {/* Add/Edit Product Modal */}
      <Modal visible={isProductModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView 
          style={styles.modalContainer} 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingProductId ? "Ürünü Düzenle" : "Yeni Ürün Ekle"}</Text>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
                  {editingProductId && (
                     <TouchableOpacity onPress={handleDeleteProduct}>
                       <Feather name="trash-2" size={24} color={COLORS.error} />
                     </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => setProductModalVisible(false)}>
                    <Feather name="x" size={24} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <TouchableOpacity style={styles.imagePickerBtn} onPress={handlePickProductImage}>
                  {newProductImage ? (
                    <Image source={{ uri: newProductImage }} style={styles.imagePreview} />
                  ) : (
                    <>
                      <Feather name="camera" size={32} color={COLORS.textMuted} />
                      <Text style={styles.imagePickerText}>Fotoğraf Seç</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Ürün Adı</Text>
                  <TextInput 
                    style={styles.input}
                    value={newProductName}
                    onChangeText={setNewProductName}
                    placeholder="Örn: X Marka Wax"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Fiyat (₺)</Text>
                  <TextInput 
                    style={styles.input}
                    value={newProductPrice}
                    onChangeText={setNewProductPrice}
                    placeholder="Örn: 250"
                    keyboardType="numeric"
                  />
                </View>

                <TouchableOpacity 
                  style={[styles.saveBtn, isSavingProduct && styles.saveBtnDisabled]} 
                  onPress={handleSaveProduct}
                  disabled={isSavingProduct}
                >
                  {isSavingProduct ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveBtnText}>{editingProductId ? "Güncelle" : "Kaydet"}</Text>}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* Staff Stats Modal */}
      <Modal visible={isStaffModalVisible} transparent animationType="fade" onRequestClose={() => setIsStaffModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setIsStaffModalVisible(false)} />
          <View style={{ backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: 20 }} />
            {selectedStaff && (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <Image source={{ uri: selectedStaff.avatar }} style={{ width: 48, height: 48, borderRadius: 24, marginRight: 12 }} />
                  <View>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.primary }}>{selectedStaff.name}</Text>
                    <Text style={{ fontSize: 14, color: COLORS.textMuted }}>Durum: {selectedStaff.status === 'dolu' ? 'Meşgul' : 'Müsait'}</Text>
                  </View>
                </View>

                {/* For demonstration we show mocked stats & appointments */}
                <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary, marginBottom: 16 }}>
                  Bugün Tıraş Ettiği Müşteri: <Text style={{ color: COLORS.accent }}>{appointments.length > 0 ? (appointments.length % 3 + 1) : 0}</Text>
                </Text>

                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.textMuted, marginBottom: 12 }}>Günlük Randevular</Text>
                <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
                  {appointments.length > 0 ? appointments.slice(0, 3).map((appt, idx) => (
                    <View key={appt.id || idx.toString()} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.primary, width: 55 }}>{appt.time}</Text>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.primary }}>{appt.customerName}</Text>
                        <Text style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 2 }}>{appt.services?.map(s => s.name).join(', ') || 'Hizmet'}</Text>
                      </View>
                    </View>
                  )) : (
                    <Text style={{ fontSize: 14, color: COLORS.textMuted, fontStyle: 'italic', paddingVertical: 10 }}>Bugün için kayıtlı randevu bulunmuyor.</Text>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 16,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingBottom: 100,
    backgroundColor: COLORS.secondary,
  },
  bannerContainer: {
    width: '100%',
    height: 180,
    backgroundColor: COLORS.white,
    marginBottom: 24,
    position: 'relative',
  },
  bannerTapArea: {
    width: '100%',
    height: '100%',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerPlaceholderText: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  editBannerBadge: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 10,
    borderRadius: 20,
    zIndex: 10,
  },
  savingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerViewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerViewerCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 24,
    padding: 8,
    zIndex: 20,
  },
  bannerViewerImage: {
    width: '100%',
    height: '60%',
  },
  appointmentsBox: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 16,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  appointmentsList: {
    marginTop: 8,
  },
  apptCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  apptTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  apptAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  apptAvatarText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
  apptDetailsCol: {
    flex: 1,
  },
  apptCustomerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 4,
  },
  apptServiceText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  apptPriceCol: {
    paddingLeft: 12,
  },
  apptPriceText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.accent,
  },
  apptDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  apptTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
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
    backgroundColor: 'rgba(217, 119, 6, 0.1)', // Light accent color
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
  apptActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionBtnCancel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    gap: 6,
  },
  actionBtnCancelText: {
    color: '#EF4444',
    fontWeight: '700',
    fontSize: 14,
  },
  actionBtnFavorite: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    gap: 6,
  },
  actionBtnFavoriteText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  productsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  productsScroll: {
    paddingHorizontal: 24,
    gap: 16,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    gap: 16,
    justifyContent: 'space-between',
  },
  productCard: {
    width: '47%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  productImage: {
    width: '100%',
    minHeight: 140,
    aspectRatio: 1,
    backgroundColor: '#F1F5F9',
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 32,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  imagePickerBtn: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePickerText: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.primary,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  dateSelectorWrap: {
    marginTop: 20,
    marginBottom: 28,
  },
  saveBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  }
});
