import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS, IMAGE_URLS } from '@/config/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Modal, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface Attachment {
  attachment_id: number;
  insp_id: number;
  image_path: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  description: string;
  uploaded_at: string;
  uploaded_by: number;
}

interface InspectionDetail {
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
  inspector_details?: {
    full_name: string;
    employee_no: string;
    email: string;
  };
  reviewer_details?: {
    full_name: string;
    employee_no: string;
    email: string;
  } | null;
  unit_details?: {
    plateModel: string;
    make: string;
    color: string;
    type: string;
  };
  inspection_items?: Array<{
    detail_id: number;
    item_id: number;
    item_name: string;
    item_code: string;
    is_present: boolean;
    condition_status: string;
    remarks: string | null;
    photo_path: string | null;
    is_required: boolean;
    findings?: Array<{
      finding_id: number;
      finding_type: string;
      description: string;
      priority: string;
      action_taken: string | null;
      status: string;
      created_at: string;
      resolved_at: string | null;
      resolved_by: number | null;
    }>;
  }>;
  findings?: Array<{
    finding_id: number;
    finding_type: string;
    description: string;
    priority: string;
    action_taken: string | null;
    status: string;
  }>;
  attachments?: Attachment[];
}

export default function InspectionDetailScreen() {
  const router = useRouter();
  const { insp_id } = useLocalSearchParams<{ insp_id: string }>();
  const [inspection, setInspection] = useState<InspectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const fetchInspectionDetail = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_ENDPOINTS.INSPECTION_DETAIL}?insp_id=${insp_id}`);
      const text = await response.text();
      
      // Try to parse as JSON
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonError) {
        console.error('JSON Parse Error:', jsonError);
        console.error('Response text:', text);
        throw new Error('Invalid JSON response from server');
      }
      
      if (data.ok) {
        setInspection(data.inspection);
      } else {
        console.error('Failed to fetch inspection detail:', data.error);
        Alert.alert('Error', data.error || 'Failed to load inspection details');
      }
    } catch (error) {
      console.error('Error fetching inspection detail:', error);
      Alert.alert('Error', 'Failed to load inspection details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [insp_id]);

  useEffect(() => {
    if (insp_id) {
      fetchInspectionDetail();
    }
  }, [insp_id, fetchInspectionDetail]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInspectionDetail();
  }, [fetchInspectionDetail]);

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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return '#DC3545';
      case 'High': return '#FD7E14';
      case 'Medium': return '#FFC107';
      case 'Low': return '#28A745';
      default: return '#6C757D';
    }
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

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="refresh" size={24} color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading inspection details...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  if (!inspection) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#DC3545" />
          <ThemedText style={styles.errorText}>Inspection not found</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="Inspection Details" 
        subtitle={inspection ? inspection.unit_name || `Unit #${inspection.jny_unit_id}` : 'Loading...'}
        showBack={true}
        onBack={() => router.back()}
      />
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
          />
        }
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.headerRow}>
            <View style={styles.headerInfo}>
              <ThemedText style={styles.unitName}>{inspection.unit_name || `Unit #${inspection.jny_unit_id}`}</ThemedText>
              <ThemedText style={styles.inspectorName}>{inspection.inspector_name || `Inspector #${inspection.inspector_id}`}</ThemedText>
            </View>
            <View style={styles.statusBadges}>
              <View style={styles.statusRow}>
                <View style={styles.statusLabelContainer}>
                  <ThemedText style={styles.statusLabel}>OVERALL</ThemedText>
                  <ThemedText style={styles.statusLabel}>STATUS</ThemedText>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(inspection.overall_status) }]}>
                  <ThemedText style={styles.statusText}>{inspection.overall_status.toUpperCase()}</ThemedText>
                </View>
              </View>
              <View style={styles.statusRow}>
                <View style={styles.statusLabelContainer}>
                  <ThemedText style={styles.statusLabel}>REVIEW</ThemedText>
                  <ThemedText style={styles.statusLabel}>STATUS</ThemedText>
                </View>
                <View style={[styles.reviewBadge, { backgroundColor: getReviewStatusColor(inspection.review_status) }]}>
                  <ThemedText style={styles.reviewText}>{inspection.review_status.toUpperCase()}</ThemedText>
                </View>
              </View>
            </View>
          </View>
          
          <View style={styles.dateRow}>
            <View style={styles.dateItem}>
              <Ionicons name="calendar-outline" size={16} color="#666" />
              <ThemedText style={styles.dateText}>Inspected: {formatDate(inspection.inspection_datetime)}</ThemedText>
            </View>
            <View style={styles.dateItem}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <ThemedText style={styles.dateText}>Submitted: {formatDate(inspection.submitted_at)}</ThemedText>
            </View>
          </View>
        </View>

        {/* Required Items Status */}
        {inspection.required_total !== undefined && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Required Items Completion</ThemedText>
            <View style={styles.detailCard}>
              <View style={styles.requiredItemsHeader}>
                <Ionicons name="checkbox-outline" size={20} color="#007AFF" />
                <ThemedText style={styles.requiredItemsTitle}>Required Items Checked</ThemedText>
              </View>
              <View style={styles.requiredItemsProgress}>
                <View style={styles.requiredItemsBar}>
                  <View 
                    style={[
                      styles.requiredItemsFill, 
                      { 
                        width: `${Math.min(100, Math.max(0, inspection.required_percentage || 0))}%`,
                        backgroundColor: (inspection.required_percentage || 0) >= 80 ? '#28A745' : 
                                       (inspection.required_percentage || 0) >= 50 ? '#FFC107' : '#DC3545',
                        minWidth: (inspection.required_percentage || 0) > 0 ? '2%' : '0%'
                      }
                    ]} 
                  />
                </View>
                <ThemedText style={styles.requiredItemsText}>
                  {inspection.required_checked || 0} / {inspection.required_total || 0} ({inspection.required_percentage || 0}%)
                </ThemedText>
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
            </View>
          </View>
        )}

        {/* Inspection Attachments */}
        {inspection.attachments && inspection.attachments.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Inspection Attachments</ThemedText>
            <ScrollView 
              horizontal={true}
              showsHorizontalScrollIndicator={true}
              style={styles.attachmentsScrollView}
              contentContainerStyle={styles.attachmentsScrollContainer}
            >
              <View style={styles.attachmentsGrid}>
                {inspection.attachments.map((attachment) => (
                  <TouchableOpacity
                    key={attachment.attachment_id}
                    style={styles.attachmentContainer}
                    onPress={() => {
                      setSelectedImage(`${IMAGE_URLS.INSPECTION_ATTACHMENTS}/${attachment.image_path}`);
                      setImageViewerVisible(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: `${IMAGE_URLS.INSPECTION_ATTACHMENTS}/${attachment.image_path}` }}
                      style={styles.attachmentImage}
                      resizeMode="cover"
                    />
                    <View style={styles.attachmentInfo}>
                      <ThemedText style={styles.attachmentFileName} numberOfLines={2}>
                        {attachment.file_name}
                      </ThemedText>
                      <ThemedText style={styles.attachmentSize}>
                        {(attachment.file_size / 1024).toFixed(1)} KB
                      </ThemedText>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Unit Details */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Unit Details</ThemedText>
          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Unit:</ThemedText>
              <ThemedText style={styles.detailValue}>{inspection.unit_name || `Unit #${inspection.jny_unit_id}`}</ThemedText>
            </View>
            {inspection.driver_name && (
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Driver:</ThemedText>
                <ThemedText style={styles.detailValue}>{inspection.driver_name}</ThemedText>
              </View>
            )}
            {inspection.unit_details && (
              <>
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Make:</ThemedText>
                  <ThemedText style={styles.detailValue}>{inspection.unit_details.make}</ThemedText>
                </View>
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Type:</ThemedText>
                  <ThemedText style={styles.detailValue}>{inspection.unit_details.type}</ThemedText>
                </View>
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Color:</ThemedText>
                  <ThemedText style={styles.detailValue}>{inspection.unit_details.color}</ThemedText>
                </View>
              </>
            )}
            {inspection.odometer && (
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Odometer:</ThemedText>
                <ThemedText style={styles.detailValue}>{inspection.odometer.toLocaleString()} km</ThemedText>
              </View>
            )}
            {inspection.location && (
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Location:</ThemedText>
                <ThemedText style={styles.detailValue}>{inspection.location}</ThemedText>
              </View>
            )}
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Report Type:</ThemedText>
              <ThemedText style={styles.detailValue}>{inspection.report_type || 'Daily'}</ThemedText>
            </View>
          </View>
        </View>

        {/* Inspector Details */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Inspector Details</ThemedText>
          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Name:</ThemedText>
              <ThemedText style={styles.detailValue}>{inspection.inspector_name || `Inspector #${inspection.inspector_id}`}</ThemedText>
            </View>
            {inspection.inspector_details && (
              <>
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Employee No:</ThemedText>
                  <ThemedText style={styles.detailValue}>{inspection.inspector_details.employee_no}</ThemedText>
                </View>
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Email:</ThemedText>
                  <ThemedText style={styles.detailValue}>{inspection.inspector_details.email}</ThemedText>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Inspection Items */}
        {inspection.inspection_items && inspection.inspection_items.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Inspection Items</ThemedText>
            <View style={styles.itemsContainer}>
              {inspection.inspection_items.map((item) => (
                <View key={item.detail_id} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={styles.itemNameContainer}>
                      <ThemedText style={styles.itemName}>{item.item_name}</ThemedText>
                      {item.is_required && (
                        <View style={styles.requiredBadge}>
                          <ThemedText style={styles.requiredBadgeText}>REQUIRED</ThemedText>
                        </View>
                      )}
                    </View>
                    <View style={[styles.itemStatusBadge, { 
                      backgroundColor: item.is_present ? '#28A745' : '#DC3545' 
                    }]}>
                      <ThemedText style={styles.itemStatusText}>
                        {item.is_present ? 'PRESENT' : 'MISSING'}
                      </ThemedText>
                    </View>
                  </View>
                  <View style={styles.itemDetails}>
                    <View style={styles.itemDetailRow}>
                      <ThemedText style={styles.itemDetailLabel}>Code:</ThemedText>
                      <ThemedText style={styles.itemDetailValue}>{item.item_code}</ThemedText>
                    </View>
                    <View style={styles.itemDetailRow}>
                      <ThemedText style={styles.itemDetailLabel}>Condition:</ThemedText>
                      <ThemedText style={styles.itemDetailValue}>{item.condition_status}</ThemedText>
                    </View>
                    {item.remarks && (
                      <View style={styles.itemRemarks}>
                        <ThemedText style={styles.itemRemarksLabel}>Remarks:</ThemedText>
                        <ThemedText style={styles.itemRemarksText}>{item.remarks}</ThemedText>
                      </View>
                    )}
                    
                    {/* Display findings for this item */}
                    {item.findings && item.findings.length > 0 && (
                      <View style={styles.itemFindings}>
                        <ThemedText style={styles.itemFindingsTitle}>
                          {item.findings.length === 1 ? 'Finding' : 'Findings'} ({item.findings.length})
                        </ThemedText>
                        {item.findings.map((finding) => (
                          <View key={finding.finding_id} style={styles.itemFindingCard}>
                            <View style={styles.itemFindingHeader}>
                              <ThemedText style={styles.itemFindingType}>
                                {finding.finding_type.toUpperCase()}
                              </ThemedText>
                              <View style={[styles.itemPriorityBadge, { 
                                backgroundColor: getPriorityColor(finding.priority) 
                              }]}>
                                <ThemedText style={styles.itemPriorityText}>
                                  {finding.priority.toUpperCase()}
                                </ThemedText>
                              </View>
                            </View>
                            <ThemedText style={styles.itemFindingDescription}>
                              {finding.description}
                            </ThemedText>
                            {finding.action_taken && (
                              <View style={styles.itemActionTaken}>
                                <ThemedText style={styles.itemActionLabel}>Action Taken:</ThemedText>
                                <ThemedText style={styles.itemActionText}>{finding.action_taken}</ThemedText>
                              </View>
                            )}
                            <View style={styles.itemFindingFooter}>
                              <View style={[styles.itemFindingStatusBadge, { 
                                backgroundColor: finding.status === 'resolved' ? '#28A745' : '#FFC107' 
                              }]}>
                                <ThemedText style={styles.itemFindingStatusText}>
                                  {finding.status.toUpperCase()}
                                </ThemedText>
                              </View>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* General Findings */}
        {inspection.findings && inspection.findings.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>General Findings & Issues</ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Findings not linked to specific inspection items
            </ThemedText>
            <View style={styles.findingsContainer}>
              {inspection.findings.map((finding) => (
                <View key={finding.finding_id} style={styles.findingCard}>
                  <View style={styles.findingHeader}>
                    <ThemedText style={styles.findingType}>{finding.finding_type.toUpperCase()}</ThemedText>
                    <View style={[styles.priorityBadge, { 
                      backgroundColor: getPriorityColor(finding.priority) 
                    }]}>
                      <ThemedText style={styles.priorityText}>{finding.priority.toUpperCase()}</ThemedText>
                    </View>
                  </View>
                  <ThemedText style={styles.findingDescription}>{finding.description}</ThemedText>
                  {finding.action_taken && (
                    <View style={styles.actionTaken}>
                      <ThemedText style={styles.actionLabel}>Action Taken:</ThemedText>
                      <ThemedText style={styles.actionText}>{finding.action_taken}</ThemedText>
                    </View>
                  )}
                  <View style={styles.findingFooter}>
                    <View style={[styles.findingStatusBadge, { 
                      backgroundColor: finding.status === 'resolved' ? '#28A745' : '#FFC107' 
                    }]}>
                      <ThemedText style={styles.findingStatusText}>{finding.status.toUpperCase()}</ThemedText>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Remarks */}
        {inspection.remarks && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Remarks</ThemedText>
            <View style={styles.remarksCard}>
              <ThemedText style={styles.remarksText}>{inspection.remarks}</ThemedText>
            </View>
          </View>
        )}

        {/* Review Information */}
        {inspection.reviewed_by && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Review Information</ThemedText>
            <View style={styles.detailCard}>
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Reviewed By:</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {inspection.reviewer_details?.full_name || `Inspector #${inspection.reviewed_by}`}
                </ThemedText>
              </View>
              {inspection.reviewed_at && (
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Reviewed At:</ThemedText>
                  <ThemedText style={styles.detailValue}>{formatDate(inspection.reviewed_at)}</ThemedText>
                </View>
              )}
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Review Status:</ThemedText>
                <View style={[styles.reviewStatusBadge, { 
                  backgroundColor: getReviewStatusColor(inspection.review_status) 
                }]}>
                  <ThemedText style={styles.reviewStatusText}>{inspection.review_status.toUpperCase()}</ThemedText>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Image Viewer Modal */}
        <Modal
          visible={imageViewerVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setImageViewerVisible(false)}
        >
          <View style={styles.imageViewerOverlay}>
            <TouchableOpacity 
              style={styles.imageViewerBackground}
              activeOpacity={1}
              onPress={() => setImageViewerVisible(false)}
            >
              <View style={styles.imageViewerContent}>
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setImageViewerVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                
                {selectedImage ? (
                  <Image 
                    source={{ uri: selectedImage }} 
                    style={styles.fullScreenImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.noImageContainer}>
                    <Ionicons name="image-outline" size={120} color="#6B7280" />
                    <ThemedText style={styles.noImageText}>No Image Available</ThemedText>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </Modal>
      </ScrollView>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#DC3545',
  },
  scrollView: {
    flex: 1,
  },
  headerSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerInfo: {
    flex: 1,
    marginRight: 15,
  },
  unitName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  inspectorName: {
    fontSize: 16,
    opacity: 0.7,
  },
  statusBadges: {
    flexDirection: 'column',
    gap: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusLabelContainer: {
    alignItems: 'center',
    minWidth: 45,
  },
  statusLabel: {
    fontSize: 9,
    fontWeight: '500',
    color: '#666',
    textAlign: 'center',
    lineHeight: 11,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    minWidth: 65,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  reviewBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    minWidth: 65,
    alignItems: 'center',
  },
  reviewText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dateRow: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginTop: 12,
    gap: 8,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 14,
    opacity: 0.7,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detailLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemsContainer: {
    gap: 12,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  itemNameContainer: {
    flex: 1,
    flexDirection: 'column',
    gap: 4,
  },
  requiredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#007AFF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  requiredBadgeText: {
    fontSize: 8,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  itemStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 70,
    alignItems: 'center',
  },
  itemStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  itemDetails: {
    gap: 8,
  },
  itemDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemDetailLabel: {
    fontSize: 14,
    color: '#666',
  },
  itemDetailValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  itemRemarks: {
    marginTop: 8,
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
  },
  itemRemarksLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemRemarksText: {
    fontSize: 14,
    opacity: 0.8,
  },
  findingsContainer: {
    gap: 12,
  },
  findingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  findingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  findingType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC3545',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  findingDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  actionTaken: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  actionText: {
    fontSize: 14,
    opacity: 0.8,
  },
  findingFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  findingStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 70,
    alignItems: 'center',
  },
  findingStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  remarksCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  remarksText: {
    fontSize: 16,
    lineHeight: 24,
  },
  reviewStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 70,
    alignItems: 'center',
  },
  reviewStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  itemFindings: {
    marginTop: 12,
    gap: 8,
  },
  itemFindingsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC3545',
    marginBottom: 8,
  },
  itemFindingCard: {
    backgroundColor: '#FFF5F5',
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#DC3545',
  },
  itemFindingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemFindingType: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC3545',
  },
  itemPriorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 50,
    alignItems: 'center',
  },
  itemPriorityText: {
    fontSize: 8,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  itemFindingDescription: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
    color: '#333',
  },
  itemActionTaken: {
    backgroundColor: '#F8F9FA',
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
  },
  itemActionLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemActionText: {
    fontSize: 11,
    opacity: 0.8,
  },
  itemFindingFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  itemFindingStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  itemFindingStatusText: {
    fontSize: 8,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  requiredItemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  requiredItemsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  requiredItemsProgress: {
    gap: 8,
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
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  requiredItemsLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    paddingTop: 12,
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
    fontSize: 12,
    color: '#666',
  },
  // Attachment styles
  attachmentsGrid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 12,
    marginTop: 8,
  },
  attachmentsScrollContainer: {
    flexDirection: 'row',
  },
  attachmentsScrollView: {
    flexGrow: 0,
  },
  attachmentContainer: {
    width: 120,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    flexShrink: 0,
  },
  attachmentImage: {
    width: '100%',
    height: '70%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  attachmentInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 4,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  attachmentFileName: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  attachmentSize: {
    fontSize: 9,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  // Image Viewer Modal Styles
  imageViewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerContent: {
    position: 'relative',
    width: '90%',
    height: '80%',
    maxWidth: 400,
    maxHeight: 600,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  noImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noImageText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
});
