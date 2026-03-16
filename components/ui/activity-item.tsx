import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ActivityItemProps {
  activity: {
    title: string;
    description: string;
    date: string;
    status: 'pending' | 'warning' | 'completed';
  };
}

export const ActivityItem: React.FC<ActivityItemProps> = React.memo(({ activity }) => (
  <View style={styles.activityItem}>
    <View style={styles.activityIcon}>
      <Ionicons 
        name={activity.status === 'pending' ? 'time-outline' : 
              activity.status === 'warning' ? 'warning-outline' : 
              'checkmark-circle-outline'} 
        size={20} 
        color={activity.status === 'pending' ? '#FF9500' : 
               activity.status === 'warning' ? '#FF9500' : 
               '#34C759'} 
      />
    </View>
    <View style={styles.activityContent}>
      <Text style={styles.activityTitle}>{activity.title}</Text>
      <Text style={styles.activityDescription}>{activity.description}</Text>
      <Text style={styles.activityDate}>{activity.date}</Text>
    </View>
  </View>
));

const styles = StyleSheet.create({
  activityItem: {
    flexDirection: 'row',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  activityIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#1A1A1A',
  },
  activityDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  activityDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});

ActivityItem.displayName = 'ActivityItem';
