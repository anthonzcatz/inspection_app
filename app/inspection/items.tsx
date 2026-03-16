import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_ENDPOINTS, IMAGE_URLS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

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
  isLocal?: boolean; // Flag to indicate if image is local (not uploaded yet)
}

interface ChecklistItem {
  item_id: number;
  item_code: string;
  item_name: string;
  category: string;
  is_required?: boolean;
  is_checked?: boolean;
  condition_status?: string;
  remarks?: string;
  findings?: Finding[];
  sort_order?: number;
}

interface Finding {
  item_id: number;
  finding_type: 'defect' | 'recommendation';
  description: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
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

interface ReportType {
  rt_id: number;
  name: string;
  description: string;
}

export default function InspectionItemsPage() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const unitId = params.unitId ? parseInt(params.unitId as string) : 0;
  const plateNumber = params.plateNumber as string || '';
  const vehicleCode = params.vehicleCode as string || '';
  const rtId = params.rtId ? parseInt(params.rtId as string) : 0;

  const [unit, setUnit] = useState<Unit | null>(null);
  const [reportType, setReportType] = useState<ReportType | null>(null);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [driverName, setDriverName] = useState('');
  const [odometer, setOdometer] = useState('');
  const [location, setLocation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [findings, setFindings] = useState<Finding[]>([]);
  
  // Modal states
  const [remarkModalVisible, setRemarkModalVisible] = useState(false);
  const [findingModalVisible, setFindingModalVisible] = useState(false);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentItem, setCurrentItem] = useState<ChecklistItem | null>(null);
  const [currentFinding, setCurrentFinding] = useState<Finding | null>(null);
  const [currentFindingIndex, setCurrentFindingIndex] = useState<number>(-1);
  const [modalText, setModalText] = useState('');
  const [modalTitle, setModalTitle] = useState('');
  const [currentPriority, setCurrentPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [currentFindingType, setCurrentFindingType] = useState<'defect' | 'recommendation'>('defect');
  const [findingTypeDropdownVisible, setFindingTypeDropdownVisible] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchInspectionItems = async () => {
    if (!unitId || !rtId) {
      Alert.alert('Error', 'Missing required parameters');
      return;
    }

    try {
      const response = await fetch(`${API_ENDPOINTS.INSPECTION_SETUP}?unit_id=${unitId}&rt_id=${rtId}`);
      const data = await response.json();

      if (data.ok) {
        setUnit(data.unit);
        setReportType(data.report_types.find((rt: ReportType) => rt.rt_id === rtId) || null);
        // Sort checklist items by sort_order to ensure proper display order
        const sortedItems = (data.checklist_items || []).sort((a: ChecklistItem, b: ChecklistItem) => (a.sort_order || 0) - (b.sort_order || 0));
        setChecklistItems(sortedItems);
      } else {
        Alert.alert('Error', data.error || 'Failed to fetch inspection items');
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
    fetchInspectionItems();
  }, [unitId, rtId]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchInspectionItems();
  };

  const handleItemCheck = (item: ChecklistItem, checked: boolean) => {
    setChecklistItems(prev => 
      prev.map(i => 
        i.item_id === item.item_id 
          ? { 
              ...i, 
              is_checked: checked,
              condition_status: checked ? 'good' : 'missing',
              remarks: checked ? i.remarks : ''
            }
          : i
      )
    );
  };

  const handleConditionChange = (item: ChecklistItem, condition: string) => {
    // Only allow condition change if item is checked (present)
    if (!item.is_checked) return;
    
    setChecklistItems(prev => 
      prev.map(i => 
        i.item_id === item.item_id 
          ? { ...i, condition_status: condition }
          : i
      )
    );
  };

  const handleRemarkChange = (item: ChecklistItem, remark: string) => {
    // Only allow remarks if item is checked (present)
    if (!item.is_checked) return;
    
    setChecklistItems(prev => 
      prev.map(i => 
        i.item_id === item.item_id 
          ? { ...i, remarks: remark }
          : i
      )
    );
  };

  const openRemarkModal = (item: ChecklistItem) => {
    setCurrentItem(item);
    setModalText(item.remarks || '');
    setModalTitle(`Remarks for ${item.item_name}`);
    setRemarkModalVisible(true);
  };

  const saveRemark = () => {
    if (currentItem) {
      handleRemarkChange(currentItem, modalText);
      setRemarkModalVisible(false);
      setCurrentItem(null);
      setModalText('');
    }
  };

  const clearRemark = () => {
    if (currentItem) {
      handleRemarkChange(currentItem, '');
      setRemarkModalVisible(false);
      setCurrentItem(null);
      setModalText('');
    }
  };

  const handleAddFinding = (item: ChecklistItem) => {
    setCurrentItem(item);
    setCurrentFinding(null);
    setCurrentFindingIndex(-1);
    setModalText('');
    setCurrentPriority('medium');
    setCurrentFindingType('defect');
    setFindingTypeDropdownVisible(false);
    setModalTitle(`Add Finding for ${item.item_name}`);
    setFindingModalVisible(true);
  };

  const addFinding = () => {
    if (currentItem) {
      const newFinding: Finding = {
        item_id: currentItem.item_id,
        finding_type: currentFindingType,
        description: modalText,
        priority: currentPriority
      };
      setFindings(prev => [...prev, newFinding]);
      setFindingModalVisible(false);
      setFindingTypeDropdownVisible(false);
      setCurrentItem(null);
      setCurrentFinding(null);
      setCurrentFindingIndex(-1);
      setModalText('');
      setCurrentPriority('medium');
      setCurrentFindingType('defect');
    }
  };

  const openFindingTypeSelector = (type: 'defect' | 'recommendation') => {
    if (currentItem) {
      const newFinding: Finding = {
        item_id: currentItem.item_id,
        finding_type: type,
        description: modalText,
        priority: currentPriority
      };
      setFindings(prev => [...prev, newFinding]);
      setFindingModalVisible(false);
      setCurrentItem(null);
      setCurrentFinding(null);
      setModalText('');
      setCurrentPriority('medium');
    }
  };

  const handleEditFinding = (finding: Finding, index: number) => {
    setCurrentItem(null);
    setCurrentFinding(finding);
    setCurrentFindingIndex(index);
    setModalText(finding.description);
    setCurrentPriority(finding.priority || 'medium');
    setCurrentFindingType(finding.finding_type);
    setModalTitle('Edit Finding');
    setFindingModalVisible(true);
  };

  const updateFinding = () => {
    if (currentFinding && currentFindingIndex >= 0) {
      setFindings(prev => 
        prev.map((f, i) => 
          i === currentFindingIndex ? { ...f, description: modalText, finding_type: currentFindingType, priority: currentPriority } : f
        )
      );
      setFindingModalVisible(false);
      setFindingTypeDropdownVisible(false);
      setCurrentFinding(null);
      setCurrentFindingIndex(-1);
      setModalText('');
      setCurrentPriority('medium');
      setCurrentFindingType('defect');
    }
  };

  const deleteFinding = () => {
    if (currentFindingIndex >= 0) {
      setFindings(prev => prev.filter((_, i) => i !== currentFindingIndex));
      setFindingModalVisible(false);
      setFindingTypeDropdownVisible(false);
      setCurrentFinding(null);
      setCurrentFindingIndex(-1);
      setModalText('');
      setCurrentPriority('medium');
    }
  };

  const requestImagePermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to make this work!');
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    console.log('=== PICK IMAGE STARTED ===');
    setUploadingImage(true); // Start loading
    
    const hasPermission = await requestImagePermission();
    if (!hasPermission) {
      setUploadingImage(false); // Stop loading if no permission
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images, // Fixed: Use MediaTypeOptions instead of MediaType
        allowsEditing: false, // Disable editing for multiple selection
        allowsMultipleSelection: true, // Enable multiple selection
        quality: 0.8,
        selectionLimit: 10, // Limit to 10 images at once
      });

      console.log('Image picker result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        // Store selected images locally without uploading
        const newAttachments: Attachment[] = result.assets.map((asset) => ({
          attachment_id: Date.now() + Math.random(), // Temporary ID
          insp_id: 0,
          image_path: asset.uri, // Store local URI temporarily
          file_name: asset.fileName || `inspection_image_${Date.now()}.jpg`,
          file_size: asset.fileSize || 0,
          mime_type: asset.mimeType || 'image/jpeg',
          description: `Inspection image - ${new Date().toLocaleDateString()}`,
          uploaded_at: new Date().toISOString(),
          uploaded_by: user?.inspector_id || 0,
          isLocal: true, // Flag to indicate this is local
        }));
        
        console.log('New attachments to add:', newAttachments);
        setAttachments(prev => {
          console.log('Previous attachments:', prev);
          const updated = [...prev, ...newAttachments];
          console.log('Updated attachments:', updated);
          return updated;
        });
        
        Alert.alert('Images Added', `${result.assets.length} image(s) added to inspection. Images will be uploaded when you submit the inspection.`);
      }
    } catch (error) {
      console.error('Error picking images:', error);
      Alert.alert('Error', 'Failed to pick images');
    } finally {
      setUploadingImage(false); // Stop loading regardless of outcome
    }
  };

  const uploadLocalImages = async (inspId: number) => {
    console.log('=== UPLOAD LOCAL IMAGES STARTED ===');
    const localAttachments = attachments.filter(att => att.isLocal);
    console.log('Local attachments to upload:', localAttachments);
    const uploadedAttachments: Attachment[] = [];
    
    for (const attachment of localAttachments) {
      try {
        // For React Native, use FormData with URI object directly (no blob conversion needed)
        const formData = new FormData();
        formData.append('image', {
          uri: attachment.image_path,
          type: attachment.mime_type,
          name: attachment.file_name,
        } as any);
        formData.append('insp_id', inspId.toString());
        formData.append('description', attachment.description);

        console.log('Uploading image:', attachment.file_name, 'to:', API_ENDPOINTS.UPLOAD_ATTACHMENT);
        console.log('FormData prepared with insp_id:', inspId);

        const uploadResponse = await fetch(API_ENDPOINTS.UPLOAD_ATTACHMENT, {
          method: 'POST',
          body: formData,
        });

        console.log('Upload response status:', uploadResponse.status);
        console.log('Upload response headers:', uploadResponse.headers);

        // Get response text first to debug
        const responseText = await uploadResponse.text();
        console.log('Raw response:', responseText);

        // Try to parse as JSON
        let result;
        try {
          result = JSON.parse(responseText);
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          console.error('Response text that failed to parse:', responseText);
          throw new Error(`Server returned non-JSON response: ${responseText.substring(0, 200)}`);
        }
        
        if (result.ok) {
          uploadedAttachments.push({
            ...attachment,
            attachment_id: result.attachment_id,
            image_path: result.path,
            isLocal: false,
          });
          console.log('Successfully uploaded:', attachment.file_name);
        } else {
          console.error('Failed to upload image:', attachment.file_name, 'Error:', result.error);
        }
      } catch (error) {
        console.error('Error uploading image:', attachment.file_name, error);
      }
    }
    
    return uploadedAttachments;
  };

  const removeAttachment = (attachmentId: number) => {
    Alert.alert(
      'Remove Image',
      'Are you sure you want to remove this image?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setAttachments(prev => prev.filter(att => att.attachment_id !== attachmentId));
          },
        },
      ]
    );
  };

  const handleSubmitInspection = () => {
    if (!user?.inspector_id) {
      setErrorMessage('Inspector ID not found');
      setErrorModalVisible(true);
      return;
    }

    // Check if any items are checked
    const checkedItems = checklistItems.filter(item => item.is_checked);
    
    if (checkedItems.length === 0) {
      setErrorMessage('Please check at least one item to inspect, or submit with all items marked as missing.');
      setErrorModalVisible(true);
      return;
    }

    // Show confirmation modal
    setConfirmModalVisible(true);
  };

  const confirmSubmitInspection = async () => {
    if (!user?.inspector_id) {
      setErrorMessage('Inspector ID not found');
      setErrorModalVisible(true);
      return;
    }

    try {
      setSubmitting(true);

      // Calculate overall status based on items
      const conditionCounts = {
        good: 0,
        fair: 0,
        damaged: 0,
        for_repair: 0
      };
      
      const missingCount = checklistItems.filter(item => !item.is_checked).length;
      const totalCount = checklistItems.length;
      const presentCount = checklistItems.filter(item => item.is_checked).length;
      
      // Count conditions for checked items
      const checkedItems = checklistItems.filter(item => item.is_checked);
      checkedItems.forEach(item => {
        if (item.condition_status) {
          const status = item.condition_status.toLowerCase();
          if (conditionCounts.hasOwnProperty(status)) {
            conditionCounts[status as keyof typeof conditionCounts]++;
          }
        }
      });

      // Determine overall status with proper priority hierarchy
      let calculatedOverallStatus = 'good';
      const allMissing = (presentCount === 0);
      const missingRatio = totalCount > 0 ? missingCount / totalCount : 0;
      
      if (allMissing) {
        calculatedOverallStatus = 'for_repair';
      } else if (conditionCounts.damaged > 0) {
        calculatedOverallStatus = 'not_roadworthy';
      } else if (conditionCounts.for_repair > 0) {
        calculatedOverallStatus = 'for_repair';
      } else if (missingCount > 0) {
        if (missingRatio > 0.3) {
          calculatedOverallStatus = 'for_repair';
        } else {
          calculatedOverallStatus = conditionCounts.fair > 0 ? 'fair' : 'good';
        }
      } else if (conditionCounts.fair > 0) {
        calculatedOverallStatus = 'fair';
      }

      // First, submit the inspection without attachments
      const inspectionData = {
        inspector_id: user.inspector_id,
        unit_id: (unitId || '0').toString(),
        rt_id: (rtId || '0').toString(),
        driver_name: driverName,
        odometer: odometer ? parseFloat(odometer) : null,
        location: location,
        overall_status: calculatedOverallStatus,
        remarks: remarks,
        items: checklistItems.map((item: ChecklistItem) => ({
          item_id: item.item_id,
          is_present: item.is_checked ? 1 : 0,
          condition_status: item.condition_status || 'good',
          remarks: item.remarks || ''
        })),
        findings: findings,
        attachments: [] // Submit without attachments first
      };

      const response = await fetch(API_ENDPOINTS.INSPECTION_SUBMIT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(inspectionData)
      });

      const result = await response.json();

      if (result.ok) {
        // Set success immediately after inspection is saved
        setConfirmModalVisible(false);
        setSuccessModalVisible(true);
        
        // Upload images in background without blocking the UI
        uploadLocalImages(result.insp_id).then(uploadedImages => {
          console.log('Images uploaded after inspection submission:', uploadedImages);
          // Update attachments with real insp_id and mark as uploaded
          setAttachments(prev => prev.map(att => 
            att.isLocal ? { ...att, insp_id: result.insp_id, isLocal: false } : att
          ));
        }).catch(error => {
          console.error('Image upload failed but inspection was saved:', error);
        });
      } else {
        setErrorMessage(result.error || 'Failed to submit inspection');
        setErrorModalVisible(true);
      }
    } catch (error) {
      console.error('Submission error:', error);
      setErrorMessage('Network error occurred while submitting inspection');
      setErrorModalVisible(true);
    } finally {
      setSubmitting(false);
    }
  };

  const submitWithAllMissing = async () => {
    // Mark all items as missing
    setChecklistItems(prev => 
      prev.map(item => ({
        ...item,
        is_checked: false,
        condition_status: 'missing',
        remarks: ''
      }))
    );
    
    // Close the error modal first
    setErrorModalVisible(false);
    
    // Then show confirmation modal for the all-missing submission
    setConfirmModalVisible(true);
  };

  const ChecklistItemCard = ({ item }: { item: ChecklistItem }) => (
    <>
      <TouchableOpacity 
        style={styles.checklistItemCard}
        onPress={() => handleItemCheck(item, !item.is_checked)}
        activeOpacity={0.7}
      >
        <View style={styles.itemHeader}>
          <View style={styles.itemInfo}>
            <View style={styles.itemCodeRow}>
              <ThemedText style={styles.itemCode}>{item.item_code}</ThemedText>
              {item.is_required && (
                <View style={styles.requiredBadge}>
                  <ThemedText style={styles.requiredText}>REQUIRED</ThemedText>
                </View>
              )}
            </View>
            <ThemedText style={styles.itemName}>{item.item_name}</ThemedText>
            <ThemedText style={styles.categoryText}>{item.category}</ThemedText>
          </View>
          <View style={styles.checkboxContainer}>
            <ThemedText style={styles.isPresentLabel}>Is Present?</ThemedText>
            <View 
              style={[
                styles.checkbox,
                item.is_checked && styles.checkboxChecked
              ]}
            >
              {item.is_checked && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </View>
          </View>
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
            <ThemedText style={styles.remarkLabel}>Remarks: <ThemedText style={styles.optionalLabel}>(optional)</ThemedText></ThemedText>
            <TouchableOpacity 
              style={[
                styles.remarkInput, 
                item.remarks && styles.remarkInputFilled
              ]}
              onPress={() => {
                console.log('Remarks clicked for item:', item.item_name);
                openRemarkModal(item);
              }}
              activeOpacity={0.7}
            >
              <ThemedText style={[
                styles.remarkText,
                item.remarks && styles.remarkTextFilled
              ]}>
                {item.remarks || 'Tap to add remarks...'}
              </ThemedText>
              {item.remarks && (
                <Ionicons name="create" size={12} color="#6B7280" style={styles.editIcon} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.findingRow}>
            <ThemedText style={styles.findingLabel}>Findings: <ThemedText style={styles.optionalLabel}>(optional)</ThemedText></ThemedText>
            <TouchableOpacity 
              style={styles.addFindingButton}
              onPress={() => {
                console.log('Add Finding clicked for item:', item.item_name);
                handleAddFinding(item);
              }}
              activeOpacity={0.7}
            >
              <Ionicons 
                name="add-circle" 
                size={16} 
                color="#007AFF" 
              />
              <ThemedText style={styles.addFindingText}>
                Add Finding
              </ThemedText>
            </TouchableOpacity>
          </View>

          {findings.filter(f => f.item_id === item.item_id).map((finding, index) => {
            const findingIndex = findings.findIndex(f => f === finding);
            return (
              <TouchableOpacity 
                key={findingIndex} 
                style={styles.findingCard}
                onPress={() => {
                  console.log('Finding clicked:', finding);
                  handleEditFinding(finding, findingIndex);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.findingHeader}>
                  <TouchableOpacity 
                    style={styles.findingTypeTouchable}
                    onPress={() => {
                      console.log('Edit finding type:', finding);
                      handleEditFinding(finding, findingIndex);
                    }}
                  >
                    <View style={[
                      styles.findingTypeBadge,
                      finding.finding_type === 'defect' ? styles.defectBadge : styles.recommendationBadge
                    ]}>
                      <ThemedText style={styles.findingTypeText}>
                        {finding.finding_type.toUpperCase()}
                      </ThemedText>
                    </View>
                    <Ionicons name="create" size={12} color="#6B7280" style={styles.editIconSmall} />
                  </TouchableOpacity>
                  <ThemedText style={styles.findingPriority}>
                    Priority: {finding.priority?.toUpperCase() || 'MEDIUM'}
                  </ThemedText>
                </View>
                <ThemedText style={styles.findingDescription}>{finding.description}</ThemedText>
                <ThemedText style={styles.editHint}>Tap to edit or delete</ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      </TouchableOpacity>
    </>
  );

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="Inspection Items" 
        subtitle={unit ? `${unit.plate_number} - ${unit.vehicle_code}` : 'Loading...'}
        showBack={true}
        onBack={() => router.back()}
      />
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading inspection items...</ThemedText>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Odometer Input */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Unit Information</ThemedText>
            <View style={styles.odometerCard}>
              <View style={styles.driverRow}>
                <Ionicons name="person" size={20} color="#007AFF" />
                <ThemedText style={styles.driverLabel}>Driver Name: <ThemedText style={styles.optionalLabel}>(optional)</ThemedText></ThemedText>
              </View>
              <TextInput
                style={styles.driverInput}
                placeholder={'Enter driver name'}
                value={driverName}
                onChangeText={setDriverName}
                placeholderTextColor="#6B7280"
              />
              
              <View style={styles.odometerRow}>
                <Ionicons name="speedometer" size={20} color="#007AFF" />
                <ThemedText style={styles.odometerLabel}>Odometer Reading: <ThemedText style={styles.optionalLabel}>(optional)</ThemedText></ThemedText>
              </View>
              <TextInput
                style={styles.odometerInput}
                placeholder={'Enter odometer reading'}
                value={odometer}
                onChangeText={setOdometer}
                keyboardType="numeric"
                placeholderTextColor="#6B7280"
              />
              
              <View style={styles.locationRow}>
                <Ionicons name="location" size={20} color="#007AFF" />
                <ThemedText style={styles.locationLabel}>Location:</ThemedText>
              </View>
              <TextInput
                style={styles.locationInput}
                placeholder={'Enter inspection location'}
                value={location}
                onChangeText={setLocation}
                placeholderTextColor="#6B7280"
              />
              
              {/* Image Upload Section */}
              <View style={styles.imageSection}>
                <View style={styles.imageHeader}>
                  <ThemedText style={styles.imageLabel}>Inspection Images: <ThemedText style={styles.optionalLabel}>(optional)</ThemedText></ThemedText>
                  <TouchableOpacity 
                    style={[styles.addImageButton, uploadingImage && styles.addImageButtonDisabled]}
                    onPress={pickImage}
                    disabled={uploadingImage}
                  >
                    {uploadingImage ? (
                      <ActivityIndicator size="small" color="#007AFF" />
                    ) : (
                      <Ionicons name="camera" size={16} color="#007AFF" />
                    )}
                    <ThemedText style={[styles.addImageText, uploadingImage && styles.addImageTextDisabled]}>
                      {uploadingImage ? 'Loading...' : 'Add Images'}
                    </ThemedText>
                  </TouchableOpacity>
                </View>
                
                {attachments.length > 0 && (
                  <ScrollView 
                    horizontal={true}
                    showsHorizontalScrollIndicator={true}
                    style={styles.imageScrollView}
                    contentContainerStyle={styles.imageScrollContainer}
                  >
                    <View style={styles.imageGrid}>
                      {attachments.map((attachment) => (
                        <View key={attachment.attachment_id} style={styles.imageContainer}>
                          <Image
                            source={{ 
                              uri: attachment.isLocal 
                                ? attachment.image_path // Local URI
                                : `${IMAGE_URLS.INSPECTION_ATTACHMENTS}/${attachment.image_path}` // Server URL
                            }}
                            style={styles.attachmentImage}
                            resizeMode="cover"
                          />
                          <TouchableOpacity
                            style={styles.removeImageButton}
                            onPress={() => removeAttachment(attachment.attachment_id)}
                          >
                            <Ionicons name="close-circle" size={20} color="#FF3B30" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                )}
              </View>
            </View>
          </View>

          {/* Report Type Info */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Report Type</ThemedText>
            <View style={styles.reportTypeCard}>
              <ThemedText style={styles.reportTypeName}>{reportType?.name}</ThemedText>
              <ThemedText style={styles.reportTypeDescription}>{reportType?.description}</ThemedText>
            </View>
          </View>

          {/* Checklist Items */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Inspection Checklist</ThemedText>
            
            {checklistItems.length === 0 ? (
              <View style={styles.emptyChecklist}>
                <ThemedText style={styles.emptyText}>No checklist items found for this unit and report type.</ThemedText>
              </View>
            ) : (
              <>
                <View style={styles.checklistItems}>
                  {checklistItems.map((item) => (
                    <ChecklistItemCard key={item.item_id} item={item} />
                  ))}
                </View>
                
                {/* Remarks Section */}
                <View style={styles.section}>
                  <ThemedText style={styles.sectionTitle}>Inspection Remarks</ThemedText>
                  <View style={styles.remarksCard}>
                    <View style={styles.remarksHeader}>
                      <Ionicons name="create" size={20} color="#007AFF" />
                      <ThemedText style={styles.remarksLabel}>Additional Notes: <ThemedText style={styles.optionalLabel}>(optional)</ThemedText></ThemedText>
                    </View>
                    <TextInput
                      style={styles.remarksInput}
                      placeholder={'Enter any additional notes or remarks about this inspection...'}
                      value={remarks}
                      onChangeText={setRemarks}
                      multiline={true}
                      numberOfLines={4}
                      textAlignVertical="top"
                      placeholderTextColor="#6B7280"
                    />
                  </View>
                </View>
                
                {/* Submit Button Section */}
                <View style={styles.submitSection}>
                  <View style={styles.submitCard}>
                    <View style={styles.submitHeader}>
                      <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                      <ThemedText style={styles.submitTitle}>Ready to Submit</ThemedText>
                    </View>
                    <ThemedText style={styles.submitDescription}>
                      Review your inspection checklist and submit when complete
                    </ThemedText>
                    <TouchableOpacity 
                      style={styles.submitButton}
                      onPress={handleSubmitInspection}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      <ThemedText style={styles.submitButtonText}>Submit Inspection</ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      )}
      
      {/* Loading Modal */}
      <Modal
        transparent={true}
        visible={submitting}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={styles.loadingModalOverlay}>
          <View style={styles.loadingModalContent}>
            <ActivityIndicator size="large" color="#007AFF" />
            <ThemedText style={styles.loadingModalText}>Submitting inspection...</ThemedText>
            <ThemedText style={styles.loadingModalSubText}>Please wait while we save your data</ThemedText>
          </View>
        </View>
      </Modal>
      
      {/* Remarks Modal */}
      {remarkModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ThemedText style={styles.modalTitle}>{modalTitle}</ThemedText>
            <TextInput
              style={styles.modalInput}
              multiline
              numberOfLines={4}
              value={modalText}
              onChangeText={setModalText}
              placeholder={'Enter remarks...'}
              placeholderTextColor="#6B7280"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setRemarkModalVisible(false)}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              {currentItem?.remarks && (
                <TouchableOpacity 
                  style={[styles.modalButton, styles.clearButton]}
                  onPress={clearRemark}
                >
                  <ThemedText style={styles.clearButtonText}>Clear</ThemedText>
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveRemark}
              >
                <ThemedText style={styles.saveButtonText}>Save</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Finding Modal */}
      {findingModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ThemedText style={styles.modalTitle}>{modalTitle}</ThemedText>
            <TextInput
              style={styles.modalInput}
              multiline
              numberOfLines={4}
              value={modalText}
              onChangeText={setModalText}
              placeholder={'Enter finding description...'}
              placeholderTextColor="#6B7280"
            />
            
            {/* Type Selection */}
            <View style={styles.prioritySection}>
              <ThemedText style={styles.priorityLabel}>Priority:</ThemedText>
              <View style={styles.priorityButtons}>
                {(['low', 'medium', 'high', 'critical'] as const).map(priority => (
                  <TouchableOpacity
                    key={priority}
                    style={[
                      styles.priorityButton,
                      currentPriority === priority && styles.priorityButtonSelected
                    ]}
                    onPress={() => setCurrentPriority(priority)}
                  >
                    <ThemedText style={[
                      styles.priorityButtonText,
                      currentPriority === priority && styles.priorityButtonTextSelected
                    ]}>
                      {priority.toUpperCase()}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            {/* Type Selection */}
            <View style={styles.findingTypeSection}>
              <ThemedText style={styles.findingTypeLabel}>Finding Type:</ThemedText>
              <TouchableOpacity 
                style={styles.dropdownButton}
                onPress={() => setFindingTypeDropdownVisible(!findingTypeDropdownVisible)}
              >
                <ThemedText style={styles.dropdownButtonText}>
                  {currentFindingType.toUpperCase()}
                </ThemedText>
                <Ionicons 
                  name={findingTypeDropdownVisible ? "chevron-up" : "chevron-down"} 
                  size={16} 
                  color="#6B7280" 
                />
              </TouchableOpacity>
              
              {findingTypeDropdownVisible && (
                <View style={styles.dropdownMenu}>
                  <TouchableOpacity 
                    style={styles.dropdownItem}
                    onPress={() => {
                      setCurrentFindingType('defect');
                      setFindingTypeDropdownVisible(false);
                    }}
                  >
                    <ThemedText style={styles.dropdownItemText}>DEFECT</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.dropdownItem}
                    onPress={() => {
                      setCurrentFindingType('recommendation');
                      setFindingTypeDropdownVisible(false);
                    }}
                  >
                    <ThemedText style={styles.dropdownItemText}>RECOMMENDATION</ThemedText>
                  </TouchableOpacity>
                </View>
              )}
            </View>
            
            {currentFinding ? (
              // Edit mode
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setFindingModalVisible(false);
                    setFindingTypeDropdownVisible(false);
                  }}
                >
                  <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.deleteButton]}
                  onPress={deleteFinding}
                >
                  <ThemedText style={styles.deleteButtonText}>Delete</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={updateFinding}
                >
                  <ThemedText style={styles.saveButtonText}>Update</ThemedText>
                </TouchableOpacity>
              </View>
            ) : (
              // Add mode
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setFindingModalVisible(false);
                    setFindingTypeDropdownVisible(false);
                  }}
                >
                  <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={addFinding}
                >
                  <ThemedText style={styles.saveButtonText}>OK</ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Confirmation Modal */}
      {confirmModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.confirmationIconContainer}>
              <Ionicons name="checkmark-circle" size={48} color="#34C759" />
            </View>
            <ThemedText style={styles.modalTitle}>Submit Inspection</ThemedText>
            <ThemedText style={styles.confirmationMessage}>
              Are you sure you want to submit this inspection? This action cannot be undone.
            </ThemedText>
            <ThemedText style={styles.confirmationSubMessage}>
              {checklistItems.filter(item => item.is_checked).length} items checked • {findings.length} findings recorded
            </ThemedText>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setConfirmModalVisible(false)}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.confirmButton, submitting && styles.modalButtonDisabled]}
                onPress={confirmSubmitInspection}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <ThemedText style={styles.confirmButtonText}>Submit</ThemedText>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Error Modal */}
      {errorModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.errorIconContainer}>
              <Ionicons name="alert-circle" size={48} color="#FF3B30" />
            </View>
            <ThemedText style={styles.modalTitle}>Validation Error</ThemedText>
            <ThemedText style={styles.errorMessage}>
              {errorMessage}
            </ThemedText>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setErrorModalVisible(false)}
              >
                <ThemedText style={styles.cancelButtonText}>Go Back</ThemedText>
              </TouchableOpacity>
              {errorMessage.includes('check at least one item') && (
                <TouchableOpacity 
                  style={[styles.modalButton, styles.missingButton]}
                  onPress={submitWithAllMissing}
                >
                  <ThemedText style={styles.missingButtonText}>Submit All Missing</ThemedText>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Success Modal */}
      {successModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successIconContainer}>
              <Ionicons name="checkmark-circle" size={48} color="#34C759" />
            </View>
            <ThemedText style={styles.modalTitle}>Inspection Submitted</ThemedText>
            <ThemedText style={styles.successMessage}>
              Your inspection has been successfully submitted and saved.
            </ThemedText>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.successButton]}
                onPress={() => {
                  setSuccessModalVisible(false);
                  router.push('/(tabs)/dashboard');
                }}
              >
                <ThemedText style={styles.successButtonText}>Go to Dashboard</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
  section: {
    padding: 16,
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
  reportTypeCard: {
    backgroundColor: '#F0F8FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  reportTypeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  reportTypeDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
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
  itemCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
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
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  isPresentLabel: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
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
  conditionButtonDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E5E5EA',
    opacity: 0.6,
  },
  conditionButtonText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#6B7280',
  },
  conditionButtonTextSelected: {
    color: '#FFFFFF',
  },
  conditionButtonTextDisabled: {
    color: '#C7C7CC',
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
  optionalLabel: {
    fontSize: 12,
    fontWeight: '400',
    color: '#6B7280',
    fontStyle: 'italic',
  },
  remarkInput: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    backgroundColor: '#F9F9F9',
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  remarkInputFilled: {
    backgroundColor: '#F0F8FF',
    borderColor: '#007AFF',
  },
  remarkInputDisabled: {
    backgroundColor: '#F9F9F9',
    borderColor: '#E5E5EA',
    opacity: 0.6,
  },
  remarkText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  remarkTextFilled: {
    color: '#1A1A1A',
  },
  remarkTextDisabled: {
    color: '#C7C7CC',
  },
  editIcon: {
    marginLeft: 8,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#34C759',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginTop: 12,
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  submitSection: {
    paddingHorizontal: 4,
  },
  submitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: '#E8F5E8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  submitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  submitTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  submitDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  emptyChecklist: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Odometer styles
  odometerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  driverLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  driverInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  odometerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  odometerLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  odometerInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  locationLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  locationInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
    color: '#1A1A1A',
    flex: 1,
  },
  // Finding styles
  findingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  findingLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  addFindingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  addFindingText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#007AFF',
  },
  addFindingButtonDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E5E5EA',
    opacity: 0.6,
  },
  addFindingTextDisabled: {
    color: '#C7C7CC',
  },
  findingCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  findingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  findingTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  defectBadge: {
    backgroundColor: '#FFE5E5',
  },
  recommendationBadge: {
    backgroundColor: '#E5F5FF',
  },
  findingTypeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  findingPriority: {
    fontSize: 10,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  findingDescription: {
    fontSize: 14,
    color: '#1A1A1A',
    lineHeight: 18,
  },
  editHint: {
    fontSize: 10,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 4,
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
    color: '#1A1A1A',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
    width: '100%',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonDisabled: {
    opacity: 0.6,
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  clearButton: {
    backgroundColor: '#FFF3CD',
    borderWidth: 1,
    borderColor: '#FFEAA7',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#856404',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  defectButton: {
    backgroundColor: '#FFE5E5',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  defectButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FF3B30',
  },
  recommendationButton: {
    backgroundColor: '#E5F5FF',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  recommendationButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#007AFF',
  },
  // Priority styles
  prioritySection: {
    marginBottom: 16,
    width: '100%',
  },
  priorityLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  priorityButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
  },
  priorityButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
    minWidth: 70,
    alignItems: 'center',
    flex: 1,
  },
  priorityButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  priorityButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  priorityButtonTextSelected: {
    color: '#FFFFFF',
  },
  findingTypeTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  editIconSmall: {
    marginLeft: 4,
  },
  // Finding type display styles
  currentFindingTypeSection: {
    marginBottom: 16,
    alignItems: 'center',
  },
  currentFindingTypeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  currentFindingTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  currentFindingTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  findingTypeSection: {
    marginBottom: 16,
  },
  findingTypeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  findingTypeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  findingTypeButton: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  defectTypeButton: {
    borderColor: '#DC3545',
  },
  defectTypeButtonText: {
    color: '#DC3545',
  },
  recommendationTypeButton: {
    borderColor: '#007AFF',
  },
  recommendationTypeButtonText: {
    color: '#007AFF',
  },
  // Dropdown styles
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#F9F9F9',
    width: '100%',
  },
  dropdownButtonText: {
    fontSize: 16,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1000,
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    justifyContent: 'center',
  },
  dropdownItemText: {
    fontSize: 16,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  // Confirmation modal styles
  confirmationIconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  confirmationMessage: {
    fontSize: 16,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 22,
  },
  confirmationSubMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    fontStyle: 'italic',
  },
  confirmButton: {
    backgroundColor: '#34C759',
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  // Error modal styles
  errorIconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  errorMessage: {
    fontSize: 16,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  missingButton: {
    backgroundColor: '#FF9500',
  },
  missingButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  // Success modal styles
  successIconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  successMessage: {
    fontSize: 16,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  successButton: {
    backgroundColor: '#34C759',
  },
  successButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  // Image upload styles
  imageSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  imageHeader: {
    marginBottom: 16,
  },
  imageLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
    minWidth: 120,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addImageButtonDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E5E5EA',
    opacity: 0.7,
    shadowOpacity: 0,
  },
  addImageText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    textAlign: 'center',
  },
  addImageTextDisabled: {
    color: '#C7C7CC',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 12,
    marginTop: 12,
  },
  imageScrollView: {
    flexGrow: 0,
  },
  imageScrollContainer: {
    flexDirection: 'row',
  },
  imageContainer: {
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    flexShrink: 0,
  },
  attachmentImage: {
    width: '100%',
    height: '100%',
  },
  removeImageButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  // Remarks section styles
  remarksCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  remarksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  remarksLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  remarksInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
    color: '#1A1A1A',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  // Loading modal styles
  loadingModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    minWidth: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  loadingModalText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 16,
    textAlign: 'center',
  },
  loadingModalSubText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
});
