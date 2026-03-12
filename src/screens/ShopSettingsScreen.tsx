import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { db } from '../config/firebase';
import { collection, doc, updateDoc, getDocs } from 'firebase/firestore';
import { ManageStaffScreen } from './ManageStaffScreen';

interface ShopSettingsScreenProps {
  onClose: () => void;
}

export const ShopSettingsScreen = ({ onClose }: ShopSettingsScreenProps) => {
  const { user, shopData, mockRole } = useAuth();
  
  // States for Shop Address & Hours
  const [address, setAddress] = useState(shopData?.address || '');
  const [workingHours, setWorkingHours] = useState(shopData?.workingHours || '10:00 - 20:00');
  const [isSavingDetails, setIsSavingDetails] = useState(false);

  // States for Staff
  const [showStaffModal, setShowStaffModal] = useState(false);

  // States for inventory toggles
  const [services, setServices] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, [user]);

  const fetchInventory = async () => {
    if (!user?.email) return;
    setIsLoadingItems(true);
    try {
      const safeEmail = user.email.toLowerCase();
      // Fetch services
      const sRef = collection(db, 'shops', safeEmail, 'services');
      const sSnap = await getDocs(sRef);
      setServices(sSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      // Fetch products
      const pRef = collection(db, 'shops', safeEmail, 'products');
      const pSnap = await getDocs(pRef);
      setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.warn(e);
    } finally {
      setIsLoadingItems(false);
    }
  };

  const handleSaveDetails = async () => {
    if (!user?.email) return;
    if (!address.trim() || !workingHours.trim()) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
      return;
    }
    setIsSavingDetails(true);
    try {
      const safeEmail = user.email.toLowerCase();
      await updateDoc(doc(db, 'shops', safeEmail), {
        address: address.trim(),
        workingHours: workingHours.trim(),
      });
      Alert.alert('Başarılı', 'Dükkan detayları güncellendi.');
    } catch (e) {
      console.error(e);
      Alert.alert('Hata', 'Güncelleme başarısız oldu.');
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleToggleItemStatus = async (type: 'services' | 'products', id: string, currentStatus: boolean | undefined) => {
    if (!user?.email) return;
    const newStatus = currentStatus === false ? true : false; // Default is true if undefined

    // Optimistic UI updates
    if (type === 'services') {
      setServices(prev => prev.map(s => s.id === id ? { ...s, isActive: newStatus } : s));
    } else {
      setProducts(prev => prev.map(p => p.id === id ? { ...p, isActive: newStatus } : p));
    }

    try {
      const safeEmail = user.email.toLowerCase();
      const itemRef = doc(db, 'shops', safeEmail, type, id);
      await updateDoc(itemRef, { isActive: newStatus });
    } catch (e) {
      console.warn(e);
      // Revert on failure
      if (type === 'services') {
        setServices(prev => prev.map(s => s.id === id ? { ...s, isActive: !newStatus } : s));
      } else {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, isActive: !newStatus } : p));
      }
      Alert.alert('Hata', 'Durum değiştirilemedi.');
    }
  };

  const handleToggleAllProducts = async (newStatus: boolean) => {
    if (!user?.email || products.length === 0) return;
    setIsLoadingItems(true);
    
    // Optimistic Update
    setProducts(prev => prev.map(p => ({ ...p, isActive: newStatus })));

    try {
      const safeEmail = user.email.toLowerCase();
      // Update each product sequentially or in parallel
      await Promise.all(products.map(p => 
        updateDoc(doc(db, 'shops', safeEmail, 'products', p.id), { isActive: newStatus })
      ));
    } catch (e) {
      console.warn(e);
      Alert.alert('Hata', 'Tüm ürünlerin durumu değiştirilemedi.');
      // Keep optimistic update but ideally should revert or re-fetch.
    } finally {
      setIsLoadingItems(false);
    }
  };

  const areAllProductsActive = products.length > 0 && products.every(p => p.isActive !== false);

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.white }]}>
      <StatusBar style="dark" backgroundColor={COLORS.white} translucent={false} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Feather name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dükkan Ayarları</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* 1. Shop Details (Address & Hours) */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Temel Bilgiler</Text>
          
          <Text style={styles.label}>Çalışma Saatleri <Text style={styles.labelMuted}>(Örn: 10:00 - 20:30)</Text></Text>
          <TextInput 
            style={styles.input}
            value={workingHours}
            onChangeText={setWorkingHours}
            placeholder="Müşterilerinizin göreceği çalışma saati"
          />

          <Text style={[styles.label, { marginTop: 16 }]}>Dükkan Adresi</Text>
          <TextInput 
            style={[styles.input, { height: 80, paddingTop: 12 }]}
            value={address}
            onChangeText={setAddress}
            placeholder="Açık adres"
            multiline
          />

          <TouchableOpacity 
            style={[styles.saveBtn, isSavingDetails && styles.saveBtnDisabled]}
            disabled={isSavingDetails}
            onPress={handleSaveDetails}
          >
            {isSavingDetails ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveBtnText}>Bilgileri Kaydet</Text>}
          </TouchableOpacity>
        </View>

        {/* 2. Staff Management */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Ekip & Kadro</Text>
          <Text style={{fontSize: 13, color: COLORS.textMuted, marginBottom: 16}}>Dükkanınızdaki çalışanları ekleyin, çıkarın veya yönetin.</Text>
          <TouchableOpacity style={styles.manageStaffBtn} onPress={() => setShowStaffModal(true)}>
            <Feather name="users" size={20} color={COLORS.primary} />
            <Text style={styles.manageStaffBtnText}>Çalışanları Yönet</Text>
            <Feather name="chevron-right" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        {/* 3. Items Toggles */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Hizmet ve Ürün Durumları</Text>
          <Text style={{fontSize: 13, color: COLORS.textMuted, marginBottom: 16}}>Müşterilere görünmesini veya satın alınmasını istemediğiniz öğeleri kapatabilirsiniz.</Text>
          
          {isLoadingItems ? (
             <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
          ) : (
            <>
              {/* Services */}
              <Text style={styles.subTitle}>Hizmetler</Text>
              {services.map(s => (
                <View key={s.id} style={styles.toggleRow}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.itemName} numberOfLines={1}>{s.name || s.title}</Text>
                    <Text style={styles.itemPrice}>₺{s.price}</Text>
                  </View>
                  <Switch 
                    value={s.isActive !== false} 
                    onValueChange={() => handleToggleItemStatus('services', s.id, s.isActive)}
                    trackColor={{ false: COLORS.border, true: COLORS.primary }}
                    thumbColor={COLORS.white}
                    disabled={mockRole === 'employee'}
                  />
                </View>
              ))}
              {services.length === 0 && <Text style={styles.emptyText}>Henüz hizmet eklenmemiş.</Text>}

              {/* Products */}
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24}}>
                <Text style={styles.subTitle}>Ürünler</Text>
                {(products.length > 0 && mockRole === 'owner') && (
                  <TouchableOpacity 
                    onPress={() => handleToggleAllProducts(!areAllProductsActive)}
                    style={{backgroundColor: COLORS.secondary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border}}
                  >
                    <Text style={{fontSize: 12, fontWeight: '600', color: COLORS.primary}}>
                      {areAllProductsActive ? 'Hepsini Kapat' : 'Hepsini Aç'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              {products.map(p => (
                <View key={p.id} style={styles.toggleRow}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.itemName} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.itemPrice}>₺{p.price}</Text>
                  </View>
                  <Switch 
                    value={p.isActive !== false} 
                    onValueChange={() => handleToggleItemStatus('products', p.id, p.isActive)}
                    trackColor={{ false: COLORS.border, true: COLORS.primary }}
                    thumbColor={COLORS.white}
                    disabled={mockRole === 'employee'}
                  />
                </View>
              ))}
              {products.length === 0 && <Text style={styles.emptyText}>Henüz ürün eklenmemiş.</Text>}
            </>
          )}

        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Staff Modal */}
      <Modal visible={showStaffModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowStaffModal(false)}>
        <ManageStaffScreen onClose={() => setShowStaffModal(false)} />
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  content: { padding: 24, paddingBottom: 100 },
  
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.primary, marginBottom: 12 },
  subTitle: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginBottom: 8, marginTop: 8 },
  
  label: { fontSize: 13, fontWeight: '600', color: COLORS.primary, marginBottom: 8, marginLeft: 4 },
  labelMuted: { color: COLORS.textMuted, fontWeight: '400' },
  input: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    fontSize: 15,
    color: COLORS.primary,
  },
  
  saveBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  
  manageStaffBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  manageStaffBtnText: { flex: 1, marginLeft: 12, fontSize: 15, fontWeight: '600', color: COLORS.primary },
  
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemName: { fontSize: 15, fontWeight: '600', color: COLORS.primary, marginBottom: 2 },
  itemPrice: { fontSize: 13, color: COLORS.accent, fontWeight: '700' },
  emptyText: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic', marginTop: 8 },
});
