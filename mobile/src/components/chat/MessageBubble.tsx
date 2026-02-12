import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Message } from '../../store/conversationStore';

interface MessageBubbleProps {
  message: Message;
  isLast?: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isLast = false }) => {
  const isUser = message.role === 'user';

  return (
    <View
      style={[
        styles.container,
        isUser ? styles.userContainer : styles.assistantContainer,
        isLast && styles.lastMessage,
      ]}
    >
      {!isUser && (
        <View style={styles.avatarContainer}>
          <Icon name="robot" size={20} color="#4F9DFF" />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble,
        ]}
      >
        <Text style={[styles.text, isUser ? styles.userText : styles.assistantText]}>
          {message.content}
        </Text>
        {message.intent && !isUser && (
          <View style={styles.intentBadge}>
            <Text style={styles.intentText}>{message.intent}</Text>
          </View>
        )}
      </View>
      {isUser && (
        <View style={styles.avatarContainer}>
          <Icon name="account" size={20} color="#8B8BA7" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  userContainer: {
    justifyContent: 'flex-end',
  },
  assistantContainer: {
    justifyContent: 'flex-start',
  },
  lastMessage: {
    marginBottom: 0,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2D2D44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    marginHorizontal: 8,
  },
  userBubble: {
    backgroundColor: '#4F9DFF',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: '#2D2D44',
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: 15,
    lineHeight: 20,
  },
  userText: {
    color: '#FFFFFF',
  },
  assistantText: {
    color: '#FFFFFF',
  },
  intentBadge: {
    backgroundColor: 'rgba(79, 157, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  intentText: {
    color: '#4F9DFF',
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
});

export default MessageBubble;
