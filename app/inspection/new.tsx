import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { cachedFetch } from '@/utils/api-optimization';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface ReportType {
  rt_id: number;
  name: string;
  description: string;
}

interface ChecklistItem {
  ucl_id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  category: string;
  is_required: boolean;
  sort_order: number;
  is_checked?: boolean;
  condition_status?: string;
  remarks?: string;
}

interface Unit {
  id: number;
  plate_number: string;
  vehicle_code: string;
  model: string;
  color: string;
  truck_type: string;
  owner: string;
}

export default function NewInspectionPage() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const unitId = params.unitId ? parseInt(params.unitId as string) : 0;
  const plateNumber = params.plateNumber as string || '';
  const vehicleCode = params.vehicleCode as string || '';

  const [unit, setUnit] = useState<Unit | null>(null);
  const [reportTypes, setReportTypes] = useState<ReportType[]>([]);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [selectedReportType, setSelectedReportType] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [remarksModalVisible, setRemarksModalVisible] = useState(false);
  const [currentRemarkItem, setCurrentRemarkItem] = useState<ChecklistItem | null>(null);
  const [tempRemark, setTempRemark] = useState('');
  const [dailySubmissionChecked, setDailySubmissionChecked] = useState(false);
  const [dailyAlreadySubmitted, setDailyAlreadySubmitted] = useState(false);
  const [weeklySubmissionChecked, setWeeklySubmissionChecked] = useState(false);
  const [weeklyAlreadySubmitted, setWeeklyAlreadySubmitted] = useState(false);
  const [monthlySubmissionChecked, setMonthlySubmissionChecked] = useState(false);
  const [monthlyAlreadySubmitted, setMonthlyAlreadySubmitted] = useState(false);
  const [quarterlySubmissionChecked, setQuarterlySubmissionChecked] = useState(false);
  const [quarterlyAlreadySubmitted, setQuarterlyAlreadySubmitted] = useState(false);

  // Optimized check functions with caching
  const checkDailySubmission = useCallback(async (rtId: number, showAlert: boolean = false) => {
    if (!user?.inspector_id || !unitId) return;

    // Only check for daily report type (rt_id = 1 based on database)
    if (rtId !== 1) {
      setDailyAlreadySubmitted(false);
      setDailySubmissionChecked(true);
      return;
    }

    try {
      const cacheKey = `daily_submission_${unitId}_${user.inspector_id}`;
      const response = await cachedFetch(
        `${API_ENDPOINTS.CHECK_DAILY_SUBMISSION}?unit_id=${unitId}&inspector_id=${user.inspector_id}`,
        {},
        cacheKey,
        30 * 1000 // 30 seconds cache
      );
      const data = await response.json();

      if (data.ok) {
        setDailyAlreadySubmitted(data.already_submitted);
        if (data.already_submitted && showAlert) {
          Alert.alert(
            'Daily Inspection Already Submitted',
            `You have already submitted a daily inspection for this unit today at ${new Date(data.submission_details.submitted_at).toLocaleTimeString()}.`,
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.error('Error checking daily submission:', error);
    } finally {
      setDailySubmissionChecked(true);
    }
  }, [user?.inspector_id, unitId]);

  const checkWeeklySubmission = useCallback(async (rtId: number, showAlert: boolean = false) => {
    if (!user?.inspector_id || !unitId) return;

    if (rtId !== 2) {
      setWeeklyAlreadySubmitted(false);
      setWeeklySubmissionChecked(true);
      return;
    }

    try {
      const cacheKey = `weekly_submission_${unitId}_${user.inspector_id}`;
      const response = await cachedFetch(
        `${API_ENDPOINTS.CHECK_WEEKLY_SUBMISSION}?unit_id=${unitId}&inspector_id=${user.inspector_id}`,
        {},
        cacheKey,
        30 * 1000 // 30 seconds cache
      );
      const data = await response.json();

      if (data.ok) {
        setWeeklyAlreadySubmitted(data.already_submitted);
        if (data.already_submitted && showAlert) {
          Alert.alert(
            'Weekly Inspection Already Submitted',
            `You have already submitted a weekly inspection for this unit this week.`,
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.error('Error checking weekly submission:', error);
    } finally {
      setWeeklySubmissionChecked(true);
    }
  }, [user?.inspector_id, unitId]);


  const checkMonthlySubmission = useCallback(async (rtId: number, showAlert: boolean = false) => {
    if (!user?.inspector_id || !unitId) return;

    if (rtId !== 3) {
      setMonthlyAlreadySubmitted(false);
      setMonthlySubmissionChecked(true);
      return;
    }

    try {
      const cacheKey = `monthly_submission_${unitId}_${user.inspector_id}`;
      const response = await cachedFetch(
        `${API_ENDPOINTS.CHECK_MONTHLY_SUBMISSION}?unit_id=${unitId}&inspector_id=${user.inspector_id}`,
        {},
        cacheKey,
        30 * 1000 // 30 seconds cache
      );
      const data = await response.json();

      if (data.ok) {
        setMonthlyAlreadySubmitted(data.already_submitted);
        if (data.already_submitted && showAlert) {
          Alert.alert(
            'Monthly Inspection Already Submitted',
            `You have already submitted a monthly inspection for this unit this month.`,
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.error('Error checking monthly submission:', error);
    } finally {
      setMonthlySubmissionChecked(true);
    }
  }, [user?.inspector_id, unitId]);


  const checkQuarterlySubmission = useCallback(async (rtId: number, showAlert: boolean = false) => {
    if (!user?.inspector_id || !unitId) return;

    if (rtId !== 4) {
      setQuarterlyAlreadySubmitted(false);
      setQuarterlySubmissionChecked(true);
      return;
    }

    try {
      const cacheKey = `quarterly_submission_${unitId}_${user.inspector_id}`;
      const response = await cachedFetch(
        `${API_ENDPOINTS.CHECK_QUARTERLY_SUBMISSION}?unit_id=${unitId}&inspector_id=${user.inspector_id}`,
        {},
        cacheKey,
        30 * 1000 // 30 seconds cache
      );
      const data = await response.json();

      if (data.ok) {
        setQuarterlyAlreadySubmitted(data.already_submitted);
        if (data.already_submitted && showAlert) {
          Alert.alert(
            'Quarterly Inspection Already Submitted',
            `You have already submitted a quarterly inspection for this unit this quarter.`,
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.error('Error checking quarterly submission:', error);
    } finally {
      setQuarterlySubmissionChecked(true);
    }
  }, [user?.inspector_id, unitId]);

  const fetchInspectionSetup = useCallback(async (rtId?: number) => {
    try {
      const url = rtId 
        ? `${API_ENDPOINTS.INSPECTION_SETUP}?unit_id=${unitId}&rt_id=${rtId}`
        : `${API_ENDPOINTS.INSPECTION_SETUP}?unit_id=${unitId}`;
      
      const response = await cachedFetch(
        url,
        {},
        `inspection_setup_${unitId}_${rtId || 'all'}`,
        60 * 1000 // 1 minute cache
      );
      const data = await response.json();

      if (data.ok) {
        setUnit(data.unit);
        setReportTypes(data.report_types || []);
        if (rtId) {
          setChecklistItems(data.checklist_items || []);
        }
      } else {
        Alert.alert('Error', data.error || 'Failed to fetch inspection setup');
      }
    } catch (error) {
      console.error('Fetch error:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [unitId]);

  useEffect(() => {
    fetchInspectionSetup();
  }, [unitId]);

  useEffect(() => {
    // Check daily, weekly, monthly, and quarterly submission status after report types are loaded
    if (reportTypes.length > 0 && user?.inspector_id && unitId) {
      const dailyReportType = reportTypes.find(rt => rt.name.toLowerCase() === 'daily');
      const weeklyReportType = reportTypes.find(rt => rt.name.toLowerCase() === 'weekly');
      const monthlyReportType = reportTypes.find(rt => rt.name.toLowerCase() === 'monthly');
      const quarterlyReportType = reportTypes.find(rt => rt.name.toLowerCase() === 'quarterly');
      
      if (dailyReportType) {
        checkDailySubmission(dailyReportType.rt_id);
      }
      if (weeklyReportType) {
        checkWeeklySubmission(weeklyReportType.rt_id);
      }
      if (monthlyReportType) {
        checkMonthlySubmission(monthlyReportType.rt_id);
      }
      if (quarterlyReportType) {
        checkQuarterlySubmission(quarterlyReportType.rt_id);
      }
    }
  }, [reportTypes, user, unitId]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Clear cache to force refresh
    if (typeof window !== 'undefined' && window.caches) {
      window.caches.keys().then(keys => {
        keys.forEach(key => {
          if (key.includes('submission_') || key.includes('inspection_setup_')) {
            window.caches.delete(key);
          }
        });
      });
    }
    fetchInspectionSetup(selectedReportType || undefined);
  }, [fetchInspectionSetup, selectedReportType]);

  const handleReportTypeSelect = (reportType: ReportType) => {
    setSelectedReportType(reportType.rt_id);
    
    // Only reset and check the current report type to prevent UI flickering
    if (reportType.rt_id === 1) {
      setDailySubmissionChecked(false);
      checkDailySubmission(reportType.rt_id, false);
    } else if (reportType.rt_id === 2) {
      setWeeklySubmissionChecked(false);
      checkWeeklySubmission(reportType.rt_id, false);
    } else if (reportType.rt_id === 3) {
      setMonthlySubmissionChecked(false);
      checkMonthlySubmission(reportType.rt_id, false);
    } else if (reportType.rt_id === 4) {
      setQuarterlySubmissionChecked(false);
      checkQuarterlySubmission(reportType.rt_id, false);
    }
    
    fetchInspectionSetup(reportType.rt_id);
  };

  const handleItemCheck = (item: ChecklistItem, checked: boolean) => {
    // Update checklist item status
    setChecklistItems(prev => 
      prev.map(i => 
        i.item_id === item.item_id 
          ? { ...i, is_checked: checked }
          : i
      )
    );
  };

  const handleConditionChange = (item: ChecklistItem, condition: string) => {
    // Update item condition
    setChecklistItems(prev => 
      prev.map(i => 
        i.item_id === item.item_id 
          ? { ...i, condition_status: condition }
          : i
      )
    );
  };

  const handleRemarkChange = (item: ChecklistItem, remark: string) => {
    // Update item remark
    setChecklistItems(prev => 
      prev.map(i => 
        i.item_id === item.item_id 
          ? { ...i, remarks: remark }
          : i
      )
    );
  };

  const openRemarksModal = (item: ChecklistItem) => {
    setCurrentRemarkItem(item);
    setTempRemark(item.remarks || '');
    setRemarksModalVisible(true);
  };

  const saveRemark = () => {
    if (currentRemarkItem) {
      handleRemarkChange(currentRemarkItem, tempRemark);
      setRemarksModalVisible(false);
      setCurrentRemarkItem(null);
      setTempRemark('');
    }
  };

  const cancelRemark = () => {
    setRemarksModalVisible(false);
    setCurrentRemarkItem(null);
    setTempRemark('');
  };

  const handleNext = () => {
    if (!selectedReportType) {
      Alert.alert('Error', 'Please select a report type');
      return;
    }

    // Check if daily inspection is already submitted
    if (selectedReportType === 1 && dailyAlreadySubmitted) {
      // Don't show alert, just prevent navigation
      return;
    }

    // Check if weekly inspection is already submitted
    if (selectedReportType === 2 && weeklyAlreadySubmitted) {
      // Don't show alert, just prevent navigation
      return;
    }

    // Check if monthly inspection is already submitted
    if (selectedReportType === 3 && monthlyAlreadySubmitted) {
      // Don't show alert, just prevent navigation
      return;
    }

    // Check if quarterly inspection is already submitted
    if (selectedReportType === 4 && quarterlyAlreadySubmitted) {
      // Don't show alert, just prevent navigation
      return;
    }

    // Navigate to inspection items page with selected report type
    router.push({
      pathname: '/inspection/items',
      params: { 
        unitId: unitId.toString(),
        plateNumber: plateNumber,
        vehicleCode: vehicleCode,
        rtId: selectedReportType.toString()
      }
    } as any);
  };

  const ReportTypeCard = ({ reportType }: { reportType: ReportType }) => {
    const isDaily = reportType.rt_id === 1;
    const isWeekly = reportType.rt_id === 2;
    const isMonthly = reportType.rt_id === 3;
    const isQuarterly = reportType.rt_id === 4;
    const isDisabled = (isDaily && dailyAlreadySubmitted) || (isWeekly && weeklyAlreadySubmitted) || (isMonthly && monthlyAlreadySubmitted) || (isQuarterly && quarterlyAlreadySubmitted);
    const isSubmitted = (isDaily && dailyAlreadySubmitted) || (isWeekly && weeklyAlreadySubmitted) || (isMonthly && monthlyAlreadySubmitted) || (isQuarterly && quarterlyAlreadySubmitted);
    
    return (
      <TouchableOpacity 
        style={[
          styles.reportTypeCard,
          selectedReportType === reportType.rt_id && styles.selectedReportTypeCard,
          isDisabled && styles.disabledReportTypeCard
        ]}
        onPress={() => !isDisabled && handleReportTypeSelect(reportType)}
        disabled={isDisabled}
      >
        <View style={styles.reportTypeHeader}>
          <ThemedText style={[
            styles.reportTypeName,
            isDisabled && styles.disabledText
          ]}>
            {reportType.name}
          </ThemedText>
          <View style={styles.reportTypeStatusContainer}>
            {isSubmitted && (
              <View style={styles.submittedBadge}>
                <ThemedText style={styles.submittedText}>SUBMITTED</ThemedText>
              </View>
            )}
            <View style={[
              styles.radioButton,
              selectedReportType === reportType.rt_id && styles.radioButtonSelected,
              isDisabled && styles.disabledRadioButton
            ]}>
              {selectedReportType === reportType.rt_id && (
                <Ionicons name="checkmark" size={12} color="#FFFFFF" />
              )}
            </View>
          </View>
        </View>
        <ThemedText style={[
          styles.reportTypeDescription,
          isDisabled && styles.disabledText
        ]}>
          {reportType.description}
        </ThemedText>
        {isSubmitted && (
          <ThemedText style={styles.alreadySubmittedText}>
            {isDaily ? 'Daily inspection already completed today' : 
             isWeekly ? 'Weekly inspection already completed this week' : 
             isMonthly ? 'Monthly inspection already completed this month' :
             'Quarterly inspection already completed this quarter'}
          </ThemedText>
        )}
      </TouchableOpacity>
    );
  };

  const ChecklistItemCard = ({ item }: { item: ChecklistItem }) => (
    <View style={styles.checklistItemCard}>
      <View style={styles.itemHeader}>
        <View style={styles.itemInfo}>
          <ThemedText style={styles.itemCode}>{item.item_code}</ThemedText>
          <ThemedText style={styles.itemName}>{item.item_name}</ThemedText>
          {item.is_required && (
            <View style={styles.requiredBadge}>
              <ThemedText style={styles.requiredText}>REQUIRED</ThemedText>
            </View>
          )}
        </View>
        <TouchableOpacity 
          style={[
            styles.checkbox,
            item.is_checked && styles.checkboxChecked
          ]}
          onPress={() => handleItemCheck(item, !item.is_checked)}
        >
          {item.is_checked && (
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      {item.is_checked && (
        <View style={styles.itemDetails}>
          <View style={styles.conditionRow}>
            <ThemedText style={styles.conditionLabel}>Condition:</ThemedText>
            <View style={styles.conditionButtons}>
              {['good', 'fair', 'for_repair', 'damaged'].map(condition => (
                <TouchableOpacity
                  key={condition}
                  style={[
                    styles.conditionButton,
                    item.condition_status === condition && styles.conditionButtonSelected
                  ]}
                  onPress={() => handleConditionChange(item, condition)}
                >
                  <ThemedText style={[
                    styles.conditionButtonText,
                    item.condition_status === condition && styles.conditionButtonTextSelected
                  ]}>
                    {condition.toUpperCase()}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          <View style={styles.remarkRow}>
            <ThemedText style={styles.remarkLabel}>Remarks:</ThemedText>
            <TouchableOpacity 
              style={styles.remarkInput}
              onPress={() => openRemarksModal(item)}
            >
              <ThemedText style={styles.remarkText}>
                {item.remarks || 'Add remarks...'}
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="New Inspection" 
        subtitle={unit ? `${unit.plate_number} - ${unit.vehicle_code}` : 'Loading...'}
        showBack={true}
        onBack={() => router.back()}
      />
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading inspection setup...</ThemedText>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Report Type Selection */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Select Report Type</ThemedText>
            <View style={styles.reportTypesList}>
              {reportTypes.map((reportType) => (
                <ReportTypeCard key={reportType.rt_id} reportType={reportType} />
              ))}
            </View>
            
            <TouchableOpacity 
              style={styles.nextButton}
              onPress={handleNext}
            >
              <ThemedText style={styles.nextButtonText}>Next</ThemedText>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
      
      {/* Custom Remarks Modal */}
      <Modal
        visible={remarksModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={cancelRemark}
        accessible={true}
        accessibilityLabel="Remarks Modal"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>
                Remarks for {currentRemarkItem?.item_name}
              </ThemedText>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={cancelRemark}
                accessibilityLabel="Close modal"
                accessibilityRole="button"
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <TextInput
                style={styles.textInput}
                multiline
                numberOfLines={4}
                value={tempRemark}
                onChangeText={setTempRemark}
                placeholder="Enter remarks..."
                placeholderTextColor="#9CA3AF"
                autoFocus={true}
                accessibilityLabel="Remarks input"
                accessibilityHint="Enter inspection remarks here"
              />
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={cancelRemark}
                accessibilityLabel="Cancel"
                accessibilityRole="button"
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveRemark}
                accessibilityLabel="Save remarks"
                accessibilityRole="button"
              >
                <ThemedText style={styles.saveButtonText}>Save</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  section: {
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  reportTypesList: {
    gap: 12,
  },
  reportTypeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  selectedReportTypeCard: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  reportTypeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reportTypeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    flex: 1,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#C7C7CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  reportTypeDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  disabledReportTypeCard: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E5E5EA',
    opacity: 0.6,
  },
  disabledText: {
    color: '#9CA3AF',
  },
  reportTypeStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submittedBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  submittedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  disabledRadioButton: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  alreadySubmittedText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 8,
    fontStyle: 'italic',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    gap: 8,
    marginTop: 20,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  checklistItems: {
    gap: 12,
  },
  checklistItemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  itemInfo: {
    flex: 1,
    marginRight: 12,
  },
  itemCode: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  requiredBadge: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  requiredText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#C7C7CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  itemDetails: {
    gap: 12,
  },
  conditionRow: {
    gap: 8,
  },
  conditionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  conditionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  conditionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
  },
  conditionButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  conditionButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  conditionButtonTextSelected: {
    color: '#FFFFFF',
  },
  remarkRow: {
    gap: 8,
  },
  remarkLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  remarkInput: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    backgroundColor: '#F9F9F9',
    minHeight: 40,
  },
  remarkText: {
    fontSize: 14,
    color: '#6B7280',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1A1A1A',
    backgroundColor: '#F9F9F9',
    textAlignVertical: 'top',
    minHeight: 100,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
