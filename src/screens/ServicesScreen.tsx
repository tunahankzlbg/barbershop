import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Switch, Modal, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, ScrollView, ActionSheetIOS } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { db } from '../config/firebase';
import { collection, query, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const PREDEFINED_SERVICES = [
  'Saç Kesimi',
  'Sakal Tıraşı',
  'Saç & Sakal Tıraşı',
  'Çocuk Tıraşı',
  'Ense Temizleme',
  'Cilt Bakımı',
  'Yüz Maskesi',
  'Ağda',
  'Keratin Bakım',
  'Renklendirme / Boya',
  'Perma'
];

export interface ServiceItem {
  id: string;
  name: string;
  duration: number; // in mins
  price: number;
  active: boolean;
}

export const ServicesScreen = () => {
  const { user, mockRole, userData } = useAuth();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // New state for dropdown
  const [showServicePicker, setShowServicePicker] = useState(false);

  const safeEmail = userData?.email?.toLowerCase() || '';

  const fetchServices = async () => {
    if (!safeEmail) return;
    try {
      const servicesRef = collection(db, 'shops', safeEmail, 'services');
      const snap = await getDocs(servicesRef);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as ServiceItem));
      // Sort to show active first, then alphabetically
      data.sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
      setServices(data);
    } catch (err) {
      console.warn("Error fetching services:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [safeEmail]);

  const toggleSwitch = async (id: string, currentStatus: boolean) => {
    // Optimistic UI update
    setServices(prev => prev.map(item => item.id === id ? { ...item, active: !currentStatus } : item));
    try {
      const serviceRef = doc(db, 'shops', safeEmail, 'services', id);
      await updateDoc(serviceRef, { active: !currentStatus });
    } catch (e) {
      console.warn('Failed to toggle active status', e);
      // Revert if failed
      setServices(prev => prev.map(item => item.id === id ? { ...item, active: currentStatus } : item));
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setEditName('');
    setEditDuration('30');
    setEditPrice('');
    setShowModal(true);
  };

  const openEditModal = (item: ServiceItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditDuration(item.duration.toString());
    setEditPrice(item.price.toString());
    setShowModal(true);
  };

  const handleOpenPicker = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['İptal', ...PREDEFINED_SERVICES],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) return;
          setEditName(PREDEFINED_SERVICES[buttonIndex - 1]);
        }
      );
    } else {
      setShowServicePicker(true);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert("Emin Misin?", "Bu hizmeti silmek istediğine emin misin?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: async () => {
          try {
            await deleteDoc(doc(db, 'shops', safeEmail, 'services', id));
            setServices(prev => prev.filter(s => s.id !== id));
          } catch(e) { Alert.alert('Hata', 'Silinemedi'); }
      }}
    ]);
  };

  const handleSave = async () => {
    if (!editName.trim() || !editDuration || !editPrice) {
      Alert.alert('Eksik Bilgi', 'Lütfen tüm alanları doldurun.');
      return;
    }
    
    setIsSaving(true);
    try {
      const targetId = editingId || Date.now().toString();
      const serviceRef = doc(db, 'shops', safeEmail, 'services', targetId);
      
      const payload: ServiceItem = {
        id: targetId,
        name: editName.trim(),
        duration: parseInt(editDuration, 10),
        price: parseFloat(editPrice),
        active: editingId ? (services.find(s=>s.id === editingId)?.active ?? true) : true
      };

      await setDoc(serviceRef, payload);
      setShowModal(false);
      fetchServices();
    } catch (e) {
      Alert.alert('Hata', 'Kaydedilemedi');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Hizmetlerim</Text>
        {mockRole === 'owner' && (
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Feather name="plus" size={20} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : services.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="scissors" size={48} color={COLORS.border} />
          <Text style={styles.emptyTitle}>Henüz Hizmet Eklenmemiş</Text>
          <Text style={styles.emptySubtitle}>Eklediğin hizmetler müşterilerin tarafından görüntülenebilir ve rezerve edilebilir.</Text>
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.serviceItem, !item.active && { opacity: 0.6 }]}>
              <View style={styles.serviceInfo}>
                <Text style={styles.serviceName}>{item.name}</Text>
                <Text style={styles.serviceDetails}>{item.duration} dk • ₺{item.price}</Text>
              </View>
              {mockRole === 'owner' && (
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.editIcon} onPress={() => openEditModal(item)}>
                    <Feather name="edit-2" size={16} color={COLORS.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.editIcon} onPress={() => handleDelete(item.id)}>
                    <Feather name="trash-2" size={16} color="#EF4444" />
                  </TouchableOpacity>
                  <Switch
                    trackColor={{ false: COLORS.border, true: COLORS.accent }}
                    thumbColor={COLORS.white}
                    ios_backgroundColor="#E2E8F0"
                    onValueChange={() => toggleSwitch(item.id, item.active)}
                    value={item.active}
                  />
                </View>
              )}
            </View>
          )}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>{editingId ? 'Hizmeti Düzenle' : 'Yeni Hizmet Ekle'}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)} style={styles.closeBtn}>
                <Feather name="x" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Hizmet Adı</Text>
              <TouchableOpacity 
                style={[styles.input, { justifyContent: 'center' }]} 
                onPress={handleOpenPicker}
              >
                <Text style={{ color: editName ? COLORS.primary : COLORS.textMuted }}>
                  {editName || 'Hizmet Seçiniz...'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Süre (Dk)</Text>
                <TextInput 
                  style={styles.input}
                  value={editDuration}
                  onChangeText={setEditDuration}
                  placeholder="30"
                  keyboardType="number-pad"
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Fiyat (₺)</Text>
                <TextInput 
                  style={styles.input}
                  value={editPrice}
                  onChangeText={setEditPrice}
                  placeholder="250"
                  keyboardType="numeric"
                />
              </View>
            </View>
            
            <TouchableOpacity 
              style={[styles.saveBtn, isSaving && { backgroundColor: COLORS.border }]}
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveBtnText}>Kaydet</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Service Picker Modal */}
      <Modal visible={showServicePicker} animationType="fade" transparent onRequestClose={() => setShowServicePicker(false)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }} activeOpacity={1} onPress={() => setShowServicePicker(false)}>
          <View style={{ backgroundColor: COLORS.white, borderRadius: 24, padding: 24, maxHeight: '80%' }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.primary, marginBottom: 16 }}>Hizmet Seçiniz</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {PREDEFINED_SERVICES.map((name, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border }}
                  onPress={() => {
                    setEditName(name);
                    setShowServicePicker(false);
                  }}
                >
                  <Text style={{ fontSize: 16, color: COLORS.primary, fontWeight: '500' }}>{name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 24,
    gap: 16,
    paddingBottom: 100,},
  serviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  serviceDetails: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  editIcon: {
    padding: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: COLORS.secondary,
    borderRadius: 24,
    padding: 24,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: COLORS.primary,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    minHeight: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  }
});
