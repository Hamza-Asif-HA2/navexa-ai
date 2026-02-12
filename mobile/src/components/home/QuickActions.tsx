import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

const quickActions = [
  {
    id: 'navigate_home',
    icon: 'home',
    label: 'Home',
    colors: ['#4F9DFF', '#6366F1'],
  },
  {
    id: 'navigate_work',
    icon: 'briefcase',
    label: 'Work',
    colors: ['#2ED573', '#7BED9F'],
  },
  {
    id: 'find_gas',
    icon: 'gas-station',
    label: 'Gas Station',
    colors: ['#FFA502', '#FFBE4F'],
  },
  {
    id: 'find_food',
    icon: 'food',
    label: 'Food',
    colors: ['#FF4757', '#FF6B81'],
  },
  {
    id: 'find_parking',
    icon: 'parking',
    label: 'Parking',
    colors: ['#A55EEA', '#D896FF'],
  },
  {
    id: 'call_emergency',
    icon: 'phone-alert',
    label: 'Emergency',
    colors: ['#747D8C', '#A4B0BE'],
  },
];

interface QuickActionsProps {
  onActionPress?: (actionId: string) => void;
}

const QuickActions: React.FC<QuickActionsProps> = ({ onActionPress }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quick Actions</Text>
      <View style={styles.grid}>
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.id}
            style={styles.actionItem}
            onPress={() => onActionPress?.(action.id)}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={action.colors}
              style={styles.iconContainer}
            >
              <Icon name={action.icon} size={24} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.actionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionItem: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    color: '#8B8BA7',
    textAlign: 'center',
  },
});

export default QuickActions;
