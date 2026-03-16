import { AppHeader } from '@/components/app-header';
import { SuccessModal } from '@/components/success-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Modal, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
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

type FilterType = 'today' | 'yesterday' | 'weekly' | 'monthly' | 'quarterly' | 'single' | 'custom';

export default function InspectionsScreen() {
  const { user, logout } = useAuth();
  const { unitId, plateNumber } = useLocalSearchParams<{ unitId?: string, plateNumber?: string }>();
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [filteredInspections, setFilteredInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState<FilterType>('today');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'start' | 'end' | 'single'>('single');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [singleDate, setSingleDate] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const fetchInspections = useCallback(async () => {
    try {
      setLoading(true);
      let url = API_ENDPOINTS.INSPECTIONS;
      
      // Add unitId parameter if provided
      if (unitId) {
        url += `?unit_id=${unitId}`;
      }
      
      // Add inspector_id parameter to filter by current user
      if (user?.inspector_id) {
        url += unitId ? `&inspector_id=${user.inspector_id}` : `?inspector_id=${user.inspector_id}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.ok) {
        setInspections(data.inspections);
        setFilteredInspections(data.inspections);
      } else {
        console.error('Failed to fetch inspections:', data.error);
      }
    } catch (error) {
      console.error('Error fetching inspections:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [unitId]);

  useEffect(() => {
    fetchInspections();
  }, [fetchInspections]);

  // Apply filters when inspections or filter type changes
  useEffect(() => {
    applyFilters();
  }, [inspections, filterType, startDate, endDate, singleDate, searchQuery]);

  const applyFilters = () => {
    let filtered = [...inspections];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    // Apply search filter first
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(inspection => 
        (inspection.unit_name?.toLowerCase().includes(query) || 
         `Unit #${inspection.jny_unit_id}`.toLowerCase().includes(query) ||
         inspection.inspector_name?.toLowerCase().includes(query) ||
         inspection.driver_name?.toLowerCase().includes(query) ||
         inspection.overall_status.toLowerCase().includes(query) ||
         inspection.review_status.toLowerCase().includes(query) ||
         inspection.location?.toLowerCase().includes(query) ||
         inspection.remarks?.toLowerCase().includes(query))
      );
    }
    
    switch (filterType) {
      case 'today':
        filtered = filtered.filter(inspection => {
          const inspectionDate = new Date(inspection.submitted_at);
          return inspectionDate >= today;
        });
        break;
        
      case 'yesterday':
        filtered = filtered.filter(inspection => {
          const inspectionDate = new Date(inspection.submitted_at);
          return inspectionDate >= yesterday && inspectionDate < today;
        });
        break;
        
      case 'weekly':
        filtered = filtered.filter(inspection => {
          return inspection.rt_id === 2; // Weekly report type
        });
        break;
        
      case 'monthly':
        filtered = filtered.filter(inspection => {
          return inspection.rt_id === 3; // Monthly report type
        });
        break;
        
      case 'quarterly':
        filtered = filtered.filter(inspection => {
          return inspection.rt_id === 4; // Quarterly report type
        });
        break;
        
      case 'single':
        if (singleDate) {
          filtered = filtered.filter(inspection => {
            const inspectionDate = new Date(inspection.submitted_at);
            // Check if inspection date is the same day as the selected single date
            return inspectionDate.toDateString() === singleDate.toDateString();
          });
        }
        break;
        
      case 'custom':
        if (startDate || endDate) {
          filtered = filtered.filter(inspection => {
            const inspectionDate = new Date(inspection.submitted_at);
            
            // If only start date is set, filter from start date onwards
            if (startDate && !endDate) {
              return inspectionDate >= startDate;
            }
            
            // If only end date is set, filter up to end date
            if (!startDate && endDate) {
              return inspectionDate <= endDate;
            }
            
            // If both dates are set, filter between them
            if (startDate && endDate) {
              return inspectionDate >= startDate && inspectionDate <= endDate;
            }
            
            return true;
          });
        }
        break;
        
    }
    
    setFilteredInspections(filtered);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    
    if (selectedDate) {
      if (datePickerMode === 'single') {
        setSingleDate(selectedDate);
      } else if (datePickerMode === 'start') {
        setStartDate(selectedDate);
        // Auto-set end date if it's before start date
        if (endDate && selectedDate > endDate) {
          setEndDate(selectedDate);
        }
      } else if (datePickerMode === 'end') {
        setEndDate(selectedDate);
        // Auto-set start date if it's after end date
        if (startDate && selectedDate < startDate) {
          setStartDate(selectedDate);
        }
      }
    }
  };

  const clearCustomDateFilter = () => {
    setStartDate(null);
    setEndDate(null);
    setFilterType('today');
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInspections();
  }, [fetchInspections]);

  const handleLogout = () => {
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
              // Show success modal FIRST
              setShowSuccessModal(true);
              
              // Wait 2.5 seconds to show modal, THEN logout and navigate
              setTimeout(async () => {
                await logout();
                console.log('Inspections: Logout completed');
                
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

  const handleMenuPress = () => {
    router.push('/modal');
  };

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

  const getReportTypeColor = (type: string) => {
    const lower = type.toLowerCase();
    if (lower.includes('daily')) return '#007AFF';
    if (lower.includes('weekly')) return '#34C759';
    if (lower.includes('monthly')) return '#FF9500';
    if (lower.includes('quarterly')) return '#5856D6';
    return '#666';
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
          <ThemedText style={styles.detailText}>{formatDate(item.inspection_datetime)}</ThemedText>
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
          <Ionicons name="document-text-outline" size={16} color={getReportTypeColor(item.report_type || 'Daily')} />
          <ThemedText style={[styles.detailText, { color: getReportTypeColor(item.report_type || 'Daily') }]}>{item.report_type || 'Daily'}</ThemedText>
        </View>
      </View>
      
      {item.remarks && (
        <View style={styles.remarksSection}>
          <ThemedText style={styles.remarksLabel}>Remarks:</ThemedText>
          <ThemedText style={styles.remarksText}>{item.remarks}</ThemedText>
        </View>
      )}
      
      <View style={styles.cardFooter}>
        <ThemedText style={styles.submittedText}>Submitted: {formatDate(item.submitted_at)}</ThemedText>
        <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
      </View>
      
      {/* Required Items Status */}
      {item.required_total !== undefined && (
        <View style={styles.requiredItemsSection}>
          <View style={styles.requiredItemsHeader}>
            <Ionicons name="checkbox-outline" size={16} color="#007AFF" />
            <ThemedText style={styles.requiredItemsTitle}>Unit Required Items Checked</ThemedText>
          </View>
          {item.required_total > 0 ? (
            <>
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
                <View style={[
                  styles.requiredItemsLabel,
                  (item.required_percentage || 0) >= 80 ? styles.goodLabel :
                  (item.required_percentage || 0) >= 50 ? styles.fairLabel : styles.poorLabel
                ]}>
                  <ThemedText style={[
                    styles.requiredItemsLabelText,
                    (item.required_percentage || 0) >= 80 ? styles.goodLabelText :
                    (item.required_percentage || 0) >= 50 ? styles.fairLabelText : styles.poorLabelText
                  ]}>
                    {(item.required_percentage || 0) >= 80 ? 'GOOD' :
                      (item.required_percentage || 0) >= 50 ? 'FAIR' : 'POOR'}
                  </ThemedText>
                </View>
              </View>
              <View style={styles.requiredItemsLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: '#28A745' }]} />
                  <ThemedText style={styles.legendText}>Good (80%+)</ThemedText>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: '#FFC107' }]} />
                  <ThemedText style={styles.legendText}>Fair (50-79%)</ThemedText>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: '#DC3545' }]} />
                  <ThemedText style={styles.legendText}>Poor (&lt;50%)</ThemedText>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.noRequiredItemsContainer}>
              <Ionicons name="information-circle-outline" size={16} color="#666" />
              <ThemedText style={styles.noRequiredItemsText}>
                No required items defined for this unit type
              </ThemedText>
            </View>
          )}
        </View>
      )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const renderInspectionItem = useCallback(({ item, index }: { item: Inspection, index: number }) => {
    return <InspectionCard item={item} index={index} />;
  }, []);

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title={unitId ? `Submitted: ${plateNumber || 'Unit'}` : "Submitted Inspections"} 
        subtitle={unitId ? `Inspection reports for this unit` : "View all inspection reports"}
        showLogout={true}
        onLogout={handleLogout}
        onMenuPress={handleMenuPress}
      />
      
      {/* Search and Filter Section */}
      <View style={styles.searchFilterContainer}>
        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={16} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search inspections..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#999"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              style={styles.clearSearchButton}
              onPress={() => setSearchQuery('')}
            >
              <Ionicons name="close-circle" size={16} color="#666" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Filter Button */}
        <TouchableOpacity 
          style={styles.filterButton}
          onPress={() => setShowFilterModal(true)}
        >
          <Ionicons name="filter" size={16} color="#007AFF" />
          <ThemedText style={styles.filterButtonText}>
            {filterType === 'today' ? 'Today' :
             filterType === 'yesterday' ? 'Yesterday' :
             filterType === 'weekly' ? 'Weekly Reports' :
             filterType === 'monthly' ? 'Monthly Reports' :
             filterType === 'quarterly' ? 'Quarterly Reports' :
             filterType === 'single' ? (singleDate ? singleDate.toLocaleDateString() : 'Single Date') :
             'Custom Range'}
          </ThemedText>
          {filterType !== 'today' && (
            <TouchableOpacity 
              style={styles.clearFilterButton}
              onPress={() => setFilterType('today')}
            >
              <Ionicons name="close-circle" size={16} color="#FF3B30" />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
        <ThemedText style={styles.filterCount}>
          {filteredInspections.length} of {inspections.length}
        </ThemedText>
      </View>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <Ionicons name="refresh" size={24} color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading inspections...</ThemedText>
        </View>
      ) : (
        <FlatList
          data={filteredInspections}
          renderItem={renderInspectionItem}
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
                {unitId ? `No submitted inspections for ${plateNumber || 'this unit'}` : 'Submitted inspections will appear here'}
              </ThemedText>
            </View>
          }
        />
      )}
      
      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>Filter Inspections</ThemedText>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Today */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => {
                  setFilterType('today');
                  setShowFilterModal(false);
                }}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'today' && styles.selectedFilter]}>
                  Today
                </ThemedText>
                {filterType === 'today' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {/* Yesterday */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => {
                  setFilterType('yesterday');
                  setShowFilterModal(false);
                }}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'yesterday' && styles.selectedFilter]}>
                  Yesterday
                </ThemedText>
                {filterType === 'yesterday' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {/* Weekly */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => {
                  setFilterType('weekly');
                  setShowFilterModal(false);
                }}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'weekly' && styles.selectedFilter]}>
                  Weekly Reports
                </ThemedText>
                {filterType === 'weekly' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {/* Monthly */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => {
                  setFilterType('monthly');
                  setShowFilterModal(false);
                }}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'monthly' && styles.selectedFilter]}>
                  Monthly Reports
                </ThemedText>
                {filterType === 'monthly' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {/* Quarterly */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => {
                  setFilterType('quarterly');
                  setShowFilterModal(false);
                }}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'quarterly' && styles.selectedFilter]}>
                  Quarterly Reports
                </ThemedText>
                {filterType === 'quarterly' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {/* Single Date */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => setFilterType('single')}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'single' && styles.selectedFilter]}>
                  Single Date
                </ThemedText>
                {filterType === 'single' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {/* Custom Date Range */}
              <TouchableOpacity 
                style={styles.filterOption}
                onPress={() => setFilterType('custom')}
              >
                <ThemedText style={[styles.filterOptionText, filterType === 'custom' && styles.selectedFilter]}>
                  Custom Date Range
                </ThemedText>
                {filterType === 'custom' && <Ionicons name="checkmark" size={20} color="#007AFF" />}
              </TouchableOpacity>
              
              {filterType === 'single' && (
                <View style={styles.customDateContainer}>
                  <TouchableOpacity 
                    style={styles.dateButton}
                    onPress={() => {
                      setDatePickerMode('single');
                      setShowDatePicker(true);
                    }}
                  >
                    <ThemedText style={styles.dateButtonText}>
                      {singleDate ? singleDate.toLocaleDateString() : 'Select Date'}
                    </ThemedText>
                    <Ionicons name="calendar" size={16} color="#007AFF" />
                  </TouchableOpacity>
                  
                  {singleDate && (
                    <TouchableOpacity 
                      style={styles.clearDatesButton}
                      onPress={() => setSingleDate(null)}
                    >
                      <ThemedText style={styles.clearDatesText}>Clear Date</ThemedText>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              
              {filterType === 'custom' && (
                <View style={styles.customDateContainer}>
                  <View style={styles.dateRow}>
                    <TouchableOpacity 
                      style={styles.dateButton}
                      onPress={() => {
                        setDatePickerMode('start');
                        setShowDatePicker(true);
                      }}
                    >
                      <ThemedText style={styles.dateButtonText}>
                        {startDate ? startDate.toLocaleDateString() : 'Start Date'}
                      </ThemedText>
                      <Ionicons name="calendar" size={16} color="#007AFF" />
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={styles.dateButton}
                      onPress={() => {
                        setDatePickerMode('end');
                        setShowDatePicker(true);
                      }}
                    >
                      <ThemedText style={styles.dateButtonText}>
                        {endDate ? endDate.toLocaleDateString() : 'End Date'}
                      </ThemedText>
                      <Ionicons name="calendar" size={16} color="#007AFF" />
                    </TouchableOpacity>
                  </View>
                  
                  {(startDate || endDate) && (
                    <TouchableOpacity 
                      style={styles.clearDatesButton}
                      onPress={clearCustomDateFilter}
                    >
                      <ThemedText style={styles.clearDatesText}>Clear Dates</ThemedText>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      
      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={
            datePickerMode === 'single' ? (singleDate || new Date()) :
            datePickerMode === 'start' ? (startDate || new Date()) :
            (endDate || new Date())
          }
          mode="date"
          display="default"
          onChange={onDateChange}
          maximumDate={new Date()}
        />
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
    fontSize: 9,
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
    fontSize: 11,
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
    fontSize: 11,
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
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#007AFF',
  },
  clearFilterButton: {
    marginLeft: 4,
  },
  filterCount: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  filterOptionText: {
    fontSize: 16,
  },
  selectedFilter: {
    color: '#007AFF',
    fontWeight: '500',
  },
  customDateContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    marginHorizontal: 4,
  },
  dateButtonText: {
    fontSize: 14,
    color: '#333',
  },
  clearDatesButton: {
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  clearDatesText: {
    fontSize: 14,
    color: '#FF3B30',
    fontWeight: '500',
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
  requiredItemsLabel: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  requiredItemsLabelText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  goodLabel: {
    backgroundColor: '#28A745',
  },
  fairLabel: {
    backgroundColor: '#FFC107',
  },
  poorLabel: {
    backgroundColor: '#DC3545',
  },
  goodLabelText: {
    color: '#FFFFFF',
  },
  fairLabelText: {
    color: '#FFFFFF',
  },
  poorLabelText: {
    color: '#FFFFFF',
  },
  noRequiredItemsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 6,
  },
  noRequiredItemsText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  requiredItemsLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 11,
    color: '#666',
  },
  searchFilterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    paddingVertical: 0,
  },
  searchIcon: {
    marginRight: 8,
  },
  clearSearchButton: {
    padding: 4,
  },
});
