import { AppHeader } from '@/components/app-header';
import { SuccessModal } from '@/components/success-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

interface AssignedUnit {
  assignment_id: number;
  inspector_id: number;
  unit_id: number;
  plate_number: string;
  vehicle_code: string;
  model: string;
  color: string;
  truck_type: string;
  engine_number: string;
  chassis_number: string;
  owner: string;
  vehicle_status: string;
  date_assigned: string;
  date_end: string | null;
  assignment_status: string;
}

export default function AssignedInspectionsPage() {
  const { user, logout } = useAuth();
  const [assignedUnits, setAssignedUnits] = useState<AssignedUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const fetchAssignedUnits = async () => {
    if (!user?.inspector_id) {
      Alert.alert('Error', 'Inspector ID not found');
      return;
    }

    try {
      const response = await fetch(`${API_ENDPOINTS.ASSIGNED_UNITS}?inspector_id=${user.inspector_id}`);
      const data = await response.json();

      if (data.ok) {
        setAssignedUnits(data.assigned_units || []);
      } else {
        Alert.alert('Error', data.error || 'Failed to fetch assigned units');
      }
    } catch (error) {
      console.error('Fetch error:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAssignedUnits();
  }, [user]);

  const handleMenuPress = () => {
    router.push('/modal');
  };

  const handleLogout = () => {
    console.log('Assigned Inspections: Logout button pressed');
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('Assigned Inspections: Logout confirmed');
              // Show success modal FIRST
              setShowSuccessModal(true);
              
              // Wait 2.5 seconds to show modal, THEN logout and navigate
              setTimeout(async () => {
                await logout();
                console.log('Assigned Inspections: Logout completed');
                
                // Navigate immediately after logout (AuthGuard will handle redirect)
                setTimeout(() => {
                  setShowSuccessModal(false);
                  router.replace('/');
                }, 100);
              }, 2000);
            } catch (error) {
              console.error('Logout error:', error);
            }
          }
        }
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchAssignedUnits();
  };

  const handleViewSubmitted = (unit: AssignedUnit) => {
    // Navigate to unit submissions screen using query parameters
    const path = `/inspection/unit-submissions?unit_id=${unit.unit_id}&plateNumber=${encodeURIComponent(unit.plate_number)}` as any;
    router.push(path);
  };

  const handleStartInspection = (unit: AssignedUnit) => {
    // Navigate to new inspection with unit data
    router.push({
      pathname: '/inspection/new',
      params: { unitId: unit.unit_id, plateNumber: unit.plate_number, vehicleCode: unit.vehicle_code }
    } as any);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const UnitCard = ({ unit, index }: { unit: AssignedUnit, index: number }) => {
    const scale = useSharedValue(1);
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(20);

    useEffect(() => {
      opacity.value = withDelay(index * 100, withTiming(1, { duration: 600 }));
      translateY.value = withDelay(index * 100, withTiming(0, { duration: 600 }));
    }, [index]);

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
      <Animated.View style={[animatedStyle, styles.unitCard]}>
        <View style={styles.unitHeader}>
          <View style={styles.unitInfo}>
            <ThemedText style={styles.plateNumber}>{unit.plate_number}</ThemedText>
            <ThemedText style={styles.vehicleCode}>{unit.vehicle_code}</ThemedText>
          </View>
          <View style={[
            styles.statusBadge, 
            { backgroundColor: unit.assignment_status === 'active' ? '#34C759' : '#FF9500' }
          ]}>
            <ThemedText style={styles.statusText}>
              {unit.assignment_status === 'active' ? 'ACTIVE' : 'INACTIVE'}
            </ThemedText>
          </View>
        </View>

        <View style={styles.unitDetails}>
          <View style={styles.detailRow}>
            <ThemedText style={styles.detailLabel}>Model:</ThemedText>
            <ThemedText style={styles.detailValue}>{unit.model || 'N/A'}</ThemedText>
          </View>
          <View style={styles.detailRow}>
            <ThemedText style={styles.detailLabel}>Color:</ThemedText>
            <ThemedText style={styles.detailValue}>{unit.color || 'N/A'}</ThemedText>
          </View>
          <View style={styles.detailRow}>
            <ThemedText style={styles.detailLabel}>Owner:</ThemedText>
            <ThemedText style={styles.detailValue}>{unit.owner || 'N/A'}</ThemedText>
          </View>
          <View style={styles.detailRow}>
            <ThemedText style={styles.detailLabel}>Assigned:</ThemedText>
            <ThemedText style={styles.detailValue}>{formatDate(unit.date_assigned)}</ThemedText>
          </View>
        </View>

        <View style={styles.unitActions}>
          <Animated.View style={[styles.inspectionButton, pressInStyle]}>
            <TouchableOpacity 
              style={styles.buttonInner}
              onPress={() => handleStartInspection(unit)}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={unit.assignment_status !== 'active'}
            >
              <Ionicons name="search" size={16} color="#FFFFFF" />
              <ThemedText style={styles.inspectionButtonText}>Start Inspection</ThemedText>
            </TouchableOpacity>
          </Animated.View>
          
          <Animated.View style={[styles.detailsButton, pressInStyle]}>
            <TouchableOpacity 
              style={styles.buttonInner}
              onPress={() => handleViewSubmitted(unit)}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
            >
              <Ionicons name="document-text-outline" size={16} color="#007AFF" />
              <ThemedText style={styles.detailsButtonText}>View Submitted</ThemedText>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Animated.View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="Assigned Units" 
        subtitle="Your assigned vehicles"
        showLogout={true}
        onLogout={handleLogout}
        onMenuPress={handleMenuPress}
      />
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading assigned units...</ThemedText>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {assignedUnits.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="car-outline" size={64} color="#C7C7CC" />
              <ThemedText style={styles.emptyTitle}>No Assigned Units</ThemedText>
              <ThemedText style={styles.emptyMessage}>
                You don't have any vehicles assigned to you yet.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.unitsList}>
              <ThemedText style={styles.listTitle}>
                {assignedUnits.length} Assigned Unit{assignedUnits.length !== 1 ? 's' : ''}
              </ThemedText>
              {assignedUnits.map((unit, index) => (
                <UnitCard key={unit.assignment_id} unit={unit} index={index} />
              ))}
            </View>
          )}
        </ScrollView>
      )}
      
      <SuccessModal 
        visible={showSuccessModal}
        message="Logout success"
        loading={true}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  unitsList: {
    padding: 16,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  unitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  unitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  unitInfo: {
    flex: 1,
  },
  plateNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  vehicleCode: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  unitDetails: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
    flex: 2,
    textAlign: 'right',
  },
  unitActions: {
    flexDirection: 'row',
    gap: 12,
  },
  inspectionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  inspectionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  detailsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F0F0',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  buttonInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
});
