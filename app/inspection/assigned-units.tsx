import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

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

export default function AssignedUnitsPage() {
  const { user } = useAuth();
  const [assignedUnits, setAssignedUnits] = useState<AssignedUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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

  const onRefresh = () => {
    setRefreshing(true);
    fetchAssignedUnits();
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

  const UnitCard = ({ unit }: { unit: AssignedUnit }) => (
    <View style={styles.unitCard}>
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
        <TouchableOpacity 
          style={styles.inspectionButton}
          onPress={() => handleStartInspection(unit)}
          disabled={unit.assignment_status !== 'active'}
        >
          <Ionicons name="search" size={16} color="#FFFFFF" />
          <ThemedText style={styles.inspectionButtonText}>Start Inspection</ThemedText>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.detailsButton}>
          <Ionicons name="information-circle-outline" size={16} color="#007AFF" />
          <ThemedText style={styles.detailsButtonText}>View Details</ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="Assigned Units" 
        subtitle="Your assigned vehicles"
        showBack={true}
        onBack={() => router.back()}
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
              {assignedUnits.map((unit) => (
                <UnitCard key={unit.assignment_id} unit={unit} />
              ))}
            </View>
          )}
        </ScrollView>
      )}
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
});
