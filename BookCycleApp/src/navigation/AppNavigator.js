// Decides which screens to show.
//   Not logged in -> Login / Register
//   Logged in     -> bottom tabs (Browse, Add Book, My Books, Activity, Wallet)
//                    + extra screens (Book Details, Profile, Want List)
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import BookDetailScreen from '../screens/BookDetailScreen';
import AddBookScreen from '../screens/AddBookScreen';
import MyBooksScreen from '../screens/MyBooksScreen';
import ActivityScreen from '../screens/ActivityScreen';
import WalletScreen from '../screens/WalletScreen';
import ProfileScreen from '../screens/ProfileScreen';
import WantListScreen from '../screens/WantListScreen';
import AdminDisputesScreen from '../screens/AdminDisputesScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const headerStyle = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#fff',
};

// Small emoji icons so we do not need an icon library
const icon = (symbol) => ({ focused }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{symbol}</Text>
);

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ navigation }) => ({
        ...headerStyle,
        tabBarActiveTintColor: colors.primary,
        // profile button at the top right of every tab
        headerRight: () => (
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={{ marginRight: 16 }}>
            <Text style={{ fontSize: 22 }}>👤</Text>
          </TouchableOpacity>
        ),
      })}
    >
      <Tab.Screen name="Browse" component={HomeScreen} options={{ tabBarIcon: icon('📚') }} />
      <Tab.Screen name="Add Book" component={AddBookScreen} options={{ tabBarIcon: icon('➕') }} />
      <Tab.Screen name="My Books" component={MyBooksScreen} options={{ tabBarIcon: icon('📖') }} />
      <Tab.Screen name="Activity" component={ActivityScreen} options={{ tabBarIcon: icon('🔄') }} />
      <Tab.Screen name="Wallet" component={WalletScreen} options={{ tabBarIcon: icon('💰') }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={headerStyle}>
      {user ? (
        <>
          <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="BookDetail" component={BookDetailScreen} options={{ title: 'Book Details' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Profile' }} />
          <Stack.Screen name="WantList" component={WantListScreen} options={{ title: 'My Want List' }} />
          <Stack.Screen name="AdminDisputes" component={AdminDisputesScreen} options={{ title: 'Admin Dispute Panel' }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create Account' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
