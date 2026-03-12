import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, Modal, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, ActionSheetIOS, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { ShopSettingsScreen } from './ShopSettingsScreen';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// ─────────────────────────────────────────────────────────────────────────────

export const ProfileScreen = () => {
  const { role, mockRole, setMockRole, userData, shopData, user, logout } = useAuth();
  const [showShopSettings, setShowShopSettings] = useState(false);
  const [pastAppointments, setPastAppointments] = useState<any[]>([]);

  // ─── Fetch Past/Cancelled Appointments for Customer ──────────────────────
  React.useEffect(() => {
    const fetchPastAppointments = async () => {
      if (role === 'customer' && userData?.uid) {
        try {
          const q = query(collection(db, 'appointments'), where('customerId', '==', userData.uid));
          const snap = await getDocs(q);
          const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          
          const pastData = data.filter((item: any) => item.status === 'completed' || item.status === 'cancelled');
          pastData.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
          
          setPastAppointments(pastData);
        } catch (error) {
          console.error("Geçmiş randevular çekilemedi:", error);
        }
      }
    };
    fetchPastAppointments();
  }, [role, userData]);

  // ─── Photo picker helper ──────────────────────────────────────────────────
  const pickImage = async (useCamera: boolean): Promise<string | null> => {
    const permissionResult = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.status !== 'granted') {
      Alert.alert('İzin Gerekli', `Fotoğraf ${useCamera ? 'çekmek' : 'seçmek'} için izin verilmedi.`);
      return null;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.3, base64: true })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.3, mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true });

    if (!result.canceled && result.assets[0].base64) {
      return `data:image/jpeg;base64,${result.assets[0].base64}`;
    }
    return null;
  };

  const [showPhotoModal, setShowPhotoModal] = useState(false);

  const saveAvatar = async (base64Image: string) => {
    if (!user?.email) return;
    setPersonalSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.email.toLowerCase()), { avatar: base64Image });
      if (role === 'barber') {
        const shopRef = doc(db, 'shops', user.email.toLowerCase());
        await updateDoc(shopRef, { bannerImage: base64Image });
      }
      Alert.alert('Başarılı', 'Fotoğrafınız güncellendi.');
    } catch (e) {
      console.error(e);
      Alert.alert('Hata', 'Fotoğraf kaydedilirken sorun oluştu.');
    } finally {
      setPersonalSaving(false);
    }
  };

  const handleChangePhoto = () => {
    if (!user?.email) return;
    setShowPhotoModal(true);
  };

  // ─── Personal Info modal ──────────────────────────────────────────────────
  const [showPersonalInfoModal, setShowPersonalInfoModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [personalSaving, setPersonalSaving] = useState(false);

  const openPersonalInfo = () => {
    setEditName(userData?.name || '');
    setEditPhone(userData?.phone || '');
    if (role === 'barber') {
      setEditAddress(shopData?.address || '');
    }
    setShowPersonalInfoModal(true);
  };

  const handleSavePersonalInfo = async () => {
    if (!user?.email) return;
    if (!editName.trim()) { Alert.alert('Hata', 'Lütfen adınızı girin.'); return; }
    setPersonalSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.email.toLowerCase()), {
        name: editName.trim(),
        phone: editPhone.trim(),
      });
      if (role === 'barber') {
        await updateDoc(doc(db, 'shops', user.email.toLowerCase()), {
          address: editAddress.trim(),
        });
      }
      setShowPersonalInfoModal(false);
      Alert.alert('Başarılı', 'Bilgileriniz güncellendi.');
    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'Bilgiler güncellenirken sorun oluştu.');
    } finally {
      setPersonalSaving(false);
    }
  };

  // Shop settings and staff will be handled in ShopSettingsScreen now.

  // ─────────────────────────────────────────────────────────────────────────
  // Format large numbers
  const formatNum = (n?: number) => {
    if (!n) return '0';
    if (n >= 1000) return `${(n / 1000).toFixed(1)}B`;
    return String(n);
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profil</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <TouchableOpacity onPress={handleChangePhoto} style={styles.avatarWrap} activeOpacity={0.8}>
            <Image
              source={{ uri: userData?.avatar || (role === 'customer'
                ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80'
                : 'https://images.unsplash.com/photo-1622296089863-eb7fc530daa8?w=100&q=80') }}
              style={styles.avatar}
            />
            <View style={styles.avatarEditBadge}>
              <Feather name="camera" size={12} color="#fff" />
            </View>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.profileInfo} 
            onPress={openPersonalInfo} 
            activeOpacity={0.7}
          >
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
              <Text style={styles.name}>
                {role === 'barber' && shopData?.shopName
                  ? shopData.shopName
                  : (userData?.name || 'Kullanıcı Adı')}
              </Text>
              <Feather name="edit-2" size={14} color={COLORS.primary} />
            </View>
            <Text style={styles.email}>
              {role === 'barber' && userData?.name
                ? `Sahip: ${userData.name}`
                : (userData?.email || 'E-posta')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row — dynamic from Firestore */}
        {role === 'customer' ? (
          <>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{userData?.visits ?? 0}</Text>
                <Text style={styles.statLabel}>Ziyaret</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{userData?.reviewCount ?? 0}</Text>
                <Text style={styles.statLabel}>Yorum</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{userData?.favorites ?? 0}</Text>
                <Text style={styles.statLabel}>Favori</Text>
              </View>
            </View>

            {/* Past Haircuts Gallery */}
            <View style={styles.gallerySection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Geçmiş Kesimlerim</Text>
                <TouchableOpacity><Text style={styles.seeAllText}>Tümünü Gör</Text></TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryScroll}>
                {pastAppointments.length > 0 ? (
                  pastAppointments.map((haircut) => (
                    <View key={haircut.id} style={styles.galleryItem}>
                      <Image 
                        source={{ uri: haircut.shopImage || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=400&q=80' }} 
                        style={styles.galleryImage} 
                      />
                      <View style={styles.galleryDateOverlay}>
                        {haircut.status === 'cancelled' && (
                           <Text style={[styles.galleryStyleText, {color: '#EF4444', marginBottom: 2}]} numberOfLines={1}>İptal Edildi</Text>
                        )}
                        <Text style={styles.galleryStyleText} numberOfLines={1}>
                          {haircut.services?.[0]?.name || 'Hizmet'} {haircut.services?.length > 1 ? `+${haircut.services.length-1}` : ''}
                        </Text>
                        <Text style={styles.galleryShopText} numberOfLines={1}>{haircut.shopName}</Text>
                        <Text style={styles.galleryDateText}>{haircut.date}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={{color: COLORS.textMuted, marginHorizontal: 24, marginTop: 10, fontSize: 13}}>Henüz geçmiş randevunuz bulunmuyor.</Text>
                )}
              </ScrollView>
            </View>
          </>
        ) : (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{shopData?.rating?.toFixed(1) ?? '—'}</Text>
              <Text style={styles.statLabel}>Puan</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{shopData?.reviewCount ?? 0}</Text>
              <Text style={styles.statLabel}>Yorum</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{formatNum(shopData?.views)}</Text>
              <Text style={styles.statLabel}>Görüntülenme</Text>
            </View>
          </View>
        )}

        {role === 'barber' && mockRole === 'owner' && (
          <TouchableOpacity 
            style={[styles.statsRow, { marginTop: -16, marginBottom: 32 }]}
            activeOpacity={0.8}
          >
            <View style={[styles.statBox, { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, alignItems: 'center' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                 <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.accent + '20', justifyContent: 'center', alignItems: 'center' }}>
                   <Feather name="dollar-sign" size={22} color={COLORS.accent} />
                 </View>
                 <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.primary }}>Kazancım</Text>
              </View>
              <Feather name="chevron-right" size={22} color={COLORS.textMuted} />
            </View>
          </TouchableOpacity>
        )}

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Hesap Ayarları</Text>

          {role === 'customer' && (
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconBox}>
                <Feather name="credit-card" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Ödeme Yöntemleri</Text>
              <Feather name="chevron-right" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}

          {role === 'barber' && (
            <>
              {/* Development Mock Toggle */}
              <View style={[styles.menuItem, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD', borderWidth: 1 }]}>
                <View style={[styles.menuIconBox, { backgroundColor: COLORS.primary }]}>
                  <Feather name="shield" size={20} color={COLORS.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuItemText}>Görünüm Modu (Test)</Text>
                  <Text style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 2 }}>
                    Şu an: {mockRole === 'owner' ? 'Patron' : 'Çalışan'}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setMockRole(mockRole === 'owner' ? 'employee' : 'owner')}
                  style={{ backgroundColor: COLORS.secondary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.primary }}>Değiştir</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.menuItem} onPress={() => setShowShopSettings(true)}>
                <View style={styles.menuIconBox}>
                  <Feather name="settings" size={20} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuItemText}>Dükkan Ayarları</Text>
                  <Text style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 2 }}>
                    Çalışma saatleri, adres, hizmetler ve çalışanlar
                  </Text>
                </View>
                <Feather name="chevron-right" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity style={styles.menuItem}>
            <View style={styles.menuIconBox}>
              <Feather name="bell" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.menuItemText}>Bildirim Tercihleri</Text>
            <Feather name="chevron-right" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Feather name="log-out" size={20} color="#EF4444" />
            <Text style={styles.logoutText}>Çıkış Yap</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ─────── Shop Settings Modal ──────── */}
      <Modal visible={showShopSettings} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowShopSettings(false)}>
        <ShopSettingsScreen onClose={() => setShowShopSettings(false)} />
      </Modal>

      {/* ─────── Personal Info Modal ──────── */}
      <Modal visible={showPersonalInfoModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowPersonalInfoModal(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.secondary }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <View style={styles.sheetHeader}>
              <TouchableOpacity onPress={() => setShowPersonalInfoModal(false)} style={styles.closeBtn}>
                <Feather name="x" size={22} color={COLORS.primary} />
              </TouchableOpacity>
              <Text style={styles.sheetTitle}>Kişisel Bilgiler</Text>
              <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.sheetContent}>
              {/* Avatar section inside modal */}
              <View style={{ alignItems: 'center', marginBottom: 32 }}>
                <TouchableOpacity onPress={handleChangePhoto} activeOpacity={0.8} style={styles.bigAvatarWrap}>
                  <Image
                    source={{ uri: userData?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80' }}
                    style={styles.bigAvatar}
                  />
                  {personalSaving ? (
                    <View style={styles.bigAvatarOverlay}>
                      <ActivityIndicator color="#fff" />
                    </View>
                  ) : (
                    <View style={styles.bigAvatarOverlay}>
                      <Feather name="camera" size={22} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
                <Text style={{ color: COLORS.textMuted, marginTop: 10, fontWeight: '500' }}>Fotoğrafı değiştirmek için dokun</Text>
              </View>

              <View style={[styles.inputGroup, { marginBottom: 16 }]}>
                <Text style={styles.label}>Ad Soyad</Text>
                <TextInput
                  style={styles.input}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Örn: Ahmet Yılmaz"
                />
              </View>

              <View style={[styles.inputGroup, { marginBottom: 16 }]}>
                <Text style={styles.label}>E-posta</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: '#F1F5F9', color: COLORS.textMuted }]}
                  value={userData?.email || ''}
                  editable={false}
                />
              </View>

              <View style={[styles.inputGroup, { marginBottom: 32 }]}>
                <Text style={styles.label}>Telefon Numarası</Text>
                <TextInput
                  style={styles.input}
                  value={editPhone}
                  onChangeText={setEditPhone}
                  placeholder="Örn: +90 555 123 4567"
                  keyboardType="phone-pad"
                />
              </View>

              {role === 'barber' && (
                <View style={[styles.inputGroup, { marginBottom: 32 }]}>
                  <Text style={styles.label}>Dükkan Adresi</Text>
                  <TextInput
                    style={[styles.input, { height: 80, paddingTop: 12, textAlignVertical: 'top' }]}
                    value={editAddress}
                    onChangeText={setEditAddress}
                    placeholder="Dükkanınızın açık adresi"
                    multiline
                  />
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, personalSaving && { backgroundColor: COLORS.border }]}
                onPress={handleSavePersonalInfo}
                disabled={personalSaving}
              >
                {personalSaving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveBtnText}>Değişiklikleri Kaydet</Text>}
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* ─────── Photo Picker Bottom Sheet ──────── */}
      <Modal visible={showPhotoModal} transparent={true} animationType="fade" onRequestClose={() => setShowPhotoModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setShowPhotoModal(false)} />
          <View style={styles.bottomSheet}>
            <View style={styles.bottomSheetHandle} />
            <Text style={styles.bottomSheetTitle}>Fotoğraf Seç</Text>
            
            <TouchableOpacity style={styles.sheetBtn} onPress={async () => { setShowPhotoModal(false); const base64Str = await pickImage(true); if(base64Str) await saveAvatar(base64Str); }}>
              <View style={[styles.sheetBtnIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Feather name="camera" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.sheetBtnText}>Kamerayı Aç (Fotoğraf Çek)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetBtn} onPress={async () => { setShowPhotoModal(false); const base64Str = await pickImage(false); if(base64Str) await saveAvatar(base64Str); }}>
              <View style={[styles.sheetBtnIconWrap, { backgroundColor: COLORS.accent + '15' }]}>
                <Feather name="image" size={20} color={COLORS.accent} />
              </View>
              <Text style={styles.sheetBtnText}>Galeriden Seç</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
  content: { 
    padding: 24,
    paddingBottom: 100,
  },

  // Profile card
  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.white, padding: 20, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 24,
  },
  avatarWrap: { position: 'relative', marginRight: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarEditBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: COLORS.primary, width: 22, height: 22,
    borderRadius: 11, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  profileInfo: { flex: 1 },
  name: { fontSize: 18, fontWeight: '700', color: COLORS.primary, marginBottom: 4 },
  email: { fontSize: 14, color: COLORS.textMuted },
  editBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center',
  },

  // Stats
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 32 },
  statBox: {
    flex: 1, backgroundColor: COLORS.white, padding: 16, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', marginHorizontal: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02, shadowRadius: 4, elevation: 1,
  },
  statValue: { fontSize: 20, fontWeight: '800', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 12, color: COLORS.textMuted },

  // Gallery
  gallerySection: { marginBottom: 32 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  seeAllText: { fontSize: 14, color: COLORS.accent, fontWeight: '600' },
  galleryScroll: { paddingBottom: 8 },
  galleryItem: { width: 160, height: 200, borderRadius: 20, overflow: 'hidden', marginRight: 16 },
  galleryImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  galleryDateOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.55)', padding: 10,
  },
  galleryStyleText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  galleryShopText: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 1 },
  galleryDateText: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  // Menu
  menuSection: { gap: 12 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    padding: 16, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  menuIconBox: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  menuItemText: { flex: 1, fontSize: 16, fontWeight: '600', color: COLORS.primary },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FEF2F2', padding: 16, borderRadius: 16,
    borderWidth: 1, borderColor: '#FECACA', gap: 12, marginTop: 8,
  },
  logoutText: { fontSize: 16, fontWeight: '700', color: '#EF4444' },

  // Modals (edit shop + address)
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', padding: 24,
  },
  modalContent: { backgroundColor: COLORS.secondary, borderRadius: 24, padding: 24 },
  modalHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalHeaderTitle: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },

  // Personal Info sheet
  sheetHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  sheetContent: { padding: 24 },
  bigAvatarWrap: { position: 'relative', width: 110, height: 110 },
  bigAvatar: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: COLORS.border },
  bigAvatarOverlay: {
    position: 'absolute', inset: 0, width: 110, height: 110, borderRadius: 55,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center',
  },

  // Shared form elements
  inputGroup: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  input: {
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: COLORS.primary,
  },
  saveBtn: {
    backgroundColor: COLORS.primary, paddingVertical: 16,
    borderRadius: 16, alignItems: 'center',
  },
  saveBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },

  // Bottom Sheet
  bottomSheet: {
    backgroundColor: COLORS.white,
    marginTop: 'auto',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  bottomSheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  bottomSheetTitle: {
    fontSize: 20, fontWeight: '800', color: COLORS.primary,
    marginBottom: 20,
  },
  sheetBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 16,
  },
  sheetBtnIconWrap: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 14,
  },
  sheetBtnText: {
    fontSize: 16, fontWeight: '600', color: COLORS.primary,
  }
});
