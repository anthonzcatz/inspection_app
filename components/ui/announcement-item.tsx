import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface AnnouncementItemProps {
  announcement: {
    id: number;
    title: string;
    message: string;
    date: string;
    priority: 'high' | 'medium';
  };
}

export const AnnouncementItem: React.FC<AnnouncementItemProps> = React.memo(({ announcement }) => (
  <View style={[
    styles.announcementItem,
    { borderLeftColor: announcement.priority === 'high' ? '#FF3B30' : '#FF9500' }
  ]}>
    <View style={styles.announcementContent}>
      <Text style={styles.announcementTitle}>{announcement.title}</Text>
      <Text style={styles.announcementMessage}>{announcement.message}</Text>
      <Text style={styles.announcementDate}>{announcement.date}</Text>
    </View>
    <View style={[
      styles.priorityBadge,
      { backgroundColor: announcement.priority === 'high' ? '#FF3B30' : '#FF9500' }
    ]}>
      <Text style={styles.priorityText}>
        {announcement.priority === 'high' ? 'HIGH' : 'MED'}
      </Text>
    </View>
  </View>
));

const styles = StyleSheet.create({
  announcementItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderLeftWidth: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  announcementContent: {
    flex: 1,
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    color: '#1A1A1A',
  },
  announcementMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
  },
  announcementDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
});

AnnouncementItem.displayName = 'AnnouncementItem';
