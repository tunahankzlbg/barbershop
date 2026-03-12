export const getFirebaseErrorMessage = (error: any): string => {
  const code = error.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi zaten başka bir hesap tarafından kullanılıyor.';
    case 'auth/invalid-email':
      return 'Geçersiz bir e-posta adresi girdiniz.';
    case 'auth/operation-not-allowed':
      return 'E-posta ve şifre ile giriş Firebase konsolunda etkinleştirilmemiş! Lütfen Firebase Console -> Authentication -> Sign-in method kısmından Email/Password açın.';
    case 'auth/weak-password':
      return 'Şifreniz çok zayıf. Lütfen en az 6 karakterli daha güçlü bir şifre seçin.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-posta veya şifre hatalı.';
    case 'permission-denied':
      return 'Veritabanı erişimi reddedildi. Firebase Console üzerinden Firestore Rules (Kurallar) kısmını okuma/yazma izni verecek şekilde güncelleyin.';
    default:
      return error.message || 'Bilinmeyen bir hata oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin.';
  }
};
