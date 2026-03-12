import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, KeyboardAvoidingView, ScrollView, Platform, ActivityIndicator, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../theme';
import { auth, db, storage } from '../../config/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';
import { useAuth } from '../../context/AuthContext';

export const CustomerRegisterScreen = ({ navigation }: any) => {
  const { addSavedAccount } = useAuth();
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+90');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isValidPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.])[A-Za-z\d@$!%*?&.]{8,16}$/.test(password);

  const handlePickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setAvatarUri(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleRegister = async () => {
    setErrors({}); // Reset error
    let hasError = false;
    const newErrors: Record<string, string> = {};

    if (!name.trim()) { newErrors.name = 'Lütfen ad ve soyadınızı girin.'; hasError = true; }
    if (!phone.trim()) { newErrors.phone = 'Telefon numarası gerekli.'; hasError = true; }
    if (!email.trim()) { newErrors.email = 'E-posta adresi gerekli.'; hasError = true; }
    if (!password) { newErrors.password = 'Şifre gerekli.'; hasError = true; }

    if (hasError) {
      setErrors(newErrors);
      return;
    }
    if (!isValidPassword) {
      setErrors({ password: 'Lütfen güçlü bir şifre belirleyin.' });
      return;
    }
    if (password !== passwordConfirm) {
      setErrors({ confirm: 'Girdiğiniz şifreler eşleşmiyor.' });
      return;
    }
    
    setIsLoading(true);
    try {
      // 1. Create user in Firebase Auth
      const safeEmail = email.trim().toLowerCase();
      const userCredential = await createUserWithEmailAndPassword(auth, safeEmail, password);
      const user = userCredential.user;

      // 2. Avatar is already a base64 string in avatarUri, so we just pass it to the user doc

      // 3. Save user data to Firestore
      await setDoc(doc(db, 'users', safeEmail), {
        uid: user.uid,
        role: 'customer',
        name: name.trim(),
        phone: `${countryCode} ${phone.trim()}`,
        email: safeEmail,
        avatar: avatarUri || '',
        createdAt: new Date().toISOString()
      });
      
      // Save to fast-switcher storage
      await addSavedAccount({
        email: safeEmail,
        password,
        role: 'customer',
        name: name.trim(),
        avatar: avatarUri || undefined,
      });

      // AuthContext's onAuthStateChanged will automatically pick this up and navigate
    } catch (error: any) {
      const errorMsg = getFirebaseErrorMessage(error);
      setErrors({ general: errorMsg });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Text style={styles.title}>Müşteri Kaydı</Text>
          <Text style={styles.subtitle}>En iyi berberleri keşfetmek için hesabınızı oluşturun.</Text>

          {/* Photo Upload */}
          <View style={styles.photoUploadContainer}>
            <TouchableOpacity style={styles.photoPlaceholder} onPress={handlePickImage}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarPreview} />
              ) : (
                <Feather name="camera" size={32} color={COLORS.textMuted} />
              )}
              <View style={styles.plusBadge}>
                {avatarUri ? (
                  <Feather name="edit-2" size={14} color={COLORS.white} />
                ) : (
                  <Feather name="plus" size={14} color={COLORS.white} />
                )}
              </View>
            </TouchableOpacity>
            <Text style={styles.photoText}>{avatarUri ? 'Fotoğrafı Değiştir' : 'Profil Fotoğrafı Ekle'}</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Ad Soyad</Text>
              <TextInput 
                style={[styles.input, errors.name ? styles.inputError : null]} 
                placeholder="Örn: Ahmet Yılmaz"
                value={name}
                onChangeText={setName}
              />
              {errors.name && <Text style={styles.errorTextSmall}>{errors.name}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Telefon Numarası</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput 
                  style={[styles.input, { width: 70, textAlign: 'center' }]} 
                  value={countryCode}
                  onChangeText={setCountryCode}
                  keyboardType="phone-pad"
                  maxLength={5}
                />
                <TextInput 
                  style={[styles.input, { flex: 1 }, errors.phone ? styles.inputError : null]} 
                  placeholder="5XX XXX XX XX"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                  maxLength={10}
                />
              </View>
              {errors.phone && <Text style={styles.errorTextSmall}>{errors.phone}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>E-posta</Text>
              <TextInput 
                style={[styles.input, errors.email ? styles.inputError : null]} 
                placeholder="ahmet@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              {errors.email && <Text style={styles.errorTextSmall}>{errors.email}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Şifre</Text>
              <TextInput 
                style={[styles.input, errors.password ? styles.inputError : null]} 
                placeholder="Güçlü bir şifre girin"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
              {errors.password && <Text style={styles.errorTextSmall}>{errors.password}</Text>}
              <View style={styles.passwordRules}>
                <View style={styles.ruleRow}>
                  <Feather name={password.length >= 8 && password.length <= 16 ? "check-circle" : "x-circle"} size={14} color={password.length >= 8 && password.length <= 16 ? "#10B981" : "#EF4444"} />
                  <Text style={{ fontSize: 13, color: password.length >= 8 && password.length <= 16 ? "#10B981" : "#EF4444", fontWeight: password.length >= 8 && password.length <= 16 ? '600' : '500' }}>8-16 Karakter</Text>
                </View>
                <View style={styles.ruleRow}>
                  <Feather name={/[A-Z]/.test(password) ? "check-circle" : "x-circle"} size={14} color={/[A-Z]/.test(password) ? "#10B981" : "#EF4444"} />
                  <Text style={{ fontSize: 13, color: /[A-Z]/.test(password) ? "#10B981" : "#EF4444", fontWeight: /[A-Z]/.test(password) ? '600' : '500' }}>En az 1 Büyük Harf</Text>
                </View>
                <View style={styles.ruleRow}>
                  <Feather name={/\d/.test(password) ? "check-circle" : "x-circle"} size={14} color={/\d/.test(password) ? "#10B981" : "#EF4444"} />
                  <Text style={{ fontSize: 13, color: /\d/.test(password) ? "#10B981" : "#EF4444", fontWeight: /\d/.test(password) ? '600' : '500' }}>En az 1 Rakam</Text>
                </View>
                <View style={styles.ruleRow}>
                  <Feather name={/[@$!%*?&.]/.test(password) ? "check-circle" : "x-circle"} size={14} color={/[@$!%*?&.]/.test(password) ? "#10B981" : "#EF4444"} />
                  <Text style={{ fontSize: 13, color: /[@$!%*?&.]/.test(password) ? "#10B981" : "#EF4444", fontWeight: /[@$!%*?&.]/.test(password) ? '600' : '500' }}>En az 1 Sembol</Text>
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Şifre Tekrar</Text>
              <TextInput 
                style={[styles.input, (errors.confirm || (passwordConfirm.length > 0 && password !== passwordConfirm)) ? styles.inputError : null]} 
                placeholder="Şifrenizi tekrar girin"
                secureTextEntry
                value={passwordConfirm}
                onChangeText={setPasswordConfirm}
              />
              {passwordConfirm.length > 0 && password !== passwordConfirm && (
                <Text style={styles.errorTextSmall}>Şifreler birbiriyle eşleşmiyor</Text>
              )}
            </View>

            {errors.general && (
              <View style={[styles.errorContainer, { marginBottom: 0, marginTop: 8 }]}>
                <Feather name="alert-circle" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{errors.general}</Text>
              </View>
            )}

            <TouchableOpacity 
              style={[styles.registerBtn, (!name || !phone || !email || !password || !passwordConfirm || isLoading || !isValidPassword || (passwordConfirm.length > 0 && password !== passwordConfirm)) && styles.registerBtnDisabled]} 
              onPress={handleRegister}
              disabled={!name || !phone || !email || !password || !passwordConfirm || isLoading || !isValidPassword || (passwordConfirm.length > 0 && password !== passwordConfirm)}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.registerBtnText}>Hesap Oluştur</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>Zaten hesabın var mı? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login', { role: 'customer' })}>
                <Text style={styles.loginLink}>Giriş Yap</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={{height: 40}} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ... similar styles. (To be completed below) ...
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 100,},
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
    marginBottom: 32,
    lineHeight: 24,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 24,
    gap: 8,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  photoUploadContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  avatarPreview: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  plusBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.accent,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.secondary,
  },
  photoText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  form: {
    gap: 20,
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
    fontSize: 16,
    color: COLORS.primary,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorTextSmall: {
    color: '#EF4444',
    fontSize: 12,
    marginLeft: 4,
    marginTop: 2,
  },
  passwordRules: {
    marginTop: 8,
    marginLeft: 4,
    gap: 4,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  registerBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  registerBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  registerBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  loginText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  loginLink: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '700',
  }
});
