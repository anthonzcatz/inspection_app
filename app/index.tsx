import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Keyboard, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { loginStyles } from '@/assets/images/css/login-styles';
import { ThemedText } from '@/components/themed-text';
import { API_ENDPOINTS } from '@/config/api';
import { useAuth } from '@/contexts/auth-context';

export default function LoginScreen() {
  const { login, logout } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mpin, setMpin] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [loginMode, setLoginMode] = useState<'mpin' | 'credentials'>('mpin');
  
  const mpinRef = useRef<TextInput>(null);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [shakeAnim] = useState(new Animated.Value(0));
  
  // Memoized animation values to prevent recreation
  const animationValues = useMemo(() => ({
    fadeAnim: new Animated.Value(1),
    scaleAnim: new Animated.Value(1),
    slideAnim: new Animated.Value(0)
  }), []);

  // Load saved login mode preference
  useEffect(() => {
    const loadLoginMode = async () => {
      try {
        const savedMode = await AsyncStorage.getItem('login_mode');
        if (savedMode === 'credentials' || savedMode === 'mpin') {
          setLoginMode(savedMode);
        }
      } catch (error) {
        console.log('Failed to load login mode:', error);
      }
    };
    
    loadLoginMode();
  }, []);

  // Save login mode preference when changed
  // Memoized login mode save function
  const saveLoginMode = useCallback(async (mode: 'mpin' | 'credentials') => {
    try {
      await AsyncStorage.setItem('login_mode', mode);
      setLoginMode(mode);
      setErrorMessage('');
      setUsername('');
      setPassword('');
      setMpin('');
    } catch (error) {
      console.log('Failed to save login mode:', error);
    }
  }, []);

  // Optimized keyboard listeners with proper cleanup
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', (e: any) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // Check if user is already logged in and redirect
  // useEffect(() => {
  //   const checkAuth = async () => {
  //     try {
  //       const stored = await AsyncStorage.getItem('auth_user');
  //       if (stored) {
  //         const user = JSON.parse(stored);
  //         if (user && user.user_id) {
  //           // User is logged in, redirect to dashboard
  //           router.replace('/employee/dashboard');
  //         }
  //       }
  //     } catch (e) {
  //       console.log('No stored auth found');
  //     }
  //   };
  //   
  //   checkAuth();
  // }, []);

  // Memoized shake animation function
  const shake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  // Auto-submit when MPIN is complete
  useEffect(() => {
    if (loginMode === 'mpin' && mpin.length === 4 && !loading && !submitted) {
      setSubmitted(true);
      handleLogin();
    }
  }, [mpin.length, loading, submitted, loginMode]);

  // Reset submitted flag if MPIN is cleared
  useEffect(() => {
    if (mpin.length < 4) {
      setSubmitted(false);
    }
  }, [mpin.length]);

  // Clear error message when inputs change
  useEffect(() => {
    if ((loginMode === 'mpin' && mpin.length > 0) || 
        (loginMode === 'credentials' && (username.length > 0 || password.length > 0))) {
      setErrorMessage('');
    }
  }, [mpin, username, password, loginMode]);

  const handleLogin = async () => {
    if (loginMode === 'credentials') {
      if (!username || !password) {
        Alert.alert('Missing details', 'Please enter your username and password.');
        return;
      }
    } else {
      if (mpin.length !== 4) {
        Alert.alert('Missing details', 'Please enter your 4-digit MPIN.');
        return;
      }
    }
    
    setLoading(true);
    
    try {
      const url = API_ENDPOINTS.LOGIN;
      console.log('Login attempt to URL:', url);

      const requestBody = loginMode === 'credentials' 
        ? { username, password }
        : { mpin };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      console.log('Login response status:', res.status);
      const data = await res.json().catch(() => null);
      console.log('Login response data:', data);

      if (!res.ok || !data?.ok) {
        const code = data?.error ?? 'LOGIN_FAILED';
        console.log('Login failed with code:', code);
        setLoading(false);
        
        console.log('About to show alert for:', code);
        if (code === 'ACCOUNT_DISABLED') {
          Alert.alert('Account Inactive', 'Please contact the admin.');
          console.log('Account Inactive alert shown');
        } else {
          setErrorMessage(loginMode === 'credentials' ? 'Invalid username or password' : 'Invalid MPIN');
          if (loginMode === 'mpin') {
            setMpin('');
            shake();
          }
          console.log('Login failed alert shown');
        }
        return;
      }

      const loggedInUserData = data.user;
      setUserData(loggedInUserData);
      setErrorMessage('');
      await login(loggedInUserData);
      setShowSuccessModal(true);
      
      // Auto-navigate after 2 seconds
      setTimeout(() => {
        setShowSuccessModal(false);
        router.replace('/dashboard');
      }, 2000);
      
    } catch (e) {
      console.error('Login error:', e);
      const errorMessage = e instanceof Error ? e.message : 'Unknown error occurred';
      console.error('Error details:', {
        message: errorMessage,
        stack: e instanceof Error ? e.stack : 'No stack trace',
        url: API_ENDPOINTS.LOGIN,
        loginMode,
        ...(loginMode === 'credentials' ? { username } : { mpin })
      });
      
      setLoading(false);
      console.log('About to show network error alert');
      Alert.alert('Network Error', `Cannot connect to server. Please check your internet connection and try again.`);
      console.log('Network error alert shown');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={loginStyles.container}>
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          flexGrow: 1, 
          justifyContent: 'center',
          paddingTop: keyboardHeight > 0 && loginMode === 'credentials' ? 60 : 0,
          paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 15
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={loginStyles.contentWrapper}>
      {/* Logo at the top */}
      <View style={loginStyles.logoContainer}>
        <Image
          source={require('../assets/images/logo.png')}
          style={loginStyles.logoImage}
          contentFit="contain"
        />
      </View>
      
      {/* Welcome text below logo */}
      <View style={loginStyles.welcomeContainer}>
        <ThemedText style={loginStyles.title}>Vehicle Inspections</ThemedText>
        <ThemedText style={loginStyles.subtitle}>Inspector Sign In</ThemedText>
      </View>
      
      <View style={loginStyles.form}>
        {/* Username/Password Fields */}
        {loginMode === 'credentials' ? (
          <>
            {errorMessage ? <ThemedText style={{color: 'red', textAlign: 'center', marginBottom: 10}}>{errorMessage}</ThemedText> : null}
            <View style={loginStyles.inputContainer}>
              <ThemedText style={loginStyles.inputIcon}>👤</ThemedText>
              <TextInput
                style={loginStyles.inputWithIcon}
                placeholder="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholderTextColor="#999"
              />
            </View>
            
            <View key="password-container" style={loginStyles.inputContainer}>
              <ThemedText style={loginStyles.inputIcon}>🔒</ThemedText>
              <TextInput
                style={loginStyles.inputWithIcon}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholderTextColor="#999"
              />
              {password.length > 0 ? (
                <TouchableOpacity 
                  key="eye-icon"
                  style={loginStyles.eyeIcon} 
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <ThemedText style={loginStyles.eyeIconText}>
                    {showPassword ? "🙈" : "👁️"}
                  </ThemedText>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        ) : (
          /* MPIN Field with Custom Keyboard */
          <>
            <View style={{alignItems: 'center', marginBottom: 16}}>
              {errorMessage ? <ThemedText style={{color: 'red', textAlign: 'center', marginBottom: 5}}>{errorMessage}</ThemedText> : null}
              <ThemedText style={{textAlign: 'center', marginBottom: 10, fontSize: 16, color: '#666'}}>Enter MPIN</ThemedText>
              <Animated.View style={{transform: [{translateX: shakeAnim}]}}>
                <View style={loginStyles.mpinDots}>
                  {Array(4).fill(0).map((_, i) => <Text key={i} style={loginStyles.mpinDot}>{i < mpin.length ? '●' : '○'}</Text>)}
                </View>
              </Animated.View>
            </View>

            {/* Custom Numeric Keyboard */}
            <View style={{marginTop: 15}}>
              <View style={{flexDirection: 'row', justifyContent: 'center', marginBottom: 8}}>
                {['1', '2', '3'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={{
                      width: 50,
                      height: 50,
                      backgroundColor: '#f0f0f0',
                      borderRadius: 25,
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginHorizontal: 12
                    }}
                    onPress={() => {
                      if (mpin.length < 4) {
                        setMpin(mpin + num);
                      }
                    }}
                  >
                    <Text style={{fontSize: 20, fontWeight: '600', color: '#333'}}>{num}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <View style={{flexDirection: 'row', justifyContent: 'center', marginBottom: 8}}>
                {['4', '5', '6'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={{
                      width: 50,
                      height: 50,
                      backgroundColor: '#f0f0f0',
                      borderRadius: 25,
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginHorizontal: 12
                    }}  
                    onPress={() => {
                      if (mpin.length < 4) {
                        setMpin(mpin + num);
                      }
                    }}
                  >
                    <Text style={{fontSize: 20, fontWeight: '600', color: '#333'}}>{num}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <View style={{flexDirection: 'row', justifyContent: 'center', marginBottom: 8}}>
                {['7', '8', '9'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={{
                      width: 50,
                      height: 50,
                      backgroundColor: '#f0f0f0',
                      borderRadius: 25,
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginHorizontal: 12
                    }}
                    onPress={() => {
                      if (mpin.length < 4) {
                        setMpin(mpin + num);
                      }
                    }}
                  >
                    <Text style={{fontSize: 20, fontWeight: '600', color: '#333'}}>{num}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <View style={{flexDirection: 'row', justifyContent: 'center'}}>
                <TouchableOpacity
                  style={{
                    width: 50,
                    height: 50,
                    backgroundColor: '#e0e0e0',
                    borderRadius: 25,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginHorizontal: 12
                  }}
                  onPress={() => {
                    if (mpin.length > 0) {
                      setMpin(mpin.slice(0, -1));
                    }
                  }}
                >
                  <Text style={{fontSize: 16, fontWeight: '600', color: '#666'}}>⌫</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={{
                    width: 50,
                    height: 50,
                    backgroundColor: '#f0f0f0',
                    borderRadius: 25,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginHorizontal: 12
                  }}
                  onPress={() => {
                    if (mpin.length < 4) {
                      setMpin(mpin + '0');
                    }
                  }}
                >
                  <Text style={{fontSize: 20, fontWeight: '600', color: '#333'}}>0</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={{
                    width: 50,
                    height: 50,
                    backgroundColor: '#007AFF',
                    borderRadius: 25,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginHorizontal: 12,
                    opacity: mpin.length === 4 ? 1 : 0.5
                  }}
                  onPress={handleLogin}
                  disabled={mpin.length !== 4 || loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={{fontSize: 14, fontWeight: '600', color: '#fff'}}>✓</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* Single Sign In Button - Only for Username/Password mode */}
        {loginMode === 'credentials' && (
          <TouchableOpacity style={[loginStyles.button, loading && { opacity: 0.7 }]} disabled={loading} onPress={handleLogin}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={loginStyles.buttonText}>Sign In</ThemedText>
            )}
          </TouchableOpacity>
        )}

        {/* Login Mode Switch Button */}
        <View style={{alignItems: 'center', marginTop: loginMode === 'credentials' ? 20 : 10}}>
          <TouchableOpacity 
            onPress={() => saveLoginMode(loginMode === 'mpin' ? 'credentials' : 'mpin')}
            style={{paddingVertical: 8, paddingHorizontal: 16}}
          >
            <Text style={{color: '#007AFF', fontSize: 14, fontWeight: '500'}}>
              {loginMode === 'mpin' ? 'Use Username and Password' : 'Use MPIN'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Success Modal */}
      <Modal
        transparent={true}
        visible={showSuccessModal}
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={loginStyles.modalOverlay}>
          <View style={loginStyles.successModal}>
            <View style={loginStyles.successIconContainer}>
              <ThemedText style={loginStyles.successIcon}>✅</ThemedText>
            </View>
            <ThemedText style={loginStyles.successTitle}>Inspector Login Successful!</ThemedText>
            <ThemedText style={loginStyles.successMessage}>
              Welcome back, Inspector {userData?.full_name}!
            </ThemedText>
            <ActivityIndicator size="small" color="#007AFF" style={loginStyles.modalLoader} />
            <ThemedText style={loginStyles.redirectText}>Redirecting to dashboard...</ThemedText>
          </View>
        </View>
      </Modal>
      
      {/* Loading Overlay */}
      {loading && (
        <Modal transparent={true} visible={loading} animationType="fade">
          <View style={loginStyles.loadingOverlay}>
            <View style={loginStyles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <ThemedText style={loginStyles.loadingText}>Signing in...</ThemedText>
            </View>
          </View>
        </Modal>
      )}
      
      <TextInput
        ref={mpinRef}
        style={{position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0}}
        keyboardType="numeric"
        maxLength={4}
        value={mpin}
        onChangeText={setMpin}
      />
      
        </View>
      </ScrollView>
    </View>
  );
}
