import { AppHeader } from '@/components/app-header';
import { SuccessModal } from '@/components/success-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ActivityItem } from '@/components/ui/activity-item';
import { API_ENDPOINTS, IMAGE_URLS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';
import { cachedFetch, debounce } from '@/utils/api-optimization';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EmployeeDashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout, isLoading: authLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    stats: {
      inspections_today: 0,
      inspections_weekly: 0,
      inspections_monthly: 0,
      inspections_quarterly: 0,
      pending_review: 0,
      completed_inspections: 0,
      issues_found: 0,
      assigned_units: 0,
      units_to_inspect_today: 0,
      units_to_inspect_weekly: 0,
      units_to_inspect_monthly: 0,
      units_to_inspect_quarterly: 0
    },
    recent_activities: []
  });

  // Optimized dashboard data fetch with caching
  const fetchDashboardData = useCallback(async () => {
    if (!user?.inspector_id) {
      console.log('Dashboard: No inspector_id available');
      return;
    }

    try {
      setDashboardLoading(true);
      console.log('Dashboard: Fetching data for inspector_id:', user.inspector_id);
      
      const cacheKey = `dashboard_${user.inspector_id}`;
      const response = await cachedFetch(
        `${API_ENDPOINTS.DASHBOARD}?inspector_id=${user.inspector_id}`,
        {},
        cacheKey,
        2 * 60 * 1000 // 2 minutes cache
      );
      
      const data = await response.json();
      
      if (data.ok) {
        console.log('Dashboard: Data fetched successfully:', data);
        setDashboardData({
          stats: data.stats,
          recent_activities: data.recent_activities || []
        });
      } else {
        console.error('Dashboard: API error:', data.error);
        Alert.alert('Error', 'Failed to load dashboard data');
      }
    } catch (error) {
      console.error('Dashboard: Fetch error:', error);
      Alert.alert('Error', 'Network error while loading dashboard');
    } finally {
      setDashboardLoading(false);
    }
  }, [user?.inspector_id]);

  // Memoized date formatting function
  const formatDate = useCallback((dateString: string) => {
    if (!dateString || dateString === 'Not specified') return 'Not specified';
    
    try {
      const date = new Date(dateString);
      
      if (isNaN(date.getTime())) {
        console.log('Invalid date string:', dateString);
        return 'Not specified';
      }
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[date.getMonth()];
      const day = String(date.getDate()).padStart(2, '0');
      const year = date.getFullYear();
      
      const formattedDate = `${month}, ${day}, ${year}`;
      console.log('Formatted date:', dateString, '→', formattedDate);
      
      return formattedDate;
    } catch (error) {
      console.error('Error formatting date:', dateString, error);
      return 'Not specified';
    }
  }, []);

  // Memoized service calculation function
  const calculateService = useCallback((dateHired: string) => {
    if (!dateHired || dateHired === 'Not specified') return 'Not specified';
    
    const hireDate = new Date(dateHired);
    const today = new Date();
    
    let years = today.getFullYear() - hireDate.getFullYear();
    let months = today.getMonth() - hireDate.getMonth();
    
    if (months < 0) {
      years--;
      months += 12;
    }
    
    if (years === 0) {
      return `${months} month${months !== 1 ? 's' : ''}`;
    } else if (months === 0) {
      return `${years} year${years !== 1 ? 's' : ''}`;
    } else {
      return `${years} year${years !== 1 ? 's' : ''}, ${months} month${months !== 1 ? 's' : ''}`;
    }
  }, []);
  
  const [employeeData, setEmployeeData] = useState({
    name: 'Loading...',
    position: 'Employee',
    department: 'General Department',
    employeeId: 'EMP-000',
    joinDate: 'Not specified',
    joinDateFormatted: 'Not specified',
    serviceYears: 'Not specified',
    status: 'Active',
    email: 'Not specified',
    contact: 'Not specified',
    address: 'Not specified',
    subDepartment: 'None',
    dailyRate: 'Not specified',
    user_img: '', // Add user_img field for real-time updates
  });

  // State for forcing re-render when image updates
  const [imageUpdateTrigger, setImageUpdateTrigger] = useState(0);

  useEffect(() => {
    // Only initialize when auth context is done loading
    if (authLoading) {
      console.log('Dashboard: Auth context still loading...');
      return;
    }

    // Initialize employee data when user is available
    const initializeEmployeeData = async () => {
      console.log('Dashboard: Initializing data, user available:', !!user);
      console.log('Dashboard: Auth loading complete:', !authLoading);
      
      try {
        if (user) {
          console.log('Dashboard: User data available:', user);
          
          // Try to fetch inspector profile data to get image_path
          try {
            if (user?.inspector_id) {
              console.log('Dashboard: Fetching inspector profile for inspector_id:', user.inspector_id);
              const response = await fetch(`${API_ENDPOINTS.INSPECTOR_PROFILE}?inspector_id=${user.inspector_id}`);
              const data = await response.json();
              
              if (data.ok && data.inspector) {
                const inspector = data.inspector;
                console.log('Dashboard: Inspector data fetched:', inspector);
                
                const newEmployeeData = {
                  name: inspector.full_name || user?.username || 'Unknown Inspector',
                  position: String(inspector.role ?? 'Inspector'),
                  department: 'Inspection Department',
                  employeeId: inspector.employee_no ? `INS-${inspector.employee_no}` : 'INS-000',
                  joinDate: user?.created_at || 'Not specified',
                  joinDateFormatted: formatDate(user?.created_at || 'Not specified'),
                  serviceYears: calculateService(user?.created_at || 'Not specified'),
                  status: user?.status === 1 ? 'Active' : 'Inactive',
                  email: String(user?.email ?? 'Not specified'),
                  contact: 'Not specified',
                  address: 'Not specified',
                  subDepartment: 'None',
                  dailyRate: 'Not specified',
                  user_img: inspector.image_path || '', // Use image_path from database
                  inspector_id: user?.inspector_id || null
                };
                
                console.log('Dashboard: Setting employee data:', newEmployeeData);
                setEmployeeData(newEmployeeData);
                return; // Exit early since we got the data
              }
            }
          } catch (error) {
            console.error('Dashboard: Failed to fetch inspector profile:', error);
          }
          
          // Fallback to auth context data
          const newEmployeeData = {
            name: user?.full_name || user?.username || 'Unknown Inspector',
            position: String(user?.role ?? 'Inspector'),
            department: 'Inspection Department',
            employeeId: user?.employee_no ? `INS-${String(user.employee_no)}` : 'INS-000',
            joinDate: user?.created_at || 'Not specified',
            joinDateFormatted: formatDate(user?.created_at || 'Not specified'),
            serviceYears: calculateService(user?.created_at || 'Not specified'),
            status: user?.status === 1 ? 'Active' : 'Inactive',
            email: String(user?.email ?? 'Not specified'),
            contact: 'Not specified',
            address: 'Not specified',
            subDepartment: 'None',
            dailyRate: 'Not specified',
            user_img: '', // No image available
            inspector_id: user?.inspector_id || null
          };
          
          console.log('Dashboard: Setting fallback employee data:', newEmployeeData);
          setEmployeeData(newEmployeeData);
        } else {
          console.log('Dashboard: No user data available, keeping defaults');
        }
      } catch (error) {
        console.error('Dashboard: Error in initializeEmployeeData:', error);
      } finally {
        // Always set loading to false
        setLoading(false);
      }
    };

    // Initialize immediately when auth is ready
    initializeEmployeeData();
    
    // Fetch dashboard data after employee data is set
    if (user?.inspector_id) {
      fetchDashboardData();
    }

    // Add timeout fallback to prevent infinite loading
    const timeout = setTimeout(() => {
      if (loading) {
        console.log('Dashboard: Timeout reached, forcing loading to false');
        setLoading(false);
      }
    }, 10000); // 10 second timeout

    return () => clearTimeout(timeout);
  }, [user, authLoading]);

  // Memoized stats configuration with proper typing
  const statsConfig = useMemo(() => [
    { label: 'Assigned Units', value: '0', icon: 'list-outline', color: '#007AFF', key: 'assigned_units' },
    { label: 'Units to Inspect Today', value: '0', icon: 'car-outline', color: '#007AFF', key: 'units_to_inspect_today' },
    { label: 'Units to Inspect This Week', value: '0', icon: 'calendar-outline', color: '#34C759', key: 'units_to_inspect_weekly' },
    { label: 'Units to Inspect This Month', value: '0', icon: 'calendar-number-outline', color: '#FF9500', key: 'units_to_inspect_monthly' },
    { label: 'Units to Inspect This Quarter', value: '0', icon: 'bar-chart-outline', color: '#5856D6', key: 'units_to_inspect_quarterly' },
    { label: 'Inspections Today', value: '0', icon: 'search-outline', color: '#007AFF', key: 'inspections_today' },
    { label: 'Weekly Reports', value: '0', icon: 'calendar-outline', color: '#34C759', key: 'inspections_weekly' },
    { label: 'Monthly Reports', value: '0', icon: 'calendar-number-outline', color: '#FF9500', key: 'inspections_monthly' },
    { label: 'Quarterly Reports', value: '0', icon: 'bar-chart-outline', color: '#5856D6', key: 'inspections_quarterly' },
    { label: 'Pending Review', value: '0', icon: 'time-outline', color: '#FF3B30', key: 'pending_review' },
    { label: 'Approved', value: '0', icon: 'checkmark-circle-outline', color: '#34C759', key: 'completed_inspections' },
    { label: 'Finding Issues Found', value: '0', icon: 'warning-outline', color: '#FF9500', key: 'issues_found' },
  ] as const, []);

  // Memoized stats with dynamic values and proper typing
  const stats = useMemo(() => 
    statsConfig.map((stat: any) => ({
      ...stat,
      value: String(dashboardData.stats[stat.key as keyof typeof dashboardData.stats] || 0)
    })),
    [statsConfig, dashboardData.stats]
  );

  // Memoized announcements data
  const announcements = useMemo(() => [
    { id: 1, title: 'Inspection Protocol Update', message: 'New safety inspection guidelines effective immediately', date: 'Feb 15, 2024', priority: 'high' },
    { id: 2, title: 'Equipment Maintenance', message: 'Scheduled maintenance for inspection tools on March 15', date: 'Feb 10, 2024', priority: 'medium' },
  ], []);

  // Memoized recent activities
  const recentActivities = useMemo(() => 
    dashboardData.recent_activities || [],
    [dashboardData.recent_activities]
  );

  const handleMenuPress = () => {
    router.push('/modal');
  };

  const handleNavigate = (screen: any) => {
    router.push(screen);
  };

  const handleLogout = async () => {
    console.log('Dashboard: Logout button pressed');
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
              console.log('Dashboard: Logout confirmed');
              // Show success modal FIRST
              setShowSuccessModal(true);
              
              // Wait 2.5 seconds to show modal, THEN logout and navigate
              setTimeout(async () => {
                await logout();
                console.log('Dashboard: Logout completed');
                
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

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    router.replace('/');
  };

  // Debounced refresh function
  const debouncedRefresh = useCallback(debounce(() => {
    setRefreshing(true);
    console.log('Dashboard: Manual refresh triggered');
    refreshEmployeeData();
    fetchDashboardData().finally(() => {
      setRefreshing(false);
    });
  }, 300), [fetchDashboardData]);

  const onRefresh = () => {
    debouncedRefresh();
  };

  // Get employee image URL
  const getEmployeeImageUrl = () => {
    // Check both employeeData state and auth context for real-time updates
    const userImg = employeeData.user_img;
    console.log('Dashboard: getEmployeeImageUrl called - user_img:', userImg, 'employeeData:', employeeData);
    
    if (userImg && userImg.trim() !== '') {
      const imageUrl = `${IMAGE_URLS.USER_IMAGES}/${userImg}`;
      console.log('Dashboard: Getting image URL:', imageUrl, 'update trigger:', imageUpdateTrigger);
      return imageUrl;
    }
    console.log('Dashboard: No user_img found, returning undefined');
    return undefined;
  };

  // State for tracking image updates
  const [lastImageUpdate, setLastImageUpdate] = useState<string | null>(null);

  // Function to refresh employee data
  const refreshEmployeeData = async () => {
    if (!user?.inspector_id) return;
    
    try {
      console.log('Dashboard: Refreshing employee data for inspector_id:', user.inspector_id);
      const response = await fetch(`${API_ENDPOINTS.INSPECTOR_PROFILE}?inspector_id=${user.inspector_id}`);
      const data = await response.json();
      
      if (data.ok && data.inspector) {
        const inspector = data.inspector;
        console.log('Dashboard: Refreshed inspector data:', inspector);
        
        setEmployeeData(prev => ({
          ...prev,
          user_img: inspector.image_path || '',
        }));
        
        setImageUpdateTrigger(Date.now());
        console.log('Dashboard: Employee data refreshed successfully');
      }
    } catch (error) {
      console.error('Dashboard: Failed to refresh employee data:', error);
    }
  };

  // Listen for global image updates from profile
  useEffect(() => {
    const interval = setInterval(() => {
      // Check if we need to refresh data (triggered by profile image upload)
      const currentTime = Date.now();
      const timeSinceLastUpdate = lastImageUpdate ? currentTime - parseInt(lastImageUpdate) : Infinity;
      
      // If it's been less than 2 seconds since last update trigger, refresh data
      if (timeSinceLastUpdate < 2000 && timeSinceLastUpdate > 0) {
        console.log('Dashboard: Detected recent image update, refreshing data...');
        refreshEmployeeData();
        setLastImageUpdate(null); // Reset to avoid multiple refreshes
      }
    }, 1000); // Check every second

    return () => clearInterval(interval);
  }, [imageUpdateTrigger, lastImageUpdate]);

  // Memoized StatCard with animation
  const MemoizedStatCard = useMemo(() => {
    return ({ item, index }: { item: any; index: number }) => {
      const opacity = useSharedValue(0);

      useEffect(() => {
        opacity.value = withDelay(index * 100, withTiming(1, { duration: 600 }));
      }, [index, opacity]);

      const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
      }));

      return (
        <Animated.View style={[animatedStyle, styles.statCard, { borderLeftColor: item.color }]}>
          <View style={styles.statIcon}>
            <Ionicons name={item.icon as any} size={24} color={item.color} />
          </View>
          <ThemedText style={styles.statValue}>{item.value}</ThemedText>
          <ThemedText style={styles.statLabel}>{item.label}</ThemedText>
        </Animated.View>
      );
    };
  }, []);



  return (
    <ThemedView style={styles.container}>
      <AppHeader 
        title="Inspector Dashboard" 
        subtitle="Dashboard" 
        showLogout={true}
        onLogout={handleLogout}
        onMenuPress={handleMenuPress}
      />
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading dashboard...</ThemedText>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Employee Info Card */}
          <View style={styles.employeeCard}>
            <View style={styles.employeeHeader}>
              <View style={styles.avatar}>
                {getEmployeeImageUrl() ? (
                  <Image 
                    source={{ 
                      uri: `${getEmployeeImageUrl()}?t=${imageUpdateTrigger}`
                    }} 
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
                <TouchableOpacity onPress={() => router.push('/profile')}>
                  <ThemedText style={styles.viewProfile}>View</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
            
            {/* Compact Details */}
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

        {/* Stats Grid */}
        <View style={styles.statsContainer}>
          <ThemedText style={styles.sectionTitle}>Inspector Statistics</ThemedText>
          {dashboardLoading ? (
            <View style={styles.statsLoadingContainer}>
              <ActivityIndicator size="small" color="#007AFF" />
              <ThemedText style={styles.loadingText}>Loading statistics...</ThemedText>
            </View>
          ) : (
            <View style={styles.statsGrid}>
              {stats.map((item: any, index: number) => (
                <MemoizedStatCard key={index} item={item} index={index} />
              ))}
            </View>
          )}
        </View>

        {/* Recent Activities */}
        <View style={styles.activitiesContainer}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>Recent Activities</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/inspections')}>
              <ThemedText style={styles.viewAllText}>View All</ThemedText>
            </TouchableOpacity>
          </View>
          {dashboardLoading ? (
            <View style={styles.activitiesLoadingContainer}>
              <ActivityIndicator size="small" color="#007AFF" />
              <ThemedText style={styles.loadingText}>Loading activities...</ThemedText>
            </View>
          ) : recentActivities.length > 0 ? (
            <ScrollView 
              style={styles.activitiesScrollContainer}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled={true}
            >
              <View style={styles.activitiesList}>
                {recentActivities.map((activity: any, index: number) => (
                  <ActivityItem key={`activity-${index}`} activity={activity} />
                ))}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="document-outline" size={48} color="#9CA3AF" />
              <ThemedText style={styles.emptyStateText}>No recent activities</ThemedText>
              <ThemedText style={styles.emptyStateSubtext}>Your inspection activities will appear here</ThemedText>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          <ThemedText style={styles.sectionTitle}>Quick Actions</ThemedText>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity style={styles.quickActionButton} onPress={() => router.push('/(tabs)/inspections')}>
              <Ionicons name="list-outline" size={24} color="#007AFF" />
              <ThemedText style={styles.quickActionText}>View Inspections</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionButton} onPress={() => router.push('/assigned-inspections')}>
              <Ionicons name="car-outline" size={24} color="#007AFF" />
              <ThemedText style={styles.quickActionText}>View Assigned</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionButton} onPress={() => router.push('/modal')}>
              <Ionicons name="bar-chart-outline" size={24} color="#007AFF" />
              <ThemedText style={styles.quickActionText}>Reports</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionButton} onPress={() => router.push('/profile')}>
              <Ionicons name="person-outline" size={24} color="#007AFF" />
              <ThemedText style={styles.quickActionText}>Profile</ThemedText>
            </TouchableOpacity>
          </View>
        </View>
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
    // For web compatibility
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.04)',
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
  viewProfile: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 14,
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
  statsContainer: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
    color: '#1A1A1A',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    // For web compatibility
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.04)',
    alignItems: 'center',
  },
  statIcon: {
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
    color: '#1A1A1A',
  },
  statLabel: {
    fontSize: 13,
    opacity: 0.7,
    color: '#6B7280',
    textAlign: 'center',
  },
  activitiesContainer: {
    margin: 16,
  },
  activitiesScrollContainer: {
    maxHeight: 300,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewAllText: {
    color: '#007AFF',
    fontSize: 15,
    fontWeight: '600',
  },
  activitiesList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    // For web compatibility
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.04)',
  },
  activityItem: {
    flexDirection: 'row',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  activityIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#1A1A1A',
  },
  activityDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  activityDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  announcementsContainer: {
    margin: 16,
  },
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
    // For web compatibility
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.04)',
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
  quickActionsContainer: {
    margin: 16,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    // For web compatibility
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.04)',
  },
  quickActionText: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  // Loading containers
  statsLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  activitiesLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  // Empty state styles
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    // For web compatibility
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.04)',
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
});
