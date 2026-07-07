import React from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from './src/theme';
import { NotesScreen } from './src/screens/NotesScreen';
import { NoteDetailScreen } from './src/screens/NoteDetailScreen';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { NewTextNoteScreen } from './src/screens/NewTextNoteScreen';
import { StartScreen } from './src/screens/StartScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import type { NotesStackParams, RootTabParams } from './src/navigation';

const Tab = createBottomTabNavigator<RootTabParams>();
const Stack = createNativeStackNavigator<NotesStackParams>();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.bg,
    border: colors.border,
    text: colors.text,
    primary: colors.accent,
  },
};

// Два независимых раздела — отдельные табы, без связей между собой.

function NotesStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="NotesList" component={NotesScreen} options={{ headerShown: false }} />
      <Stack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ title: 'Конспект' }} />
      <Stack.Screen name="Review" component={ReviewScreen} options={{ title: 'Повторение' }} />
      <Stack.Screen
        name="NewTextNote"
        component={NewTextNoteScreen}
        options={{ title: 'Текстом' }}
      />
    </Stack.Navigator>
  );
}

function tabIcon(glyph: string) {
  return ({ color }: { color: string }) => (
    <Text style={{ fontSize: 20, color }}>{glyph}</Text>
  );
}

export default function App() {
  return (
    <NavigationContainer theme={theme}>
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.bg,
            borderTopColor: colors.border,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textMuted,
        }}
      >
        <Tab.Screen
          name="Notes"
          component={NotesStack}
          options={{ title: 'Конспекты', tabBarIcon: tabIcon('◉') }}
        />
        <Tab.Screen
          name="Start"
          component={StartScreen}
          options={{ title: 'Старт', tabBarIcon: tabIcon('▸') }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Настройки', tabBarIcon: tabIcon('⚙') }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
