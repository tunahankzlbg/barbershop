import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../../theme';
import { auth, db } from '../../config/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';
import { useAuth } from '../../context/AuthContext';

export const LoginScreen = ({ route, navigation }: any) => {
  const { role } = route.params || {};
  const { addSavedAccount } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{email?: string, password?: string, general?: string}>({});

  const handleLogin = async () => {
    setErrors({}); // Reset error
    
    let hasError = false;
    const newErrors: {email?: string, password?: string, general?: string} = {};
    if (!email.trim()) { newErrors.email = 'Lütfen e-posta adresinizi girin.'; hasError = true; }
    if (!password) { newErrors.password = 'Lütfen şifrenizi girin.'; hasError = true; }
    
    if (hasError) {
      setErrors(newErrors);
      return;
    }
    
    setIsLoading(true);
    try {
      if (role) {
        const userDocRef = doc(db, 'users', email.trim().toLowerCase());
        const userDocSnap = await getDoc(userDocRef);
        
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          if (userData.role !== role) {
            const roleText = role === 'customer' ? 'Müşteri' : 'Berber';
            setErrors({ general: `Bu e-posta adresi bir ${roleText} hesabına ait değil. Lütfen doğru giriş ekranını kullanın.` });
            setIsLoading(false);
            return;
          }
        } else {
          setErrors({ general: 'Kullanıcı hesabı bulunamadı.' });
          setIsLoading(false);
          return;
        }
      }

      await signInWithEmailAndPassword(auth, email.trim(), password);
      
      // Save for fast account switcher
      await addSavedAccount({
        email: email.trim(),
        password, // we store password for transparent fast-switching
        role: role,
        name: 'Hesap', // Real name/avatar synced later on context load
      });

      // AuthContext detects login and automatically navigates via RootNavigator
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

        <View style={styles.content}>
          <Text style={styles.title}>Tekrar Hoş Geldin</Text>
          <Text style={styles.subtitle}>Randevularını ve dükkanını yönetmek için giriş yap.</Text>

          <View style={styles.formContainer}>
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
                placeholder="Şifreniz"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
              {errors.password && <Text style={styles.errorTextSmall}>{errors.password}</Text>}
            </View>

            <TouchableOpacity style={styles.forgotPassword}>
              <Text style={styles.forgotPasswordText}>Şifremi unuttum</Text>
            </TouchableOpacity>

            {errors.general && (
              <View style={[styles.errorContainer, { marginBottom: 0 }]}>
                <Feather name="alert-circle" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{errors.general}</Text>
              </View>
            )}

            <TouchableOpacity 
              style={[styles.loginBtn, (!email || !password || isLoading) && styles.loginBtnDisabled]} 
              onPress={handleLogin}
              disabled={!email || !password || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.loginBtnText}>Giriş Yap</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    paddingVertical: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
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
    marginBottom: 24,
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
  formContainer: {
    gap: 16,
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
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  forgotPasswordText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  loginBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  loginBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  }
});
