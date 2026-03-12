import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, Dimensions, TouchableOpacity, Image, FlatList, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../../theme';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Tarzını Yeniden Tanımla',
    description: 'Şehrindeki en iyi berberleri keşfet, randevunu saniyeler içinde oluştur ve tarzına değer kat.',
    image: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&q=80',
  },
  {
    id: '2',
    title: 'Sıra Beklemeye Son',
    description: 'Gerçek zamanlı randevu sistemi sayesinde zamanını sen yönet. Üstelik geçmiş kesimlerini kaydet.',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=80',
  },
  {
    id: '3',
    title: 'İster Müşteri, İster Zanaatkar',
    description: 'Kendi dükkanını yönet, çalışanlarını ekle ve geliri katla. Veya sadece en iyi hizmetin tadını çıkar.',
    image: 'https://images.unsplash.com/photo-1622296089863-eb7fc530daa8?w=800&q=80',
  }
];

export const OnboardingScreen = ({ navigation }: any) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const slidesRef = useRef<FlatList>(null);

  const viewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems && viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const scrollToNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      slidesRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      navigation.replace('RoleSelection');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { flex: 1, backgroundColor: COLORS.secondary }]}>
      <View style={styles.flatListContainer}>
        <FlatList 
          data={SLIDES}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <Image source={{ uri: item.image }} style={styles.image} />
              <View style={styles.overlay} />
              <View style={styles.textContainer}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.description}>{item.description}</Text>
              </View>
            </View>
          )}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          bounces={false}
          keyExtractor={(item) => item.id}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
            useNativeDriver: false,
          })}
          scrollEventThrottle={32}
          onViewableItemsChanged={viewableItemsChanged}
          viewabilityConfig={viewConfig}
          ref={slidesRef}
        />
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.paginator}>
          {SLIDES.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [10, 24, 10],
              extrapolate: 'clamp',
            });
            const opacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });
            
            return (
              <Animated.View 
                style={[styles.dot, { width: dotWidth, opacity }]} 
                key={i.toString()} 
              />
            );
          })}
        </View>

        <TouchableOpacity style={styles.button} onPress={scrollToNext} activeOpacity={0.8}>
          <Text style={styles.buttonText}>
            {currentIndex === SLIDES.length - 1 ? 'Başla' : 'İleri'}
          </Text>
          <Feather name="arrow-right" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.secondary,
  },
  flatListContainer: {
    flex: 1,
  },
  slide: {
    width,
    flex: 1,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.4)', // Dark gradient feel
  },
  textContainer: {
    position: 'absolute',
    bottom: 80,
    paddingHorizontal: 32,
    width: '100%',
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FBBF24', // Premium Gold Accents
    marginBottom: 16,
    lineHeight: 44,
  },
  description: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.white,
    lineHeight: 24,
    opacity: 0.9,
  },
  bottomSection: {
    height: 120,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 32,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  paginator: {
    flexDirection: 'row',
    height: 40,
    alignItems: 'center',
  },
  dot: {
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginHorizontal: 4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 20,
    gap: 8,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  }
});
