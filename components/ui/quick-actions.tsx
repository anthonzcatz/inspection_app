import { ThemedText } from '@/components/themed-text';
import { Ionicons } from '@expo/vector-icons';
import React, { memo, useCallback } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface QuickActionsProps {
  onNavigate: (screen: string) => void;
}

export const QuickActions = memo<QuickActionsProps>(({ onNavigate }) => {
  const handlePress = useCallback((screen: string) => {
    onNavigate(screen);
  }, [onNavigate]);

  const quickActions = [
    { screen: '/(tabs)/inspections', icon: 'list-outline', label: 'View Inspections' },
    { screen: '/assigned-inspections', icon: 'car-outline', label: 'View Assigned' },
    { screen: '/modal', icon: 'bar-chart-outline', label: 'Reports' },
    { screen: '/profile', icon: 'person-outline', label: 'Profile' },
  ];

  return (
    <View style={styles.quickActionsContainer}>
      <ThemedText style={styles.sectionTitle}>Quick Actions</ThemedText>
      <View style={styles.quickActionsGrid}>
        {quickActions.map((action, index) => (
          <TouchableOpacity 
            key={index}
            style={styles.quickActionButton} 
            onPress={() => handlePress(action.screen)}
          >
            <Ionicons name={action.icon as any} size={24} color="#007AFF" />
            <ThemedText style={styles.quickActionText}>{action.label}</ThemedText>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  quickActionsContainer: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
    color: '#1A1A1A',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionText: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
    textAlign: 'center',
  },
});

QuickActions.displayName = 'QuickActions';
