// Placeholder Service to act as an API
import * as Location from 'expo-location';
import { ShopData } from '../components/ShopCard';

export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  return R * c;
};

import { db } from '../config/firebase';
import { collection, getDocs, query } from 'firebase/firestore';

// Gerçek veriler Firestore'dan çekiliyor. Koordinat eksikse rastgele atanır (Demo amaçlı)

export const getNearbyBarbers = async (userLocation: Location.LocationObject | null): Promise<ShopData[]> => {
  try {
    const shopsRef = collection(db, 'shops');
    const snap = await getDocs(shopsRef);
    
    // Parse Real Shops
    let realShops = snap.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        email: doc.id,
        name: data.shopName || data.name || 'İsimsiz Berber',
        location: data.address || 'Adres Belirtilmemiş',
        rating: data.rating ? parseFloat(data.rating) : parseFloat((Math.random() * (5 - 4) + 4).toFixed(1)),
        reviews: data.reviews || Math.floor(Math.random() * 200) + 10,
        coords: data.coords || { lat: 40.98 + (Math.random() * 0.1), lon: 29.02 + (Math.random() * 0.1) },
        image: data.image || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=500&q=80',
        isOpen: data.isOpen !== false, // Default to true if missing
        workingHours: data.workingHours || '09:00 - 20:00',
      };
    });

    if (!userLocation) {
      // Return random distances
      return realShops.map(shop => ({
        ...shop,
        distance: (Math.random() * (10 - 1) + 1).toFixed(1) + ' km'
      }));
    }

    const { latitude, longitude } = userLocation.coords;

    // Calculate real distances
    const calculatedShops = realShops.map(shop => {
      const distKm = calculateDistance(latitude, longitude, shop.coords.lat, shop.coords.lon);
      return {
        ...shop,
        distance: distKm.toFixed(1) + ' km',
        rawDistance: distKm
      };
    });

    // Sort by proximity
    calculatedShops.sort((a, b) => a.rawDistance - b.rawDistance);
    
    return calculatedShops;

  } catch (error) {
    console.error("Error fetching shops:", error);
    return [];
  }
};
