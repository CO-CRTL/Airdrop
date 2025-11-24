/**
 * Customizable Queue Button
 * 
 * Renders queue button with customization support
 * Shows 24-hour timer that doesn't interfere with on-chain countdown
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { QueueButtonCustomization } from '../../services/CustomQueueService';
import SymbolService from '../../services/SymbolService';
import QueueTimerService from '../../services/QueueTimerService';
import QueueAirdropSpeedService from '../../services/QueueAirdropSpeedService';

interface CustomizableQueueButtonProps {
  customization?: QueueButtonCustomization;
  onPress: () => void;
  queueId?: string;
  walletAddress?: string;
  disabled?: boolean;
}

const CustomizableQueueButton: React.FC<CustomizableQueueButtonProps> = ({
  customization,
  onPress,
  queueId,
  walletAddress,
  disabled = false,
}) => {
  const { theme } = useTheme();
  const symbolService = SymbolService.getInstance();
  const queueTimerService = QueueTimerService.getInstance();
  
  const [timerStatus, setTimerStatus] = useState<any>(null);
  const [isMainQueue, setIsMainQueue] = useState(false);
  const [isAllocated, setIsAllocated] = useState(false);
  const [allocatedColorIndex, setAllocatedColorIndex] = useState(0);
  const pulseAnimation = React.useRef(new Animated.Value(1)).current;

  const defaultCustomization: QueueButtonCustomization = {
    buttonText: 'Play',
    iconType: 'ionicon',
    iconValue: 'play',
    buttonColor: '#FFFFFF',
    buttonBackgroundColor: '#0047FF',
    buttonBorderColor: '#0047FF',
    buttonBorderRadius: 12,
    buttonFontSize: 16,
    buttonFontWeight: '600',
    buttonPadding: {
      horizontal: 24,
      vertical: 12,
    },
    buttonShadow: {
      enabled: true,
      color: '#000000',
      offset: { width: 0, height: 4 },
      radius: 8,
      opacity: 0.3,
    },
    buttonAnimation: {
      enabled: true,
      type: 'pulse',
      speed: 1,
    },
    showTimer: true,
    timerPosition: 'top',
    timerFormat: 'compact',
  };

  const config = customization || defaultCustomization;

  useEffect(() => {
    // Check if this is main queue or allocated queue
    if (queueId) {
      const customQueueService = require('../../services/CustomQueueService').default.getInstance();
      const mainQueueId = customQueueService.getMainQueueId();
      setIsMainQueue(queueId === mainQueueId || queueId === 'main_queue_default');
      
      // Check if allocated (would need to check queue properties)
      // For now, set random color index for allocated queues
      if (!isMainQueue) {
        setAllocatedColorIndex(Math.floor(Math.random() * 7));
      }
    }
  }, [queueId]);

  const [currentRainbowIndex, setCurrentRainbowIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [dynamicSpeed, setDynamicSpeed] = useState<{ buttonSpeed: number; trailSpeed: number } | null>(null);
  const queueAirdropSpeedService = QueueAirdropSpeedService.getInstance();

  useEffect(() => {
    // Load dynamic speed if enabled
    if (config.dynamicSpeed?.enabled && queueId && walletAddress) {
      loadDynamicSpeed();
    }
  }, [config.dynamicSpeed, queueId, walletAddress]);

  const loadDynamicSpeed = async () => {
    if (!config.dynamicSpeed || !queueId || !walletAddress) return;
    
    try {
      const result = await queueAirdropSpeedService.calculateSpeed(
        queueId,
        walletAddress,
        {
          baseSpeed: config.dynamicSpeed.baseSpeed,
          qpRange: config.dynamicSpeed.qpRange,
          reverseTrailCorrelation: config.dynamicSpeed.reverseTrailCorrelation,
        }
      );
      setDynamicSpeed({
        buttonSpeed: result.buttonSpeed * 1000, // Convert to ms
        trailSpeed: result.trailSpeed * 1000,
      });
    } catch (error) {
      console.error('Error loading dynamic speed:', error);
    }
  };

  useEffect(() => {
    // Rainbow flashing for main queue or multiple queues
    // Use dynamic speed if enabled, otherwise 2s cycle normally, 1s on hover
    if (isMainQueue && timerStatus?.isReady) {
      const speed = dynamicSpeed 
        ? dynamicSpeed.buttonSpeed 
        : (isHovered ? 1000 : 2000);
      
      const interval = setInterval(() => {
        setCurrentRainbowIndex((prev) => (prev + 1) % 7);
      }, speed);
      return () => clearInterval(interval);
    }
  }, [isMainQueue, timerStatus?.isReady, isHovered, dynamicSpeed]);

  useEffect(() => {
    if (config.buttonAnimation?.enabled && config.buttonAnimation.type === 'pulse' && !isMainQueue) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnimation, {
            toValue: 1.1,
            duration: 1000 / (config.buttonAnimation.speed || 1),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnimation, {
            toValue: 1,
            duration: 1000 / (config.buttonAnimation.speed || 1),
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
      return () => animation.stop();
    }
  }, [config.buttonAnimation, isMainQueue]);

  useEffect(() => {
    if (config.showTimer && queueId && walletAddress) {
      loadTimerStatus();
      const interval = setInterval(loadTimerStatus, 1000);
      return () => clearInterval(interval);
    }
  }, [config.showTimer, queueId, walletAddress]);

  const loadTimerStatus = async () => {
    try {
      if (walletAddress) {
        const status = await queueTimerService.getMainQueueTimerStatus(walletAddress);
        setTimerStatus(status);
      }
    } catch (error) {
      console.error('Error loading timer status:', error);
    }
  };

  const renderIcon = () => {
    if (!config.iconType || !config.iconValue) {
      return null;
    }

    switch (config.iconType) {
      case 'ionicon':
        return (
          <Ionicons
            name={config.iconValue as any}
            size={20}
            color={config.buttonColor}
          />
        );
      case 'symbol':
        return (
          <Text style={[styles.symbolText, { color: config.buttonColor }]}>
            {config.iconValue}
          </Text>
        );
      case 'gif':
      case 'image':
        return (
          <Image
            source={{ uri: config.iconValue }}
            style={styles.iconImage}
            resizeMode="contain"
          />
        );
      default:
        return null;
    }
  };

  const renderTimer = () => {
    if (!config.showTimer || !timerStatus) {
      return null;
    }

    const timeText = queueTimerService.formatTimeRemaining(timerStatus.timeRemainingMs);
    const timerStyle: any = {};
    
    switch (config.timerPosition) {
      case 'top':
        timerStyle.top = -24;
        timerStyle.alignSelf = 'center';
        break;
      case 'bottom':
        timerStyle.bottom = -24;
        timerStyle.alignSelf = 'center';
        break;
      case 'left':
        timerStyle.left = -80;
        timerStyle.alignSelf = 'center';
        break;
      case 'right':
        timerStyle.right = -80;
        timerStyle.alignSelf = 'center';
        break;
    }

    return (
      <View style={[styles.timerBadge, timerStyle]}>
        <Ionicons name="time-outline" size={12} color="#FFFFFF" />
        <Text style={styles.timerText}>
          {config.timerFormat === 'full'
            ? queueTimerService.formatExactTimeRemaining(timerStatus.timeRemainingMs)
            : timeText}
        </Text>
      </View>
    );
  };

  const getButtonBackgroundColor = () => {
    // Rainbow flashing for main queue when ready
    if (isMainQueue && timerStatus?.isReady) {
      return queueTimerService.getRainbowColor(currentRainbowIndex);
    }
    
    // Random block color from rainbow for allocated queues when ready
    if (isAllocated && timerStatus?.isReady) {
      return queueTimerService.getRainbowColor(allocatedColorIndex);
    }
    
    // Default customization color
    return config.buttonBackgroundColor;
  };

  const styles = createStyles(theme);

  return (
    <View style={styles.container}>
      {renderTimer()}
      <Animated.View
        style={[
          config.buttonAnimation?.enabled && config.buttonAnimation.type === 'pulse' && !isMainQueue
            ? { transform: [{ scale: pulseAnimation }] }
            : {},
        ]}
      >
        <View
          style={{
            backgroundColor: isMainQueue && timerStatus?.isReady
              ? queueTimerService.getRainbowColor(currentRainbowIndex)
              : undefined,
            borderRadius: config.buttonBorderRadius,
            padding: isMainQueue && timerStatus?.isReady ? 2 : 0, // Border width for rainbow effect
          }}
        >
          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor: getButtonBackgroundColor(),
                borderColor: config.buttonBorderColor,
                borderRadius: config.buttonBorderRadius,
                paddingHorizontal: config.buttonPadding?.horizontal || 24,
                paddingVertical: config.buttonPadding?.vertical || 12,
                shadowColor: config.buttonShadow?.enabled
                  ? config.buttonShadow.color
                  : 'transparent',
                shadowOffset: config.buttonShadow?.offset || { width: 0, height: 4 },
                shadowRadius: config.buttonShadow?.radius || 8,
                shadowOpacity: config.buttonShadow?.opacity || 0.3,
                opacity: disabled ? 0.5 : 1,
              },
            ]}
            onPress={onPress}
            disabled={disabled}
            onPressIn={() => setIsHovered(true)}
            onPressOut={() => setIsHovered(false)}
          >
          {renderIcon()}
          <Text
            style={[
              styles.buttonText,
              {
                color: config.buttonColor,
                fontSize: config.buttonFontSize,
                fontWeight: config.buttonFontWeight,
              },
            ]}
          >
            {config.buttonText}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      elevation: 4,
    },
    buttonText: {
      fontWeight: '600',
    },
    iconImage: {
      width: 20,
      height: 20,
    },
    symbolText: {
      fontSize: 20,
      fontWeight: 'bold',
    },
    timerBadge: {
      position: 'absolute',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      zIndex: 10,
    },
    timerText: {
      fontSize: 10,
      color: '#FFFFFF',
      fontWeight: '600',
    },
  });

export default CustomizableQueueButton;

