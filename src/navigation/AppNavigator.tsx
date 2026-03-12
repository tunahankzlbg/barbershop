import React from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { useAuth } from '../context/AuthContext';
import { Platform, Modal, View, Text, TouchableOpacity, Image, StyleSheet, ActivityIndicator, Dimensions } from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useNavigation } from '@react-navigation/native';

import { HomeScreen } from '../screens/HomeScreen';
import { AppointmentsScreen } from '../screens/AppointmentsScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ServicesScreen } from '../screens/ServicesScreen';

const Tab = createMaterialTopTabNavigator();

export const AppNavigator = () => {
  const { role, savedAccounts, setRole } = useAuth(); // 'customer' or 'barber'
  const navigation = useNavigation<any>();

  const [switcherVisible, setSwitcherVisible] = React.useState(false);
  const [isSwitching, setIsSwitching] = React.useState(false);

  const handleAccountSwitch = async (account: any) => {
    if (!account.password) return;
    setIsSwitching(true);
    try {
      await signInWithEmailAndPassword(auth, account.email, account.password);
      // Wait a moment for context to catch up
      setTimeout(() => {
        setSwitcherVisible(false);
        setIsSwitching(false);
      }, 1000);
    } catch (err) {
      console.error(err);
      setIsSwitching(false);
      alert('Hesap değiştirilirken hata oluştu.');
    }
  };

  const currentEmail = auth.currentUser?.email?.toLowerCase();

  // To prevent the header from taking spacing, we use screenOptions
  return (
    <>
    <Tab.Navigator
      tabBarPosition="bottom"
      screenOptions={({ route }) => ({
        swipeEnabled: true,
        tabBarShowLabel: true,
        tabBarIcon: ({ focused, color }) => {
          let iconName: any = 'circle';

          // Customer Tab Icons
          if (route.name === 'Explore') iconName = 'compass';
          else if (route.name === 'CustomerAppointments') iconName = 'calendar';
          else if (route.name === 'Favorites') iconName = 'heart';
          else if (route.name === 'CustomerProfile') iconName = 'user';

          // Barber Tab Icons
          else if (route.name === 'Dashboard') iconName = 'pie-chart';
          else if (route.name === 'BarberAppointments') iconName = 'calendar';
          else if (route.name === 'Services') iconName = 'scissors';
          else if (route.name === 'BarberProfile') iconName = 'user';

          return <Feather name={iconName} size={22} color={color} />;
        },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarIndicatorStyle: {
          backgroundColor: 'transparent', // Hide default top line indicator
        },
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          height: Platform.OS === 'ios' ? 85 : 65,
          paddingBottom: Platform.OS === 'ios' ? 25 : 10,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 5,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          textTransform: 'none',
          marginTop: 2,
        },
        tabBarItemStyle: {
          padding: 0,
          height: 50,
        }
      })}
    >
      {role === 'customer' ? (
        <>
          <Tab.Screen name="Explore" component={HomeScreen} options={{ tabBarLabel: 'Keşfet' }} />
          <Tab.Screen name="CustomerAppointments" component={AppointmentsScreen} options={{ tabBarLabel: 'Randevularım' }} />
          <Tab.Screen name="Favorites" component={FavoritesScreen} options={{ tabBarLabel: 'Favoriler' }} />
          <Tab.Screen 
            name="CustomerProfile" 
            component={ProfileScreen} 
            options={{ tabBarLabel: 'Profil' }}
            listeners={{
              tabLongPress: (e) => {
                // Prevent default behavior if needed, and open modal
                setSwitcherVisible(true);
              },
            }}
          />
        </>
      ) : (
        <>
          <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: 'Dükkanım' }} />
          <Tab.Screen name="BarberAppointments" component={AppointmentsScreen} options={{ tabBarLabel: 'Randevular' }} />
          <Tab.Screen name="Services" component={ServicesScreen} options={{ tabBarLabel: 'Hizmetler' }} />
          <Tab.Screen 
            name="BarberProfile" 
            component={ProfileScreen} 
            options={{ tabBarLabel: 'Profil' }}
            listeners={{
              tabLongPress: (e) => {
                setSwitcherVisible(true);
              },
            }}
          />
        </>
      )}
    </Tab.Navigator>

    {/* Account Switcher Bottom Sheet */}
    <Modal visible={switcherVisible} transparent animationType="slide" onRequestClose={() => setSwitcherVisible(false)}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSwitcherVisible(false)}>
        <View style={styles.sheetContent} onStartShouldSetResponder={() => true}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Hesap Değiştir</Text>

          {savedAccounts.map((acc, index) => {
            const isCurrent = acc.email.toLowerCase() === currentEmail;
            return (
              <TouchableOpacity
                key={index}
                style={[styles.accountCard, isCurrent && styles.accountCardActive]}
                onPress={() => !isCurrent ? handleAccountSwitch(acc) : setSwitcherVisible(false)}
                disabled={isCurrent || isSwitching}
              >
                <Image 
                  source={{ uri: acc.avatar || (acc.role === 'customer' ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80' : 'https://images.unsplash.com/photo-1622296089863-eb7fc530daa8?w=100&q=80') }} 
                  style={styles.accountAvatar} 
                />
                <View style={styles.accountInfo}>
                  <Text style={styles.accountName}>{acc.shopName || acc.name}</Text>
                  <Text style={styles.accountEmail}>{acc.email}</Text>
                </View>
                {isCurrent && <Feather name="check-circle" size={24} color={COLORS.primary} />}
              </TouchableOpacity>
            )
          })}

          <TouchableOpacity style={styles.addAccountBtn} onPress={() => {
            setSwitcherVisible(false);
            auth.signOut(); // Triggers navigation back to RoleSelection/Auth tree
          }}>
            <View style={styles.addAccountIcon}>
              <Feather name="plus" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.addAccountText}>Yeni Hesap Ekle</Text>
          </TouchableOpacity>

        </View>
      </TouchableOpacity>
      
      {/* Switching Full Screen Loading Overlay */}
      {isSwitching && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Hesaba Geçiliyor...</Text>
        </View>
      )}
    </Modal>
    </>
  );
};

const { height } = Dimensions.get('window');

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContent: {
    backgroundColor: COLORS.secondary,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
    minHeight: height * 0.4,
  },
  sheetHandle: {
    width: 40,
    height: 5,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 24,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 24,
    textAlign: 'center',
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accountCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#F8FAFC',
  },
  accountAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 16,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 4,
  },
  accountEmail: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  addAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginTop: 8,
  },
  addAccountIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  addAccountText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  }
});
