import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  ViewStyle, 
  TouchableOpacity,
  Alert
} from 'react-native';
import * as Linking from 'expo-linking';
// @ts-ignore
import { Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Reaction {
  emoji: string;
  count: number;
  userReacted: boolean;
}

interface ChatBubbleProps {
  message: string;
  timestamp: Date;
  isCurrentUser: boolean;
  username: string;
  avatar?: string;
  adaHandle?: string | null;
  user?: {
    walletAddress?: string;
  };
  style?: ViewStyle;
  reactions?: Reaction[];
  isDelivered?: boolean;
  isRead?: boolean;
  isFailed?: boolean;
  isRetrying?: boolean;
  replyTo?: {
    id: string;
    username: string;
    message: string;
    adaHandle?: string | null;
  };
  onLongPress?: () => void;
  onReact?: (emoji: string) => void;
  onReply?: () => void;
  onAvatarPress?: () => void;
  onRetry?: () => void;
  onUsernamePress?: () => void;
  onShareUser?: () => void;
  messageType?: 'text' | 'image' | 'voice' | 'file' | 'chart' | 'chat_title';
  attachmentUrl?: string;
  chartShare?: {
    kind: 'coin' | 'prediction' | 'poll';
    id: string;
    title: string;
    timeframe?: '24h' | '7d' | '30d' | '1M' | 'ALL';
    imageUrl?: string;
    deepLink?: string;
  };
  chatTitle?: {
    chatId: string;
    chatName: string;
    sharedBy: string;
    timestamp: Date;
  };
    kind: 'coin' | 'prediction' | 'poll';
    id: string;
    title: string;
    timeframe?: '24h' | '7d' | '30d' | '1M' | 'ALL';
    imageUrl?: string;
    deepLink?: string;
  };
}

