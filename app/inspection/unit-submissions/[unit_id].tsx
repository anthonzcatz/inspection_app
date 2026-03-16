import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

interface Inspection {
  insp_id: number;
  inspector_id: number;
  jny_unit_id: number;
  rt_id: number;
  driver_name: string | null;
  inspection_datetime: string;
  odometer: number | null;
  location: string | null;
  overall_status: 'good' | 'fair' | 'for_repair' | 'not_roadworthy';
  remarks: string | null;
  submitted_at: string;
  reviewed_by: number | null;
  reviewed_at: string | null;
  review_status: 'pending' | 'approved' | 'rejected';
  unit_name?: string;
  inspector_name?: string;
  report_type?: string;
  required_checked?: number;
  required_total?: number;
  required_percentage?: number;
}

export default function UnitSubmissionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { unit_id, plateNumber } = useLocalSearchParams<{ unit_id: string, plateNumber?: string }>();
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInspections = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_ENDPOINTS.INSPECTIONS}?unit_id=${unit_id}&inspector_id=${user?.inspector_id}`);
      const data = await response.json();
      
      if (data.ok) {
        setInspections(data.inspections);
      } else {
        console.error('Failed to fetch inspections:', data.error);
        Alert.alert('Error', data.error || 'Failed to load inspections');
      }
    } catch (error) {
      console.error('Error fetching inspections:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [unit_id]);

  useEffect(() => {
    fetchInspections();
  }, [fetchInspections]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInspections();
  }, [fetchInspections]);

  const getStatusColor = (status: string) => {
    const lowerStatus = status.toLowerCase();
    if (lowerStatus.includes('good')) return '#28A745';
    if (lowerStatus.includes('fair')) return '#FFC107';
    if (lowerStatus.includes('repair')) return '#FD7E14';
    if (lowerStatus.includes('roadworthy')) return '#DC3545';
    return '#6C757D';
  };

  const getReviewStatusColor = (status: string) => {
    const lowerStatus = status.toLowerCase();
    if (lowerStatus.includes('approved')) return '#28A745';
    if (lowerStatus.includes('rejected')) return '#DC3545';
    if (lowerStatus.includes('pending')) return '#FFC107';
    return '#6C757D';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const InspectionCard = ({ item, index }: { item: Inspection, index: number }) => {
    const scale = useSharedValue(1);
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(20);

    useEffect(() => {
      opacity.value = withDelay(index * 50, withTiming(1, { duration: 500 }));
      translateY.value = withDelay(index * 50, withTiming(0, { duration: 500 }));
    }, [index, opacity, translateY]);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }]
    }));

    const pressInStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }]
    }));

    const handlePressIn = () => {
      scale.value = withSpring(0.98, { damping: 15, stiffness: 400 });
    };

    const handlePressOut = () => {
      scale.value = withSpring(1, { damping: 15, stiffness: 400 });
    };

    return (
      <TouchableOpacity 
        onPress={() => {
          const path = `/inspection/detail/${item.insp_id}` as any;
          router.push(path);
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Animated.View style={[animatedStyle, pressInStyle, styles.inspectionCard]}>
      <View style={styles.cardHeader}>
        <View style={styles.inspectionInfo}>
          <ThemedText style={styles.unitName}>{item.unit_name || `Unit #${item.jny_unit_id}`}</ThemedText>
          <ThemedText style={styles.inspectorName}>{item.inspector_name || `Inspector #${item.inspector_id}`}</ThemedText>
        </View>
        <View style={styles.statusBadges}>
          <View style={styles.statusRow}>
            <View style={styles.statusLabelContainer}>
              <ThemedText style={styles.statusLabel}>OVERALL</ThemedText>
              <ThemedText style={styles.statusLabel}>STATUS</ThemedText>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.overall_status) }]}>
              <ThemedText style={styles.statusText}>{item.overall_status.toUpperCase()}</ThemedText>
            </View>
          </View>
          <View style={styles.statusRow}>
            <View style={styles.statusLabelContainer}>
              <ThemedText style={styles.statusLabel}>REVIEW</ThemedText>
              <ThemedText style={styles.statusLabel}>STATUS</ThemedText>
            </View>
            <View style={[styles.reviewBadge, { backgroundColor: getReviewStatusColor(item.review_status) }]}>
              <ThemedText style={styles.reviewText}>{item.review_status.toUpperCase()}</ThemedText>
            </View>
          </View>
        </View>
      </View>
      
      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#666" />
          <ThemedText style={styles.detailText}>Inspected: {formatDate(item.inspection_datetime)}</ThemedText>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="time-outline" size={16} color="#666" />
          <ThemedText style={styles.detailText}>Submitted: {formatDate(item.submitted_at)}</ThemedText>
        </View>
        {item.driver_name && (
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={16} color="#666" />
            <ThemedText style={styles.detailText}>Driver: {item.driver_name}</ThemedText>
          </View>
        )}
        {item.location && (
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={16} color="#666" />
            <ThemedText style={styles.detailText}>{item.location}</ThemedText>
          </View>
        )}
        {item.odometer && (
          <View style={styles.detailRow}>
            <Ionicons name="speedometer-outline" size={16} color="#666" />
            <ThemedText style={styles.detailText}>{item.odometer.toLocaleString()} km</ThemedText>
          </View>
        )}
        <View style={styles.detailRow}>
          <Ionicons name="document-text-outline" size={16} color="#666" />
          <ThemedText style={styles.detailText}>{item.report_type || 'Daily'}</ThemedText>
        </View>
      </View>
      
      {item.remarks && (
        <View style={styles.remarksSection}>
          <ThemedText style={styles.remarksLabel}>Remarks:</ThemedText>
          <ThemedText style={styles.remarksText}>{item.remarks}</ThemedText>
        </View>
      )}
      
      <View style={styles.cardFooter}>
        <ThemedText style={styles.submittedText}>Inspection ID: #{item.insp_id}</ThemedText>
        <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
      </View>
      
      {/* Required Items Status */}
      {item.required_total !== undefined && (
        <View style={styles.requiredItemsSection}>
          <View style={styles.requiredItemsHeader}>
            <Ionicons name="checkbox-outline" size={16} color="#007AFF" />
            <ThemedText style={styles.requiredItemsTitle}>Required Items Checked</ThemedText>
          </View>
          <View style={styles.requiredItemsProgress}>
            <View style={styles.requiredItemsBar}>
              <View 
                style={[
                  styles.requiredItemsFill, 
                  { 
                    width: `${Math.min(100, Math.max(0, item.required_percentage || 0))}%`,
                    backgroundColor: (item.required_percentage || 0) >= 80 ? '#28A745' : 
                                   (item.required_percentage || 0) >= 50 ? '#FFC107' : '#DC3545',
                    minWidth: (item.required_percentage || 0) > 0 ? '2%' : '0%'
                  }
                ]} 
              />
            </View>
            <ThemedText style={styles.requiredItemsText}>
              {item.required_checked || 0} / {item.required_total || 0} ({item.required_percentage || 0}%)
            </ThemedText>
          </View>
        </View>
      )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const renderInspectionItem = useCallback(({ item, index }: { item: Inspection, index: number }) => {
    return <InspectionCard item={item} index={index} />;
  }, []);

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <AppHeader 
          title={`Submitted: ${plateNumber || 'Unit'}`} 
          subtitle="Loading inspection reports..."
          showBack={true}
          onBack={() => router.back()}
        />
        <View style={styles.loadingContainer}>
          <Ionicons name="refresh" size={24} color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading inspections...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title={`Submitted: ${plateNumber || 'Unit'}`} 
        subtitle={`Inspection reports for this unit (${inspections.length} found)`}
        showBack={true}
        onBack={() => router.back()}
      />
      
      <FlatList
        data={inspections}
        renderItem={({ item, index }) => renderInspectionItem({ item, index })}
        keyExtractor={(item) => item.insp_id.toString()}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={48} color="#C7C7CC" />
            <ThemedText style={styles.emptyText}>No inspections found</ThemedText>
            <ThemedText style={styles.emptySubtext}>
              No submitted inspections for {plateNumber || 'this unit'}
            </ThemedText>
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    opacity: 0.7,
  },
  listContainer: {
    padding: 16,
    gap: 12,
  },
  inspectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  inspectionInfo: {
    flex: 1,
    marginRight: 10,
  },
  unitName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  inspectorName: {
    fontSize: 14,
    opacity: 0.7,
  },
  statusBadges: {
    flexDirection: 'column',
    gap: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statusLabelContainer: {
    alignItems: 'center',
    minWidth: 40,
  },
  statusLabel: {
    fontSize: 8,
    fontWeight: '500',
    color: '#666',
    textAlign: 'center',
    lineHeight: 10,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    minWidth: 55,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  reviewBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    minWidth: 55,
    alignItems: 'center',
  },
  reviewText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cardDetails: {
    marginBottom: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    opacity: 0.7,
  },
  remarksSection: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  remarksLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  remarksText: {
    fontSize: 14,
    opacity: 0.8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  submittedText: {
    fontSize: 12,
    opacity: 0.6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    opacity: 0.7,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    opacity: 0.5,
  },
  requiredItemsSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  requiredItemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  requiredItemsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  requiredItemsProgress: {
    gap: 6,
  },
  requiredItemsBar: {
    height: 8,
    backgroundColor: '#E5E5EA',
    borderRadius: 4,
    overflow: 'hidden',
  },
  requiredItemsFill: {
    height: '100%',
    borderRadius: 4,
  },
  requiredItemsText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});
