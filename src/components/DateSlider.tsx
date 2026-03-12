import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { COLORS } from '../theme';

interface DateItem {
  id: string;
  day: string;
  date: string;
}

interface DateSliderProps {
  dates: DateItem[];
  selectedDateId: string;
  onSelectDate: (id: string) => void;
}

export const DateSlider = ({ dates, selectedDateId, onSelectDate }: DateSliderProps) => {

  const handlePress = (id: string) => {
    onSelectDate(id);
  };

  return (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false} 
      style={styles.dateScroll} 
      contentContainerStyle={styles.dateContainer}
    >
      {dates.map((item) => {
        const isActive = item.id === selectedDateId;
        
        return (
          <TouchableOpacity 
            key={item.id}
            onPress={() => handlePress(item.id)}
            activeOpacity={0.7}
          >
            {/* The wrapper that will spin */}
            <View style={[styles.dateCard, isActive && styles.dateCardActive]}>
              <Text style={[styles.dateDay, isActive && styles.dateTextActive]}>{item.day}</Text>
              <Text style={[styles.dateNum, isActive && styles.dateTextActive]}>{item.date}</Text>
              
              {/* Show "Bugün" badge if this is the first date (Today) */}
              {item.id === dates[0]?.id && (
                <View style={[styles.todayBadge, isActive && styles.todayBadgeActive]}>
                  <Text style={[styles.todayText, isActive && styles.todayTextActive]}>Bugün</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const screenWidth = Dimensions.get('window').width;
// Screen width = 100%
// Container padding horizontal is 24 on both sides -> 48 total
// To perfectly fit 5 items, we have 4 gaps between them. Let's use 12 for the gap -> 48 total
// Total fixed horizontal width = 48 (padding) + 48 (gaps) = 96
// CARD_WIDTH = (screenWidth - 96) / 5
const CARD_WIDTH = (screenWidth - 96) / 5;

const styles = StyleSheet.create({
  dateScroll: {
    // Note: No negative margins are needed when parent has 0 horizontal padding
  },
  dateContainer: {
    paddingHorizontal: 24,
    gap: 12,
  },
  dateCard: {
    width: CARD_WIDTH,
    height: 80,
    backgroundColor: COLORS.secondary, // Light gray
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateCardActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  dateDay: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginBottom: 4,
  },
  dateNum: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  dateTextActive: {
    color: COLORS.white,
  },
  todayBadge: {
    marginTop: 6,
    backgroundColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  todayBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  todayText: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  todayTextActive: {
    color: COLORS.white,
  }
});
