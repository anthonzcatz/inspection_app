import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StatCardProps {
  item: {
    label: string;
    value: string;
    icon: any;
    color: string;
  };
  index: number;
}

export const StatCard: React.FC<StatCardProps> = React.memo(({ item, index }) => {
  return (
    <View style={[styles.statCard, { borderLeftColor: item.color }]}>
      <View style={styles.statIcon}>
        <Ionicons name={item.icon} size={24} color={item.color} />
      </View>
      <Text style={styles.statValue}>{item.value}</Text>
      <Text style={styles.statLabel}>{item.label}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  statIcon: {
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
    color: '#1A1A1A',
  },
  statLabel: {
    fontSize: 13,
    opacity: 0.7,
    color: '#6B7280',
    textAlign: 'center',
  },
});

StatCard.displayName = 'StatCard';
