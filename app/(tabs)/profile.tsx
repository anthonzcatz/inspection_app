import { AppHeader } from '@/components/app-header';
import { SuccessModal } from '@/components/success-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { API_BASE_URL, API_ENDPOINTS, IMAGE_URLS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EmployeeProfile() {
  const insets = useSafeAreaInsets();
  const { user, logout, isLoading: authLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [refreshTimestamp, setRefreshTimestamp] = useState(0);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [showMpinModal, setShowMpinModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showGenderPicker, setShowGenderPicker] = useState(false);
  const [mpinData, setMpinData] = useState({
    oldMpin: '',
    newMpin: '',
    confirmMpin: '',
  });
  const [mpinValidation, setMpinValidation] = useState({
    oldMpinValid: null as boolean | null,
    oldMpinError: '',
    newMpinUnique: null as boolean | null,
    newMpinError: '',
  });
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordValidation, setPasswordValidation] = useState({
    oldPasswordValid: null as boolean | null,
    oldPasswordError: '',
  });
  const passwordVerificationTimer = useRef<number | null>(null);
  const [employeeData, setEmployeeData] = useState({
    name: 'Loading...',
    position: 'Loading...',
    department: 'Loading...',
    employeeId: 'Loading...',
    email: 'Loading...',
    joinDate: 'Loading...',
    user_img: '', // Add user_img field to state
    username: '',
    gender: '',
  });
  const [editedData, setEditedData] = useState({
    name: '',
    email: '',
    username: '',
    gender: '',
  });

  // Global state for real-time updates across all components
  const [globalImageUpdate, setGlobalImageUpdate] = useState(0);

  const ProfileItem = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
    <View style={styles.profileItem}>
      <View style={styles.profileIcon}>
        <Ionicons name={icon as any} size={20} color="#007AFF" />
      </View>
      <View style={styles.profileContent}>
        <ThemedText style={styles.profileLabel}>{label}</ThemedText>
        <ThemedText style={styles.profileValue}>{value}</ThemedText>
      </View>
    </View>
  );

  // Format date function (same as dashboard)
  const formatDate = (dateString: string) => {
    if (!dateString || dateString === 'Not specified') return 'Not specified';
    
    try {
      const date = new Date(dateString);
      
      if (isNaN(date.getTime())) {
        return 'Not specified';
      }
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[date.getMonth()];
      const day = String(date.getDate()).padStart(2, '0');
      const year = date.getFullYear();
      
      return `${month}, ${day}, ${year}`;
    } catch (error) {
      return 'Not specified';
    }
  };

  // Get employee image URL (same as dashboard)
  const getEmployeeImageUrl = () => {
    // Prioritize employeeData for real-time updates, fallback to auth context
    const userImg = employeeData.user_img;
    console.log('Profile: getEmployeeImageUrl called - user_img:', userImg, 'employeeData:', employeeData);
    
    if (userImg && userImg.trim() !== '') {
      const imageUrl = `${IMAGE_URLS.USER_IMAGES}/${userImg}`;
      console.log('Profile: Getting image URL:', imageUrl, 'global update:', globalImageUpdate);
      return imageUrl;
    }
    console.log('Profile: No user_img found, returning undefined');
    return undefined;
  };

  // Fetch employee data from API
  const fetchEmployeeData = async () => {
    if (!user?.inspector_id) return;
    
    try {
      console.log('Profile: Fetching inspector data for inspector_id:', user.inspector_id);
      
      // Fetch from inspector profile endpoint
      const response = await fetch(`${API_ENDPOINTS.INSPECTOR_PROFILE}?inspector_id=${user.inspector_id}`);
      const data = await response.json();
      
      if (data.ok && data.inspector) {
        const inspector = data.inspector;
        console.log('Profile: Inspector data fetched:', inspector);
        
        setEmployeeData({
          name: inspector.full_name || user?.username || 'Unknown Inspector',
          position: String(inspector.role ?? 'Inspector'),
          department: 'Inspection Department',
          employeeId: inspector.employee_no ? `INS-${inspector.employee_no}` : 'INS-000',
          email: String(inspector.email ?? 'Not specified'),
          joinDate: formatDate(inspector.created_at || 'Not specified'),
          user_img: inspector.image_path || '', // Use image_path from database
          username: String(inspector.username ?? user?.username ?? ''),
          gender: String(inspector.gender ?? (user as any)?.gender ?? 'Not specified'),
        });
        console.log('Fetched employee data - gender:', String(inspector.gender ?? (user as any)?.gender ?? 'Not specified'));
      } else {
        console.error('Profile: Failed to fetch inspector data:', data.error);
        // Fallback to auth context data
        setEmployeeData({
          name: user?.full_name || user?.username || 'Unknown Inspector',
          position: String(user?.role ?? 'Inspector'),
          department: 'Inspection Department',
          employeeId: user?.employee_no ? `INS-${String(user.employee_no)}` : 'INS-000',
          email: String(user?.email ?? 'Not specified'),
          joinDate: formatDate(user?.created_at || 'Not specified'),
          user_img: '',
          username: String(user?.username ?? ''),
          gender: String((user as any)?.gender ?? 'Not specified'),
        });
      }
    } catch (error) {
      console.error('Profile: Failed to fetch employee data:', error);
      // Fallback to auth context data
      setEmployeeData({
        name: user?.full_name || user?.username || 'Unknown Inspector',
        position: String(user?.role ?? 'Inspector'),
        department: 'Inspection Department',
        employeeId: user?.employee_no ? `INS-${String(user.employee_no)}` : 'INS-000',
        email: String(user?.email ?? 'Not specified'),
        joinDate: formatDate(user?.created_at || 'Not specified'),
        user_img: '',
        username: String(user?.username || ''),
        gender: String((user as any)?.gender || 'Not specified'),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchEmployeeData();
    }
  }, [user, authLoading]);

  const handleChangePassword = () => {
    setShowPasswordModal(true);
  };

  const handleChangeMpin = () => {
    setShowMpinModal(true);
  };

  const validateMpin = (mpin: string) => {
    return /^\d{4}$/.test(mpin);
  };

  const verifyOldMpin = async (mpin: string) => {
    if (!validateMpin(mpin)) {
      setMpinValidation(prev => ({
        ...prev,
        oldMpinValid: false,
        oldMpinError: 'MPIN must be 4 digits only'
      }));
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/verify_mpin.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inspector_id: user?.inspector_id,
          mpin: mpin,
        }),
      });

      const result = await response.json();
      
      if (result.ok) {
        setMpinValidation(prev => ({
          ...prev,
          oldMpinValid: true,
          oldMpinError: ''
        }));
      } else {
        setMpinValidation(prev => ({
          ...prev,
          oldMpinValid: false,
          oldMpinError: result.error || 'MPIN verification failed'
        }));
      }
    } catch (error) {
      setMpinValidation(prev => ({
        ...prev,
        oldMpinValid: false,
        oldMpinError: 'Failed to verify MPIN'
      }));
    }
  };

  const checkMpinUniqueness = async (mpin: string) => {
    if (!validateMpin(mpin)) {
      setMpinValidation(prev => ({
        ...prev,
        newMpinUnique: false,
        newMpinError: 'MPIN must be 4 digits only'
      }));
      return;
    }

    if (mpin === mpinData.oldMpin) {
      setMpinValidation(prev => ({
        ...prev,
        newMpinUnique: false,
        newMpinError: 'New MPIN must be different from current MPIN'
      }));
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/check_mpin_unique.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mpin: mpin,
          inspector_id: user?.inspector_id,
        }),
      });

      const result = await response.json();
      
      if (result.unique) {
        setMpinValidation(prev => ({
          ...prev,
          newMpinUnique: true,
          newMpinError: ''
        }));
      } else {
        setMpinValidation(prev => ({
          ...prev,
          newMpinUnique: false,
          newMpinError: 'This MPIN is already used by another user'
        }));
      }
    } catch (error) {
      setMpinValidation(prev => ({
        ...prev,
        newMpinUnique: false,
        newMpinError: 'Failed to check MPIN availability'
      }));
    }
  };

  const handleMpinSubmit = async () => {
    // Validate input
    if (!mpinData.oldMpin || !mpinData.newMpin || !mpinData.confirmMpin) {
      Alert.alert('Error', 'All fields are required');
      return;
    }

    if (!validateMpin(mpinData.oldMpin) || !validateMpin(mpinData.newMpin) || !validateMpin(mpinData.confirmMpin)) {
      Alert.alert('Error', 'MPIN must be 4 digits only');
      return;
    }

    if (mpinData.newMpin !== mpinData.confirmMpin) {
      Alert.alert('Error', 'New MPIN and confirmation do not match');
      return;
    }

    if (mpinData.oldMpin === mpinData.newMpin) {
      Alert.alert('Error', 'New MPIN must be different from old MPIN');
      return;
    }

    // Check validations
    if (!mpinValidation.oldMpinValid) {
      Alert.alert('Error', 'Current MPIN verification failed');
      return;
    }

    if (!mpinValidation.newMpinUnique) {
      Alert.alert('Error', 'New MPIN is not available');
      return;
    }

    try {
      setUpdating(true);
      
      const response = await fetch(`${API_BASE_URL}/change_mpin.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inspector_id: user?.inspector_id,
          old_mpin: mpinData.oldMpin,
          new_mpin: mpinData.newMpin,
        }),
      });

      const result = await response.json();
      
      if (result.ok) {
        Alert.alert('Success', 'MPIN changed successfully!', [
          { text: 'OK', onPress: () => {
            setShowMpinModal(false);
            setMpinData({ oldMpin: '', newMpin: '', confirmMpin: '' });
            setMpinValidation({ oldMpinValid: null, oldMpinError: '', newMpinUnique: null, newMpinError: '' });
          }}
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to change MPIN');
      }
    } catch (error) {
      console.error('MPIN change error:', error);
      Alert.alert('Error', 'Failed to change MPIN. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const verifyOldPassword = async (password: string) => {
    if (!password) {
      setPasswordValidation(prev => ({
        ...prev,
        oldPasswordValid: false,
        oldPasswordError: 'Password is required'
      }));
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/verify_password.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inspector_id: user?.inspector_id,
          password: password,
        }),
      });

      const result = await response.json();
      
      if (result.ok) {
        setPasswordValidation(prev => ({
          ...prev,
          oldPasswordValid: true,
          oldPasswordError: ''
        }));
      } else {
        setPasswordValidation(prev => ({
          ...prev,
          oldPasswordValid: false,
          oldPasswordError: result.error || 'Password verification failed'
        }));
      }
    } catch (error) {
      setPasswordValidation(prev => ({
        ...prev,
        oldPasswordValid: false,
        oldPasswordError: 'Failed to verify password'
      }));
    }
  };

  const handlePasswordSubmit = async () => {
    // Check validations
    if (!passwordValidation.oldPasswordValid) {
      Alert.alert('Error', 'Current password verification failed');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Alert.alert('Error', 'New password and confirmation do not match');
      return;
    }

    if (passwordData.oldPassword === passwordData.newPassword) {
      Alert.alert('Error', 'New password must be different from old password');
      return;
    }

    try {
      setUpdating(true);
      
      const response = await fetch(`${API_BASE_URL}/change_password.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inspector_id: user?.inspector_id,
          old_password: passwordData.oldPassword,
          new_password: passwordData.newPassword,
        }),
      });

      const result = await response.json();
      
      if (result.ok) {
        Alert.alert('Success', 'Password changed successfully!', [
          { text: 'OK', onPress: () => {
            setShowPasswordModal(false);
            setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
          }}
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to change password');
      }
    } catch (error) {
      console.error('Password change error:', error);
      Alert.alert('Error', 'Failed to change password. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  // Image update flow
  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  };

  const requestMediaLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  };

  const uploadImage = async (uri: string) => {
    try {
      setUpdating(true);
      console.log('Starting image upload for URI:', uri);
      
      // Create FormData with proper format
      const form = new FormData();
      // Generate filename with timestamp: user_{bio_id}_{timestamp}.jpg
      const timestamp = Date.now();
      const fileName = `inspector_${user?.inspector_id || '1'}_${timestamp}.jpg`;
      
      console.log('Generated filename:', fileName);
      
      // Add image file with correct format for React Native
      form.append('image', {
        uri: uri,
        type: 'image/jpeg',
        name: fileName,
      } as any);
      form.append('inspector_id', String(user?.inspector_id || ''));
      form.append('filename', fileName); // Add filename for backend reference

      console.log('Uploading to:', API_ENDPOINTS.UPLOAD_IMAGE);
      
      const res = await fetch(API_ENDPOINTS.UPLOAD_IMAGE, {
        method: 'POST',
        body: form,
      });
      
      console.log('Upload response status:', res.status);
      console.log('Upload response headers:', res.headers);
      
      // Get response text first for debugging
      const responseText = await res.text();
      console.log('Raw upload response:', responseText);
      
      // Try to parse as JSON
      let json;
      try {
        json = JSON.parse(responseText);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        console.error('Response text that failed to parse:', responseText);
        throw new Error(`Server returned non-JSON response: ${responseText.substring(0, 200)}`);
      }
      
      console.log('Parsed upload response:', json);
      
      if (!json?.ok) {
        throw new Error(json?.error || 'Upload failed');
      }

      // Update employee table with the new filename
      console.log('Updating employee table with image filename...');
      
      // Skip separate database update since upload_image.php now handles it
      console.log('Database update handled by upload_image.php');
      
      setSelectedImage(null);
      
      // Force refresh the employee data to get the updated image
      console.log('Fetching updated employee data...');
      await fetchEmployeeData();
      
      // Trigger global image update for all components
      const newGlobalTimestamp = Date.now();
      setGlobalImageUpdate(newGlobalTimestamp);
      setRefreshTimestamp(newGlobalTimestamp);
      
      // Image update is now handled by the auth context
      // The dashboard will detect changes automatically through the auth context
      console.log('Global image update triggered:', newGlobalTimestamp);
      
      console.log('Global image update triggered:', newGlobalTimestamp);
      
      // Wait a moment for the state to update
      setTimeout(() => {
        const imageUrl = getEmployeeImageUrl();
        console.log('Final image URL after update:', imageUrl);
        Alert.alert('Success', 'Profile photo updated');
      }, 500);
    } catch (e) {
      console.error('uploadImage error:', e);
      Alert.alert('Error', `Failed to update image: ${e instanceof Error ? e.message : 'Unknown error'}`);
    } finally {
      setUpdating(false);
    }
  };

  const pickImageFromCamera = async () => {
    try {
      const granted = await requestCameraPermission();
      if (!granted) {
        Alert.alert('Permission required', 'Camera permission is required.');
        return;
      }
      
      console.log('Launching camera...');
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      
      console.log('Camera result:', result);
      
      if (!result.canceled && result.assets?.[0]?.uri) {
        console.log('Image selected from camera:', result.assets[0].uri);
        setSelectedImage(result.assets[0].uri);
        await uploadImage(result.assets[0].uri);
      } else {
        console.log('Camera operation cancelled or failed');
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to open camera');
    }
  };

  const pickImageFromGallery = async () => {
    try {
      const granted = await requestMediaLibraryPermission();
      if (!granted) {
        Alert.alert('Permission required', 'Gallery permission is required.');
        return;
      }
      
      console.log('Launching gallery...');
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      
      console.log('Gallery result:', result);
      
      if (!result.canceled && result.assets?.[0]?.uri) {
        console.log('Image selected from gallery:', result.assets[0].uri);
        setSelectedImage(result.assets[0].uri);
        await uploadImage(result.assets[0].uri);
      } else {
        console.log('Gallery operation cancelled or failed');
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Error', 'Failed to open gallery');
    }
  };

  const showImagePickerOptions = () => {
    Alert.alert('Update Profile Picture', 'Choose a source', [
      { text: 'Camera', onPress: pickImageFromCamera },
      { text: 'Gallery', onPress: pickImageFromGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // Start editing profile
  const handleEditProfile = () => {
    console.log('Opening edit modal - current gender:', employeeData.gender);
    setEditing(true);
    setEditedData({
      name: employeeData.name,
      email: employeeData.email,
      username: employeeData.username,
      gender: employeeData.gender,
    });
    console.log('Set editedData gender to:', employeeData.gender);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditing(false);
    setSelectedImage(null);
    setEditedData({
      name: '',
      email: '',
      username: '',
      gender: '',
    });
  };

  // Update profile data (without image upload for now)
  const updateProfile = async () => {
    setUpdating(true);
    
    try {
      // Update profile data
      const updateData = {
        bio_id: user?.inspector_id,
        name: editedData.name,
        email: editedData.email,
        username: editedData.username,
        gender: editedData.gender,
      };

      const response = await fetch(`${API_BASE_URL}/update_profile_info.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();
      
      if (result.ok) {
        Alert.alert('Success', 'Profile updated successfully!', [
          { text: 'OK', onPress: () => {
            setEditing(false);
            setSelectedImage(null);
            fetchEmployeeData(); // Refresh data
          }}
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const onRefresh = () => {
    try {
      setRefreshing(true);
      fetchEmployeeData().finally(() => {
        setRefreshing(false);
      });
    } catch (error) {
      console.error('Failed to refresh profile:', error);
      setRefreshing(false);
    }
  };

  // Use 'any' for now so TS won't complain before Expo Router regenerates types for new routes
  const goTo = (path: any) => router.push(path as any);
  const handleMenuPress = () => {
    router.push('/modal');
  };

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
                console.log('Profile: Logout completed');
                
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

  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="Profile" 
        subtitle="Inspector Profile"
        showLogout={true}
        onLogout={handleLogout}
        onMenuPress={handleMenuPress}
      />
      
      <ScrollView style={styles.scrollView} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity 
              style={styles.avatarTouchable}
              onPress={() => setImageViewerVisible(true)}
              disabled={!getEmployeeImageUrl() && !selectedImage}
            >
              <View style={styles.avatar}>
                {(() => {
                  console.log('Profile: Avatar render - selectedImage:', selectedImage);
                  console.log('Profile: Avatar render - getEmployeeImageUrl():', getEmployeeImageUrl());
                  console.log('Profile: Avatar render - employeeData.user_img:', employeeData.user_img);
                  
                  if (selectedImage) {
                    console.log('Profile: Rendering selectedImage');
                    return <Image source={{ uri: selectedImage }} style={styles.avatarImage} />;
                  } else if (getEmployeeImageUrl()) {
                    console.log('Profile: Rendering getEmployeeImageUrl');
                    return (
                      <Image 
                        source={{ 
                          uri: `${getEmployeeImageUrl()}?t=${globalImageUpdate || refreshTimestamp}`
                        }} 
                        style={styles.avatarImage} 
                        onError={(e) => console.log('Profile: Image failed to load', e)}
                        onLoad={() => console.log('Profile: Image loaded successfully')}
                      />
                    );
                  } else {
                    console.log('Profile: Rendering default icon');
                    return <Ionicons name="person" size={60} color="#FFFFFF" />;
                  }
                })()}
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editAvatarButton} onPress={showImagePickerOptions}>
              <Ionicons name="camera" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <ThemedText style={styles.profileName}>{employeeData.name}</ThemedText>
          <ThemedText style={styles.profilePosition}>{employeeData.position}</ThemedText>
          <View style={styles.statusBadge}>
            <ThemedText style={styles.statusText}>Active</ThemedText>
          </View>
        </View>

        {/* Personal Information */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Personal Information</ThemedText>
          <ProfileItem icon="person-outline" label="Full Name" value={editing ? editedData.name : employeeData.name} />
          <ProfileItem icon="mail-outline" label="Email" value={editing ? editedData.email : employeeData.email} />
          <ProfileItem icon="person-outline" label="Username" value={editing ? editedData.username : employeeData.username} />
          <ProfileItem icon="transgender-outline" label="Gender" value={editing ? editedData.gender : employeeData.gender} />
        </View>

        {/* Work Information */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Work Information</ThemedText>
          <ProfileItem icon="card-outline" label="Employee ID" value={employeeData.employeeId} />
          <ProfileItem icon="briefcase-outline" label="Position" value={employeeData.position} />
          <ProfileItem icon="business-outline" label="Department" value={employeeData.department} />
          <ProfileItem icon="calendar-outline" label="Join Date" value={employeeData.joinDate} />
        </View>



        {/* Actions */}
        <View style={styles.actionsSection}>
          <TouchableOpacity style={styles.actionButton} onPress={handleEditProfile}>
            <Ionicons name="create-outline" size={20} color="#007AFF" />
            <ThemedText style={styles.actionButtonText}>Edit Profile</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={handleChangePassword}>
            <Ionicons name="lock-closed-outline" size={20} color="#007AFF" />
            <ThemedText style={styles.actionButtonText}>Change Password</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={handleChangeMpin}>
            <Ionicons name="key-outline" size={20} color="#007AFF" />
            <ThemedText style={styles.actionButtonText}>Change MPIN</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#FFE8E8' }]} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
            <ThemedText style={[styles.actionButtonText, { color: '#FF3B30' }]}>Logout</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
      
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
              ) : getEmployeeImageUrl() ? (
                <Image 
                  source={{ 
                    uri: `${getEmployeeImageUrl()}?t=${globalImageUpdate || refreshTimestamp}`
                  }} 
                  style={styles.fullScreenImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.noImageContainer}>
                  <Ionicons name="person" size={120} color="#6B7280" />
                  <ThemedText style={styles.noImageText}>No Profile Picture</ThemedText>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
      
      <SuccessModal 
        visible={showSuccessModal}
        message="Logout success"
        loading={true}
      />
      
      {/* MPIN Change Modal */}
      <Modal
        visible={showMpinModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowMpinModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change MPIN</Text>
              <TouchableOpacity onPress={() => setShowMpinModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Current MPIN</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    mpinValidation.oldMpinValid === true && styles.textInputValid,
                    mpinValidation.oldMpinValid === false && styles.textInputInvalid
                  ]}
                  placeholder="Enter current 4-digit MPIN"
                  value={mpinData.oldMpin}
                  onChangeText={(text) => {
                    const cleanText = text.replace(/\D/g, '').slice(0, 4);
                    setMpinData(prev => ({ ...prev, oldMpin: cleanText }));
                    setMpinValidation(prev => ({ ...prev, oldMpinValid: null, oldMpinError: '' }));
                    
                    // Auto-verify when 4 digits are entered
                    if (cleanText.length === 4) {
                      verifyOldMpin(cleanText);
                    }
                  }}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
                {mpinValidation.oldMpinValid === true && (
                  <Text style={styles.validationSuccess}>✓ Current MPIN verified</Text>
                )}
                {mpinValidation.oldMpinValid === false && mpinValidation.oldMpinError && (
                  <Text style={styles.validationError}>✗ {mpinValidation.oldMpinError}</Text>
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>New MPIN</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    mpinValidation.newMpinUnique === true && styles.textInputValid,
                    mpinValidation.newMpinUnique === false && styles.textInputInvalid
                  ]}
                  placeholder="Enter new 4-digit MPIN"
                  value={mpinData.newMpin}
                  onChangeText={(text) => {
                    const cleanText = text.replace(/\D/g, '').slice(0, 4);
                    setMpinData(prev => ({ ...prev, newMpin: cleanText }));
                    setMpinValidation(prev => ({ ...prev, newMpinUnique: null, newMpinError: '' }));
                    
                    // Check uniqueness when 4 digits are entered
                    if (cleanText.length === 4) {
                      checkMpinUniqueness(cleanText);
                    }
                  }}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
                {mpinValidation.newMpinUnique === true && (
                  <Text style={styles.validationSuccess}>✓ MPIN is available</Text>
                )}
                {mpinValidation.newMpinUnique === false && mpinValidation.newMpinError && (
                  <Text style={styles.validationError}>✗ {mpinValidation.newMpinError}</Text>
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm New MPIN</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Confirm new 4-digit MPIN"
                  value={mpinData.confirmMpin}
                  onChangeText={(text) => setMpinData(prev => ({ ...prev, confirmMpin: text.replace(/\D/g, '').slice(0, 4) }))}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
              </View>
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowMpinModal(false);
                  setMpinData({ oldMpin: '', newMpin: '', confirmMpin: '' });
                  setMpinValidation({ oldMpinValid: null, oldMpinError: '', newMpinUnique: null, newMpinError: '' });
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleMpinSubmit}
                disabled={updating}
              >
                <Text style={styles.submitButtonText}>
                  {updating ? 'Updating...' : 'Update MPIN'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      
      {/* Edit Profile Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editing}
        onRequestClose={handleCancelEdit}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={handleCancelEdit}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter full name"
                  value={editedData.name}
                  onChangeText={(text) => setEditedData(prev => ({ ...prev, name: text }))}
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter email"
                  value={editedData.email}
                  onChangeText={(text) => setEditedData(prev => ({ ...prev, email: text }))}
                  keyboardType="email-address"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Username</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter username"
                  value={editedData.username}
                  onChangeText={(text) => setEditedData(prev => ({ ...prev, username: text }))}
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Gender</Text>
                <View style={styles.pickerContainer}>
                  <TouchableOpacity
                    style={styles.pickerButton}
                    onPress={() => setShowGenderPicker(true)}
                  >
                    <Text style={styles.pickerText}>{editedData.gender || 'Select Gender'}</Text>
                    <Ionicons name="chevron-down" size={20} color="#666" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCancelEdit}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={updateProfile}
                disabled={updating}
              >
                <Text style={styles.submitButtonText}>
                  {updating ? 'Updating...' : 'Update Profile'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Gender Picker Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showGenderPicker}
        onRequestClose={() => setShowGenderPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Gender</Text>
              <TouchableOpacity onPress={() => setShowGenderPicker(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.pickerOption}
              onPress={() => {
                setEditedData(prev => ({ ...prev, gender: 'Male' }));
                setShowGenderPicker(false);
              }}
            >
              <Text style={styles.pickerOptionText}>Male</Text>
              {editedData.gender === 'Male' && (
                <Ionicons name="checkmark" size={20} color="#007AFF" />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pickerOption}
              onPress={() => {
                setEditedData(prev => ({ ...prev, gender: 'Female' }));
                setShowGenderPicker(false);
              }}
            >
              <Text style={styles.pickerOptionText}>Female</Text>
              {editedData.gender === 'Female' && (
                <Ionicons name="checkmark" size={20} color="#007AFF" />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pickerOption}
              onPress={() => {
                setEditedData(prev => ({ ...prev, gender: 'Other' }));
                setShowGenderPicker(false);
              }}
            >
              <Text style={styles.pickerOptionText}>Other</Text>
              {editedData.gender === 'Other' && (
                <Ionicons name="checkmark" size={20} color="#007AFF" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Password Change Modal */}
      <Modal
        visible={showPasswordModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Current Password</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    passwordValidation.oldPasswordValid === true && styles.textInputValid,
                    passwordValidation.oldPasswordValid === false && styles.textInputInvalid
                  ]}
                  placeholder="Enter current password"
                  value={passwordData.oldPassword}
                  onChangeText={(text) => {
                    setPasswordData(prev => ({ ...prev, oldPassword: text }));
                    setPasswordValidation(prev => ({ ...prev, oldPasswordValid: null, oldPasswordError: '' }));
                    
                    // Clear existing timer
                    if (passwordVerificationTimer.current) {
                      clearTimeout(passwordVerificationTimer.current);
                    }
                    
                    // Start new timer - verify when user stops typing (800ms delay)
                    passwordVerificationTimer.current = setTimeout(() => {
                      if (text.length > 0) {
                        verifyOldPassword(text);
                      }
                    }, 800);
                  }}
                  secureTextEntry
                />
                {passwordValidation.oldPasswordValid === true && (
                  <Text style={styles.validationSuccess}>✓ Current password verified</Text>
                )}
                {passwordValidation.oldPasswordValid === false && passwordValidation.oldPasswordError && (
                  <Text style={styles.validationError}>✗ {passwordValidation.oldPasswordError}</Text>
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>New Password</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter new password"
                  value={passwordData.newPassword}
                  onChangeText={(text) => setPasswordData(prev => ({ ...prev, newPassword: text }))}
                  secureTextEntry
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm New Password</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Confirm new password"
                  value={passwordData.confirmPassword}
                  onChangeText={(text) => setPasswordData(prev => ({ ...prev, confirmPassword: text }))}
                  secureTextEntry
                />
              </View>
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowPasswordModal(false);
                  setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
                  setPasswordValidation({ oldPasswordValid: null, oldPasswordError: '' });
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handlePasswordSubmit}
                disabled={updating}
              >
                <Text style={styles.submitButtonText}>
                  {updating ? 'Updating...' : 'Update Password'}
                </Text>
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
    backgroundColor: '#F8F9FA',
  },
  scrollView: {
    flex: 1,
  },
  profileHeader: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  avatarTouchable: {
    borderRadius: 60,
    overflow: 'hidden',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#000000',
  },
  profilePosition: {
    fontSize: 16,
    opacity: 0.8,
    marginBottom: 10,
    color: '#000000',
  },
  statusBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#000000',
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  profileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  profileContent: {
    flex: 1,
  },
  profileLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 2,
    color: '#000000',
  },
  profileValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
  },
  actionsSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 30,
    borderRadius: 12,
    padding: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    marginBottom: 10,
  },
  actionButtonText: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
  },
  quickLinksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  quickLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  quickLinkText: {
    fontSize: 14,
    color: '#000000',
    fontWeight: '500',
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
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
  },
  modalBody: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#000000',
    backgroundColor: '#F9FAFB',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  submitButton: {
    backgroundColor: '#007AFF',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  // Validation styles
  textInputValid: {
    borderColor: '#34C759',
    backgroundColor: '#F0FFF4',
  },
  textInputInvalid: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  validationSuccess: {
    fontSize: 12,
    color: '#34C759',
    marginTop: 4,
    fontWeight: '500',
  },
  validationError: {
    fontSize: 12,
    color: '#FF3B30',
    marginTop: 4,
    fontWeight: '500',
  },
  // Picker styles
  pickerContainer: {
    marginBottom: 20,
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
  },
  pickerText: {
    fontSize: 16,
    color: '#000000',
  },
  pickerModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '80%',
    maxWidth: 300,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#000000',
  },
});
