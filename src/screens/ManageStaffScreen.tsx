import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, TextInput, Modal, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { db } from '../config/firebase';
import { collection, doc, setDoc, deleteDoc, getDocs } from 'firebase/firestore';

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
}

export const ManageStaffScreen = ({ onClose }: { onClose: () => void }) => {
  const { userData } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const safeEmail = userData?.email?.toLowerCase() || '';

  const fetchStaff = async () => {
    if (!safeEmail) return;
    try {
      const staffRef = collection(db, 'shops', safeEmail, 'staff');
      const snap = await getDocs(staffRef);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as StaffMember));
      setStaff(data);
    } catch (err) {
      console.warn("Error fetching staff:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, [safeEmail]);

  const handleAddStaff = async () => {
    if (!newName.trim() || !newRole.trim()) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    setIsSaving(true);
    try {
      const newId = Date.now().toString();
      const payload: StaffMember = {
        id: newId,
        name: newName.trim(),
        role: newRole.trim(),
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80' // default placeholder
      };
      const staffDocRef = doc(db, 'shops', safeEmail, 'staff', newId);
      await setDoc(staffDocRef, payload);
      
      setStaff(prev => [...prev, payload]);
      setNewName('');
      setNewRole('');
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Hata', 'Personel eklenemedi');
    } finally {
      setIsSaving(false);
    }
  };

  const removeStaff = (id: string) => {
    Alert.alert("Emin Misin?", "Bu çalışanı silmek istediğine emin misin?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: async () => {
          try {
            await deleteDoc(doc(db, 'shops', safeEmail, 'staff', id));
            setStaff(prev => prev.filter(s => s.id !== id));
          } catch(e) { Alert.alert('Hata', 'Personel silinemedi'); }
      }}
    ]);
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.white }]}>
      <StatusBar style="dark" backgroundColor={COLORS.white} translucent={false} />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}><Feather name="arrow-left" size={24} color={COLORS.primary} /></TouchableOpacity>
        <Text style={styles.headerTitle}>Çalışanları Yönet</Text>
        <View style={{ width: 44 }} />
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : staff.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Feather name="users" size={48} color={COLORS.border} />
          <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.primary, marginTop: 16 }}>Çalışan Eklenmedi</Text>
          <Text style={{ fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginTop: 8 }}>Müşterilerin randevu alabilmesi için çalışan eklemelisin.</Text>
        </View>
      ) : (
        <FlatList
          data={staff}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.staffCard}>
               <Image source={{ uri: item.avatar }} style={styles.staffAvatar} />
               <View style={styles.staffInfo}>
                 <Text style={styles.staffName}>{item.name}</Text>
                 <Text style={styles.staffRole}>{item.role}</Text>
               </View>
               <TouchableOpacity style={styles.deleteBtn} onPress={() => removeStaff(item.id)}>
                 <Feather name="trash-2" size={20} color="#EF4444" />
               </TouchableOpacity>
            </View>
          )}
        />
      )}

      <View style={styles.footerBar}>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Feather name="plus" size={20} color={COLORS.white} />
          <Text style={styles.addBtnText}>Yeni Çalışan Ekle</Text>
        </TouchableOpacity>
      </View>

      {/* Add Staff Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Çalışan</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Ad Soyad</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Örn: Ahmet Yılmaz"
                value={newName}
                onChangeText={setNewName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Unvan / Rol</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Örn: Uzman Kuaför"
                value={newRole}
                onChangeText={setNewRole}
              />
            </View>

            <TouchableOpacity 
              style={[styles.saveBtn, isSaving && { backgroundColor: COLORS.border }]} 
              onPress={handleAddStaff}
              disabled={isSaving}
            >
              {isSaving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveBtnText}>Kaydet</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  listContent: {
    padding: 24,
    gap: 16,
    paddingBottom: 100,
    backgroundColor: COLORS.secondary,
  },
  staffCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  staffAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 16,
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 4,
  },
  staffRole: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  deleteBtn: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
  },
  footerBar: {
    padding: 24,
    paddingBottom: 40,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 48,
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
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  saveBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  }
});