const ChatBubble = ({
  message,
  timestamp,
  isCurrentUser,
  username,
  avatar,
  adaHandle,
  style,
  reactions = [],
  isDelivered = true,
  isRead = false,
  isFailed = false,
  isRetrying = false,
  replyTo,
  onLongPress,
  onReact,
  onReply,
  onAvatarPress,
  onRetry,
  onUsernamePress,
  onShareUser,
  messageType = 'text',
  attachmentUrl,
  chartShare,
  chatTitle,
}: ChatBubbleProps) => {
  const [showReactions, setShowReactions] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  
  // Animation for message appearance
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();
  }, []);
  
  // Animation for press feedback
  useEffect(() => {
    if (isPressed) {
      Animated.timing(scaleAnim, {
        toValue: 0.98,
        duration: 100,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }).start();
    }
  }, [isPressed]);

  // User level display handled by parent where available
  
  const formatTime = (date: Date) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    // Always use US English format
    const usLocale = 'en-US';
    
    // If message is from today, show time only
    if (messageDate.getTime() === today.getTime()) {
      return date.toLocaleTimeString(usLocale, { hour: '2-digit', minute: '2-digit', hour12: true });
    }
    
    // If message is from yesterday, show "Yesterday" + time
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (messageDate.getTime() === yesterday.getTime()) {
      return `Yesterday ${date.toLocaleTimeString(usLocale, { hour: '2-digit', minute: '2-digit', hour12: true })}`;
    }
    
    // Otherwise show date + time
    return date.toLocaleDateString(usLocale, { 
      month: 'short', 
      day: 'numeric' 
    }) + ' ' + date.toLocaleTimeString(usLocale, { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    });
  };

  const handleLongPress = () => {
    setShowReactions(true);
    onLongPress?.();
  };

  const handlePressIn = () => {
    setIsPressed(true);
  };

  const handlePressOut = () => {
    setIsPressed(false);
  };

  const handleReaction = (emoji: string) => {
    onReact?.(emoji);
    setShowReactions(false);
  };

  const handleUsernamePress = () => {
    onUsernamePress?.();
  };

  const handleShareUser = () => {
    onShareUser?.();
  };

  const handleWalletAddressPress = () => {
    if (user?.walletAddress) {
      // Copy wallet address to clipboard
      // In a real app, you would use Clipboard from @react-native-clipboard/clipboard
      Alert.alert('Copied', 'Wallet address copied to clipboard!');
    }
  };

  const renderMessageContent = () => {
    switch (messageType) {
      case 'image':
        return (
          <View>
            {attachmentUrl && (
              <View style={styles.imageContainer}>
                <Image 
                  source={{ uri: attachmentUrl }} 
                  style={styles.imageMessage}
                  resizeMode="cover" 
                />
                <View style={styles.imageOverlay}>
                  <TouchableOpacity style={styles.imageAction}>
                    <Ionicons name="download-outline" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.imageAction}>
                    <Ionicons name="share-outline" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {message && (
              <Text style={[
                styles.message,
                isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              ]}>
                {message}
              </Text>
            )}
          </View>
        );
      case 'voice':
        return (
          <View style={styles.voiceMessage}>
            <View style={styles.voiceIcon}>
            <Ionicons 
              name="mic" 
              size={16} 
              color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
            />
            </View>
            <View style={styles.voiceWaveform}>
              {Array(15).fill(0).map((_, i) => (
                <View 
                  key={i} 
                  style={[
                    styles.voiceBar,
                    { 
                      height: Math.random() * 20 + 5,
                      backgroundColor: isCurrentUser ? '#FFFFFF' : '#3154A5',
                      opacity: Math.random() * 0.5 + 0.5
                    }
                  ]} 
                />
              ))}
            </View>
            <TouchableOpacity style={styles.voicePlayButton}>
              <Ionicons 
                name="play" 
                size={16} 
                color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
              />
            </TouchableOpacity>
            <Text style={[
              styles.voiceDuration,
              isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
            ]}>
              0:37
            </Text>
          </View>
        );
      case 'file':
        return (
          <View style={styles.fileMessage}>
            <View style={[
              styles.fileIcon,
              isCurrentUser ? styles.fileIconCurrentUser : styles.fileIconOtherUser
            ]}>
              <Ionicons 
                name="document-outline" 
                size={24} 
                color={isCurrentUser ? '#3154A5' : '#FFFFFF'} 
              />
            </View>
            <View style={styles.fileInfo}>
              <Text style={[
                styles.fileName,
                isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              ]}>
                {message || 'Document.pdf'}
              </Text>
              <Text style={[
                styles.fileSize,
                isCurrentUser ? styles.currentUserSubtext : styles.otherUserSubtext,
              ]}>
                2.4 MB • PDF
              </Text>
            </View>
            <TouchableOpacity style={styles.fileDownload}>
            <Ionicons 
                name="download-outline" 
                size={20} 
              color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
            />
            </TouchableOpacity>
          </View>
        );
      case 'chart':
        const handleOpenChart = () => {
          if (chartShare?.deepLink) {
            Linking.openURL(chartShare.deepLink).catch(err => {
              console.error('Error opening chart deep link:', err);
              Alert.alert('Error', 'Could not open chart link');
            });
          }
        };

        const getChartIcon = () => {
          switch (chartShare?.kind) {
            case 'coin': return 'trending-up';
            case 'prediction': return 'analytics';
            case 'poll': return 'bar-chart';
            default: return 'stats-chart';
          }
        };

        const getChartLabel = () => {
          switch (chartShare?.kind) {
            case 'coin': return 'Coin chart';
            case 'prediction': return 'Prediction chart';
            case 'poll': return 'Poll chart';
            default: return 'Chart';
          }
        };

        return (
          <View>
            {attachmentUrl && (
              <View style={styles.imageContainer}>
                <Image 
                  source={{ uri: attachmentUrl }} 
                  style={styles.imageMessage}
                  resizeMode="cover" 
                />
                <View style={styles.imageOverlay}>
                  <TouchableOpacity 
                    style={styles.imageAction}
                    onPress={handleOpenChart}
                  >
                    <Ionicons name="open-outline" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {chartShare && (
              <TouchableOpacity
                style={[
                  styles.chartMessage,
                  isCurrentUser ? styles.chartMessageCurrentUser : styles.chartMessageOtherUser
                ]}
                onPress={handleOpenChart}
                activeOpacity={0.7}
              >
                <View style={styles.chartIconContainer}>
                  <Ionicons 
                    name={getChartIcon() as any} 
                    size={20} 
                    color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
                  />
                </View>
                <View style={styles.chartInfo}>
                  <Text style={[
                    styles.chartLabel,
                    isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
                  ]}>
                    {getChartLabel()}
                  </Text>
                  <Text style={[
                    styles.chartTitle,
                    isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
                  ]} numberOfLines={2}>
                    {chartShare.title}
                  </Text>
                  {chartShare.timeframe && (
                    <Text style={[
                      styles.chartTimeframe,
                      isCurrentUser ? styles.currentUserSubtext : styles.otherUserSubtext,
                    ]}>
                      {chartShare.timeframe}
                    </Text>
                  )}
                </View>
                <Ionicons 
                  name="chevron-forward" 
                  size={16} 
                  color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
                />
              </TouchableOpacity>
            )}
            {message && (
              <Text style={[
                styles.message,
                isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              ]}>
                {message}
              </Text>
            )}
          </View>
        );
      case 'chat_title':
        return (
          <View style={[
            styles.chatTitleMessage,
            isCurrentUser ? styles.chatTitleMessageCurrentUser : styles.chatTitleMessageOtherUser
          ]}>
            <View style={styles.chatTitleIconContainer}>
              <Ionicons 
                name="chatbubbles" 
                size={20} 
                color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
              />
            </View>
            <View style={styles.chatTitleInfo}>
              <Text style={[
                styles.chatTitleLabel,
                isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              ]}>
                Chat Title
              </Text>
              <Text style={[
                styles.chatTitleName,
                isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              ]} numberOfLines={2}>
                {chatTitle?.chatName || message}
              </Text>
            </View>
            <Ionicons 
              name="chevron-forward" 
              size={16} 
              color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
            />
          </View>
        );
      default:
        // Check if message contains URLs
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const hasUrl = urlRegex.test(message);
        
        if (hasUrl) {
          // Split message into parts (text and urls)
          const parts = message.split(urlRegex);
          const matches = message.match(urlRegex) || [];
          
          return (
            <Text style={[
              styles.message,
              isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
            ]}>
              {parts.map((part, i) => {
                // If this part is a URL
                // Check if this part is a URL
                const isUrl = matches.some(match => match === part);
                if (isUrl) {
                  return (
                    <Text 
                      key={i} 
                      style={styles.messageLink}
                      onPress={() => {}}
                    >
                      {part}
                    </Text>
                  );
                }
                return part;
              })}
            </Text>
        );
        }
        
        return (
          <Text style={[
            styles.message,
            isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
          ]}>
            {message}
          </Text>
        );
    }
  };

  const renderReactions = () => {
    if (reactions.length === 0) return null;
    
    return (
      <View style={[
        styles.reactionsContainer,
        isCurrentUser ? styles.reactionsContainerRight : styles.reactionsContainerLeft
      ]}>
        {reactions.map((reaction, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.reactionBubble,
              reaction.userReacted && styles.userReacted
            ]}
            onPress={() => handleReaction(reaction.emoji)}
          >
            <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
            <Text style={[
              styles.reactionCount,
              reaction.userReacted && styles.userReactedText
            ]}>
              {reaction.count}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderQuickReactions = () => {
    if (!showReactions) return null;
    
    const quickEmojis = ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '🙏'];
    
    return (
      <Animated.View 
        style={[
          styles.quickReactionsContainer,
          isCurrentUser ? styles.quickReactionsRight : styles.quickReactionsLeft,
          { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }
        ]}
      >
        {quickEmojis.map((emoji, index) => (
          <TouchableOpacity
            key={index}
            style={styles.quickReactionButton}
            onPress={() => handleReaction(emoji)}
          >
            <Text style={styles.quickReactionEmoji}>{emoji}</Text>
          </TouchableOpacity>
        ))}
      </Animated.View>
    );
  };

  const renderReplyTo = () => {
    if (!replyTo) return null;
    
    return (
      <View style={styles.replyToContainer}>
        <View style={[
          styles.replyLine,
          isCurrentUser ? styles.replyLineCurrentUser : styles.replyLineOtherUser
        ]} />
        <View style={styles.replyContent}>
          <Text style={[
            styles.replyUsername,
            isCurrentUser ? styles.replyUsernameCurrentUser : styles.replyUsernameOtherUser
          ]}>
            {replyTo.username}
          </Text>
          <Text 
            style={[
              styles.replyMessage,
              isCurrentUser ? styles.replyMessageCurrentUser : styles.replyMessageOtherUser
            ]} 
            numberOfLines={1}
          >
            {replyTo.message}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        styles.container,
        isCurrentUser ? styles.currentUserContainer : styles.otherUserContainer,
        style,
        { 
          opacity: opacityAnim,
          transform: [
            { translateX: isCurrentUser ? slideAnim : Animated.multiply(slideAnim, new Animated.Value(-1)) },
            { scale: scaleAnim }
          ]
        }
      ]}
    >
      {!isCurrentUser && (
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={onAvatarPress}
        >
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.defaultAvatar}>
              <Text style={styles.avatarText}>{username.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.onlineIndicator} />
        </TouchableOpacity>
      )}
      
      <View style={styles.contentContainer}>
        {!isCurrentUser && (
          <View style={styles.usernameContainer}>
            <TouchableOpacity 
              style={styles.usernameTouchable}
              onPress={() => handleUsernamePress()}
            >
              <Text style={styles.username}>
                {adaHandle ? `$${adaHandle}` : username}
              </Text>
              {adaHandle && (
                <Text style={styles.displayName}>{username}</Text>
              )}
              {user?.walletAddress && (
                <TouchableOpacity 
                  style={styles.walletAddressContainer}
                  onPress={handleWalletAddressPress}
                >
                  <Text style={styles.walletAddress}>
                    {user.walletAddress.substring(0, 8)}...{user.walletAddress.substring(user.walletAddress.length - 8)}
                  </Text>
                  <Ionicons name="copy-outline" size={12} color="#6B7280" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.shareButton}
              onPress={() => handleShareUser()}
            >
              <Ionicons name="share-outline" size={14} color="#007AFF" />
            </TouchableOpacity>
          </View>
        )}
        
        {renderQuickReactions()}
        
        <TouchableOpacity
          style={[
            styles.bubble,
            isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
          ]}
          onLongPress={handleLongPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          delayLongPress={500}
          activeOpacity={0.8}
        >
          {renderReplyTo()}
          {renderMessageContent()}
        </TouchableOpacity>
        
        {renderReactions()}
        
        <View style={[
          styles.messageFooter,
          isCurrentUser ? styles.messageFooterRight : styles.messageFooterLeft
        ]}>
          <Text style={styles.timestamp}>{formatTime(timestamp)}</Text>
          {isCurrentUser && (
            <View style={styles.messageStatus}>
              {isFailed ? (
                <TouchableOpacity 
                  style={styles.retryButton} 
                  onPress={onRetry}
                  disabled={isRetrying}
                >
                  {isRetrying ? (
                    <View style={styles.retryingContainer}>
                      <Text style={styles.retryingText}>Retrying</Text>
                      <View style={styles.loadingDots}>
                        <View style={styles.loadingDot} />
                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />
                        <View style={styles.loadingDot} />
                      </View>
                    </View>
                  ) : (
                    <>
                      <Ionicons name="alert-circle" size={14} color="#EF4444" />
                      <Text style={styles.retryText}>Failed. Tap to retry</Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : isRead ? (
                <View style={styles.readStatus}>
                <Ionicons name="checkmark-done" size={14} color="#3154A5" />
                  <Text style={styles.readText}>Read</Text>
                </View>
              ) : isDelivered ? (
                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />
              ) : (
                <Ionicons name="checkmark" size={14} color="#9CA3AF" />
              )}
            </View>
          )}
        </View>
        
        <View style={styles.messageActions}>
        {onReply && (
            <TouchableOpacity 
              style={[
                styles.messageAction,
                styles.replyAction
              ]} 
              onPress={onReply}
            >
              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />
            </TouchableOpacity>
          )}
          
          <TouchableOpacity 
            style={styles.messageAction}
            onPress={() => setShowReactions(!showReactions)}
          >
            <Ionicons name="happy-outline" size={16} color="#6B7280" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.messageAction}>
            <Ionicons name="share-outline" size={16} color="#6B7280" />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 8,
    paddingHorizontal: 16,
    width: '100%',
  },
  currentUserContainer: {
    justifyContent: 'flex-end',
  },
  otherUserContainer: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    marginRight: 8,
    position: 'relative',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  defaultAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#6B7280',
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  contentContainer: {
    maxWidth: '80%',
  },
  usernameContainer: {
    marginBottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  usernameTouchable: {
    flex: 1,
  },
  username: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  displayName: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 1,
  },
  shareButton: {
    padding: 4,
    marginLeft: 8,
  },
  walletAddressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    paddingVertical: 2,
    paddingHorizontal: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
  },
  walletAddress: {
    fontSize: 10,
    color: '#6B7280',
    fontFamily: 'monospace',
    marginRight: 4,
  },
  bubble: {
    padding: 12,
    borderRadius: 16,
    maxWidth: '100%',
    marginBottom: 2,
  },
  currentUserBubble: {
    backgroundColor: '#3154A5',
    borderBottomRightRadius: 4,
    alignSelf: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  otherUserBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  message: {
    fontSize: 16,
    lineHeight: 22,
  },
  messageLink: {
    color: '#3B82F6',
    textDecorationLine: 'underline',
  },
  currentUserMessage: {
    color: '#FFFFFF',
  },
  otherUserMessage: {
    color: '#333333',
  },
  currentUserSubtext: {
    color: 'rgba(255,255,255,0.7)',
  },
  otherUserSubtext: {
    color: '#6B7280',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  messageFooterRight: {
    justifyContent: 'flex-end',
  },
  messageFooterLeft: {
    justifyContent: 'flex-start',
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
  },
  messageStatus: {
    marginLeft: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  readStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readText: {
    fontSize: 10,
    color: '#3154A5',
    marginLeft: 2,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  retryText: {
    fontSize: 11,
    color: '#EF4444',
    marginLeft: 4,
  },
  retryingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  retryingText: {
    fontSize: 11,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  loadingDots: {
    flexDirection: 'row',
    marginLeft: 4,
  },
  loadingDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#6B7280',
    marginHorizontal: 1,
  },
  loadingDotMiddle: {
    marginTop: -2,
  },
  // Reaction styles
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  reactionsContainerRight: {
    justifyContent: 'flex-end',
  },
  reactionsContainerLeft: {
    justifyContent: 'flex-start',
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: 4,
    marginBottom: 2,
  },
  userReacted: {
    backgroundColor: '#EBF5FF',
    borderColor: '#3154A5',
    borderWidth: 1,
  },
  userReactedText: {
    color: '#3154A5',
    fontWeight: 'bold',
  },
  reactionEmoji: {
    fontSize: 12,
    marginRight: 2,
  },
  reactionCount: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  // Quick reactions overlay
  quickReactionsContainer: {
    position: 'absolute',
    top: -50,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingHorizontal: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  quickReactionsRight: {
    right: 0,
  },
  quickReactionsLeft: {
    left: 0,
  },
  quickReactionButton: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  quickReactionEmoji: {
    fontSize: 18,
  },
  // Reply styles
  replyToContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  replyLine: {
    width: 3,
    borderRadius: 2,
    marginRight: 8,
  },
  replyLineCurrentUser: {
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  replyLineOtherUser: {
    backgroundColor: '#3154A5',
  },
  replyContent: {
    flex: 1,
  },
  replyUsername: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  replyUsernameCurrentUser: {
    color: 'rgba(255,255,255,0.9)',
  },
  replyUsernameOtherUser: {
    color: '#3154A5',
  },
  replyMessage: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  replyMessageCurrentUser: {
    color: 'rgba(255,255,255,0.7)',
  },
  replyMessageOtherUser: {
    color: '#6B7280',
  },
  // Message actions
  messageActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
    opacity: 0.7,
  },
  messageAction: {
    padding: 4,
    marginLeft: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  replyAction: {
    backgroundColor: 'rgba(49,84,165,0.1)',
  },
  // Media message styles
  imageContainer: {
    position: 'relative',
    marginBottom: 4,
  },
  imageMessage: {
    width: 220,
    height: 180,
    borderRadius: 8,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
  },
  imageAction: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  voiceMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  voiceIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  voiceWaveform: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    flex: 1,
  },
  voiceBar: {
    width: 3,
    borderRadius: 1.5,
    marginHorizontal: 1,
  },
  voicePlayButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  voiceDuration: {
    fontSize: 12,
    marginLeft: 8,
  },
  fileMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileIconCurrentUser: {
    backgroundColor: '#FFFFFF',
  },
  fileIconOtherUser: {
    backgroundColor: '#3154A5',
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  fileSize: {
    fontSize: 12,
  },
  fileDownload: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  chatTitleMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  chatTitleMessageCurrentUser: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  chatTitleMessageOtherUser: {
    backgroundColor: '#F3F4F6',
  },
  chatTitleIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  chatTitleInfo: {
    flex: 1,
  },
  chatTitleLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  chatTitleName: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChatBubble;

                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});



export default ChatBubble;
    marginBottom: 2,
  },
  fileSize: {
    fontSize: 12,
  },
  fileDownload: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  chatTitleMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  chatTitleMessageCurrentUser: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  chatTitleMessageOtherUser: {
    backgroundColor: '#F3F4F6',
  },
  chatTitleIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  chatTitleInfo: {
    flex: 1,
  },
  chatTitleLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  chatTitleName: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChatBubble;
                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});



export default ChatBubble;


                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});



export default ChatBubble;

                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});



export default ChatBubble;

                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});



export default ChatBubble;

                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});




                  disabled={isRetrying}

                >

                  {isRetrying ? (

                    <View style={styles.retryingContainer}>

                      <Text style={styles.retryingText}>Retrying</Text>

                      <View style={styles.loadingDots}>

                        <View style={styles.loadingDot} />

                        <View style={[styles.loadingDot, styles.loadingDotMiddle]} />

                        <View style={styles.loadingDot} />

                      </View>

                    </View>

                  ) : (

                    <>

                      <Ionicons name="alert-circle" size={14} color="#EF4444" />

                      <Text style={styles.retryText}>Failed. Tap to retry</Text>

                    </>

                  )}

                </TouchableOpacity>

              ) : isRead ? (

                <View style={styles.readStatus}>

                <Ionicons name="checkmark-done" size={14} color="#3154A5" />

                  <Text style={styles.readText}>Read</Text>

                </View>

              ) : isDelivered ? (

                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />

              ) : (

                <Ionicons name="checkmark" size={14} color="#9CA3AF" />

              )}

            </View>

          )}

        </View>

        

        <View style={styles.messageActions}>

        {onReply && (

            <TouchableOpacity 

              style={[

                styles.messageAction,

                styles.replyAction

              ]} 

              onPress={onReply}

            >

              <Ionicons name="arrow-undo-outline" size={16} color="#6B7280" />

            </TouchableOpacity>

          )}

          

          <TouchableOpacity 

            style={styles.messageAction}

            onPress={() => setShowReactions(!showReactions)}

          >

            <Ionicons name="happy-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

          

          <TouchableOpacity style={styles.messageAction}>

            <Ionicons name="share-outline" size={16} color="#6B7280" />

          </TouchableOpacity>

        </View>

      </View>

    </Animated.View>

  );

};



