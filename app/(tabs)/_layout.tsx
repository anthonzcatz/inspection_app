import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import AuthGuard from '../auth-guard';

export default function EmployeeLayout() {
  return (
    <AuthGuard>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#007AFF',
          tabBarInactiveTintColor: '#8E8E93',
          headerShown: false,
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopColor: '#E5E5EA',
            borderTopWidth: 1,
          },

          // ✅ allow multiline label
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '500',
            textAlign: 'center',
            lineHeight: 14,
          },

          tabBarIconStyle: {
            width: 24,
            height: 24,
          },
        }}
      >

        {/* HOME */}
        <Tabs.Screen
          name="dashboard"
          options={{
            tabBarLabel: ({ color }) => (
              <Text style={{ color, fontSize: 11 }}>
                Home
              </Text>
            ),
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? 'home' : 'home-outline'}
                size={24}
                color={color}
              />
            ),
          }}
        />

        {/* ASSIGNED INSPECTIONS */}
        <Tabs.Screen
          name="assigned-inspections"
          options={{
            tabBarLabel: ({ color }) => (
              <Text
                style={{
                  color,
                  fontSize: 11,
                  textAlign: 'center',
                  lineHeight: 14,
                }}
              >
                Assigned{"\n"}Units
              </Text>
            ),
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={
                  focused
                    ? 'checkmark-circle'
                    : 'checkmark-circle-outline'
                }
                size={24}
                color={color}
              />
            ),
          }}
        />

        {/* INSPECTIONS */}
        <Tabs.Screen
          name="inspections"
          options={{
            tabBarLabel: ({ color }) => (
              <Text
                style={{
                  color,
                  fontSize: 11,
                  textAlign: 'center',
                }}
              >
                Submitted{"\n"}Inspections
              </Text>
            ),
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? 'search' : 'search-outline'}
                size={24}
                color={color}
              />
            ),
          }}
        />

        {/* PROFILE */}
        <Tabs.Screen
          name="profile"
          options={{
            tabBarLabel: ({ color }) => (
              <Text style={{ color, fontSize: 11 }}>
                Profile
              </Text>
            ),
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? 'person' : 'person-outline'}
                size={24}
                color={color}
              />
            ),
          }}
        />
      </Tabs>
    </AuthGuard>
  );
}