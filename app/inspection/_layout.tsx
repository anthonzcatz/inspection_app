import { Stack } from 'expo-router';

export default function InspectionLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="new" 
        options={{ 
          headerShown: false,
          title: 'New Inspection'
        }} 
      />
      <Stack.Screen 
        name="items" 
        options={{ 
          headerShown: false,
          title: 'Inspection Items'
        }} 
      />
      <Stack.Screen 
        name="detail/[insp_id]" 
        options={{ 
          headerShown: false,
          title: 'Inspection Details'
        }} 
      />
      <Stack.Screen 
        name="assigned-units" 
        options={{ 
          headerShown: false,
          title: 'Assigned Units'
        }} 
      />
      <Stack.Screen 
        name="unit-submissions" 
        options={{ 
          headerShown: false,
          title: 'Unit Submissions'
        }} 
      />
    </Stack>
  );
}