const styles = StyleSheet.create({

  container: {

    flexDirection: 'row',

    marginVertical: 8,

    paddingHorizontal: 16,

    width: '100%',

  },

  currentUserContainer: {

    justifyContent: 'flex-end',

  },

  otherUserContainer: {

    justifyContent: 'flex-start',

  },

  avatarContainer: {

    marginRight: 8,

    position: 'relative',

  },

  avatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

  },

  defaultAvatar: {

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#E5E7EB',

    justifyContent: 'center',

    alignItems: 'center',

  },

  avatarText: {

    color: '#6B7280',

    fontWeight: 'bold',

  },

  onlineIndicator: {

    position: 'absolute',

    bottom: 0,

    right: 0,

    width: 10,

    height: 10,

    borderRadius: 5,

    backgroundColor: '#10B981',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  contentContainer: {

    maxWidth: '80%',

  },

  username: {

    fontSize: 12,

    fontWeight: '600',

    color: '#6B7280',

    marginBottom: 2,

  },

  bubble: {

    padding: 12,

    borderRadius: 16,

    maxWidth: '100%',

    marginBottom: 2,

  },

  currentUserBubble: {

    backgroundColor: '#3154A5',

    borderBottomRightRadius: 4,

    alignSelf: 'flex-end',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

  },

  otherUserBubble: {

    backgroundColor: '#FFFFFF',

    borderBottomLeftRadius: 4,

    alignSelf: 'flex-start',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 2,

    elevation: 2,

  },

  message: {

    fontSize: 16,

    lineHeight: 22,

  },

  messageLink: {

    color: '#3B82F6',

    textDecorationLine: 'underline',

  },

  currentUserMessage: {

    color: '#FFFFFF',

  },

  otherUserMessage: {

    color: '#333333',

  },

  currentUserSubtext: {

    color: 'rgba(255,255,255,0.7)',

  },

  otherUserSubtext: {

    color: '#6B7280',

  },

  messageFooter: {

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 4,

  },

  messageFooterRight: {

    justifyContent: 'flex-end',

  },

  messageFooterLeft: {

    justifyContent: 'flex-start',

  },

  timestamp: {

    fontSize: 12,

    color: '#6B7280',

  },

  messageStatus: {

    marginLeft: 4,

    flexDirection: 'row',

    alignItems: 'center',

  },

  readStatus: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  readText: {

    fontSize: 10,

    color: '#3154A5',

    marginLeft: 2,

  },

  retryButton: {

    flexDirection: 'row',

    alignItems: 'center',

    marginLeft: 4,

    backgroundColor: 'rgba(239, 68, 68, 0.1)',

    paddingVertical: 2,

    paddingHorizontal: 6,

    borderRadius: 12,

  },

  retryText: {

    fontSize: 11,

    color: '#EF4444',

    marginLeft: 4,

  },

  retryingContainer: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  retryingText: {

    fontSize: 11,

    color: '#6B7280',

    fontStyle: 'italic',

  },

  loadingDots: {

    flexDirection: 'row',

    marginLeft: 4,

  },

  loadingDot: {

    width: 3,

    height: 3,

    borderRadius: 1.5,

    backgroundColor: '#6B7280',

    marginHorizontal: 1,

  },

  loadingDotMiddle: {

    marginTop: -2,

  },

  // Reaction styles

  reactionsContainer: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    marginTop: 4,

  },

  reactionsContainerRight: {

    justifyContent: 'flex-end',

  },

  reactionsContainerLeft: {

    justifyContent: 'flex-start',

  },

  reactionBubble: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#F3F4F6',

    borderRadius: 12,

    paddingHorizontal: 8,

    paddingVertical: 2,

    marginRight: 4,

    marginBottom: 2,

  },

  userReacted: {

    backgroundColor: '#EBF5FF',

    borderColor: '#3154A5',

    borderWidth: 1,

  },

  userReactedText: {

    color: '#3154A5',

    fontWeight: 'bold',

  },

  reactionEmoji: {

    fontSize: 12,

    marginRight: 2,

  },

  reactionCount: {

    fontSize: 10,

    color: '#6B7280',

    fontWeight: '500',

  },

  // Quick reactions overlay

  quickReactionsContainer: {

    position: 'absolute',

    top: -50,

    flexDirection: 'row',

    backgroundColor: '#FFFFFF',

    borderRadius: 25,

    paddingHorizontal: 8,

    paddingVertical: 4,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.2,

    shadowRadius: 4,

    elevation: 5,

    zIndex: 1000,

  },

  quickReactionsRight: {

    right: 0,

  },

  quickReactionsLeft: {

    left: 0,

  },

  quickReactionButton: {

    paddingHorizontal: 6,

    paddingVertical: 4,

  },

  quickReactionEmoji: {

    fontSize: 18,

  },

  // Reply styles

  replyToContainer: {

    flexDirection: 'row',

    marginBottom: 8,

    paddingLeft: 8,

  },

  replyLine: {

    width: 3,

    borderRadius: 2,

    marginRight: 8,

  },

  replyLineCurrentUser: {

    backgroundColor: 'rgba(255,255,255,0.7)',

  },

  replyLineOtherUser: {

    backgroundColor: '#3154A5',

  },

  replyContent: {

    flex: 1,

  },

  replyUsername: {

    fontSize: 12,

    fontWeight: '600',

    marginBottom: 2,

  },

  replyUsernameCurrentUser: {

    color: 'rgba(255,255,255,0.9)',

  },

  replyUsernameOtherUser: {

    color: '#3154A5',

  },

  replyMessage: {

    fontSize: 12,

    fontStyle: 'italic',

  },

  replyMessageCurrentUser: {

    color: 'rgba(255,255,255,0.7)',

  },

  replyMessageOtherUser: {

    color: '#6B7280',

  },

  // Message actions

  messageActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

    marginTop: 4,

    opacity: 0.7,

  },

  messageAction: {

    padding: 4,

    marginLeft: 8,

    borderRadius: 12,

    backgroundColor: 'rgba(0,0,0,0.05)',

  },

  replyAction: {

    backgroundColor: 'rgba(49,84,165,0.1)',

  },

  // Media message styles

  imageContainer: {

    position: 'relative',

    marginBottom: 4,

  },

  imageMessage: {

    width: 220,

    height: 180,

    borderRadius: 8,

  },

  imageOverlay: {

    position: 'absolute',

    bottom: 8,

    right: 8,

    flexDirection: 'row',

  },

  imageAction: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 8,

    paddingVertical: 8,

  },

  voiceIcon: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 8,

  },

  voiceWaveform: {

    flexDirection: 'row',

    alignItems: 'center',

    height: 24,

    flex: 1,

  },

  voiceBar: {

    width: 3,

    borderRadius: 1.5,

    marginHorizontal: 1,

  },

  voicePlayButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

  voiceDuration: {

    fontSize: 12,

    marginLeft: 8,

  },

  fileMessage: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 8,

  },

  fileIcon: {

    width: 40,

    height: 40,

    borderRadius: 8,

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  fileIconCurrentUser: {

    backgroundColor: '#FFFFFF',

  },

  fileIconOtherUser: {

    backgroundColor: '#3154A5',

  },

  fileInfo: {

    flex: 1,

  },

  fileName: {

    fontSize: 14,

    fontWeight: '500',

    marginBottom: 2,

  },

  fileSize: {

    fontSize: 12,

  },

  fileDownload: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: 'rgba(0,0,0,0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    marginLeft: 8,

  },

});



export default ChatBubble;