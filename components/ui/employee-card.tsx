import { ThemedText } from '@/components/themed-text';
import { Ionicons } from '@expo/vector-icons';
import React, { memo, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

interface EmployeeCardProps {
  employeeData: {
    name: string;
    position: string;
    employeeId: string;
    status: string;
    joinDateFormatted: string;
    serviceYears: string;
    user_img?: string;
  };
  imageUpdateTrigger: number;
  getEmployeeImageUrl: () => string | undefined;
}

export const EmployeeCard = memo<EmployeeCardProps>(({ 
  employeeData, 
  imageUpdateTrigger, 
  getEmployeeImageUrl 
}) => {
  const imageUrl = useMemo(() => getEmployeeImageUrl(), [getEmployeeImageUrl, imageUpdateTrigger]);

  return (
    <View style={styles.employeeCard}>
      <View style={styles.employeeHeader}>
        <View style={styles.avatar}>
          {imageUrl ? (
            <Image 
              source={{ uri: `${imageUrl}?t=${imageUpdateTrigger}` }}
              style={styles.avatarImage} 
              onError={(e: any) => console.log('Dashboard: Image failed to load', e)}
              onLoad={() => console.log('Dashboard: Image loaded successfully')}
            />
          ) : (
            <Ionicons name="person" size={22} color="#007AFF" />
          )}
        </View>
        <View style={styles.employeeInfo}>
          <ThemedText style={styles.employeeName}>{employeeData.name}</ThemedText>
          <ThemedText style={styles.employeePosition}>{employeeData.position}</ThemedText>
        </View>
      </View>
      
      <View style={styles.compactDetails}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <ThemedText style={styles.detailLabel}>ID</ThemedText>
            <ThemedText style={styles.detailValue}>{employeeData.employeeId}</ThemedText>
          </View>
          <View style={styles.detailItem}>
            <ThemedText style={styles.detailLabel}>Status</ThemedText>
            <View style={styles.statusBadge}>
              <ThemedText style={styles.statusText}>{employeeData.status}</ThemedText>
            </View>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <ThemedText style={styles.detailLabel}>Joined</ThemedText>
            <ThemedText style={styles.detailValue}>{employeeData.joinDateFormatted}</ThemedText>
          </View>
          <View style={styles.detailItem}>
            <ThemedText style={styles.detailLabel}>Service</ThemedText>
            <ThemedText style={styles.detailValue}>{employeeData.serviceYears}</ThemedText>
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  employeeCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  employeeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
    color: '#1A1A1A',
  },
  employeePosition: {
    fontSize: 12,
    color: '#666',
  },
  compactDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  detailItem: {
    flex: 1,
    alignItems: 'flex-start',
  },
  detailLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  statusBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
});

EmployeeCard.displayName = 'EmployeeCard';

export default EmployeeCard;
