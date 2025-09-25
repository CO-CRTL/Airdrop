import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

interface VoiceRecorderProps {
  isVisible: boolean;
  onRecordingComplete: (audioUri: string, duration: number) => void;
  onCancel: () => void;
  maxDuration?: number; // in seconds
}

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  isVisible,
  onRecordingComplete,
  onCancel,
  maxDuration = 60,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);
  
  const recordingInterval = useRef<NodeJS.Timeout | null>(null);
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const waveAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      if (recordingInterval.current) {
        clearInterval(recordingInterval.current);
        recordingInterval.current = null;
      }
      if (recordingRef.current) {
        try { recordingRef.current.stopAndUnloadAsync(); } catch {}
        try { recordingRef.current.unloadAsync(); } catch {}
        recordingRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (recordingDuration >= maxDuration) {
      handleStopRecording();
    }
  }, [recordingDuration, maxDuration]);

  const requestPermissionsAndPrepare = async () => {
    const permission = await Audio.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Microphone Permission', 'Microphone access is required to record audio.');
      return false;
    }
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
      interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
    return true;
  };

  const startRecording = async () => {
    try {
      const ok = await requestPermissionsAndPrepare();
      if (!ok) return;

      const { recording } = await Audio.Recording.createAsync(
        {
          isMeteringEnabled: true,
          android: {
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          ios: {
            extension: '.m4a',
            audioQuality: Audio.IOSAudioQuality.Medium,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
            outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          },
          web: {
            mimeType: 'audio/mp4',
            bitsPerSecond: 128000,
          },
        },
        (status) => {
          if (!status) return;
          if ('durationMillis' in status && typeof status.durationMillis === 'number') {
            setRecordingDuration(status.durationMillis / 1000);
          }
          // status has metering on native when enabled; normalize to 0-100
          // @ts-ignore metering may exist on native
          const meter = status.metering as number | undefined;
          if (typeof meter === 'number' && !Number.isNaN(meter)) {
            const clamped = Math.max(-160, Math.min(0, meter));
            const level = ((clamped + 160) / 160) * 100;
            setAudioLevel(level);
          }
        }
      );

      recordingRef.current = recording;
      setIsRecording(true);
      setIsPaused(false);
    startPulseAnimation();
    startWaveAnimation();
    } catch (e) {
      console.error('Failed to start recording', e);
      Alert.alert('Recording Error', 'Could not start audio recording.');
    }
  };

  const stopRecording = async () => {
    if (recordingInterval.current) {
      clearInterval(recordingInterval.current);
      recordingInterval.current = null;
    }
    const rec = recordingRef.current;
    if (!rec) return;
    try {
      await rec.stopAndUnloadAsync();
    } catch {}
  };

  const handleStartRecording = () => {
    setRecordingDuration(0);
    setAudioLevel(0);
    startRecording();
  };

  const handleStopRecording = async () => {
    setIsRecording(false);
    setIsPaused(false);
    await stopRecording();

    const rec = recordingRef.current;
    let uri: string | null = null;
    try {
      uri = rec ? rec.getURI() : null;
    } catch {
      uri = null;
    }
    if (uri && recordingDuration > 0.5) {
      onRecordingComplete(uri, recordingDuration);
    } else {
      Alert.alert('Recording Too Short', 'Please record for at least 0.5 seconds');
    }
    try { if (rec) await rec.unloadAsync(); } catch {}
    recordingRef.current = null;
  };

  const handlePauseResume = async () => {
    const rec = recordingRef.current;
    if (!rec) return;
    try {
    if (isPaused) {
        await rec.startAsync();
      setIsPaused(false);
    } else {
        await rec.pauseAsync();
      setIsPaused(true);
      }
    } catch (e) {
      console.error('Pause/Resume error', e);
    }
  };

  const handleCancel = async () => {
    setIsRecording(false);
    setIsPaused(false);
    try { await stopRecording(); } catch {}
    try { if (recordingRef.current) await recordingRef.current.unloadAsync(); } catch {}
    recordingRef.current = null;
    onCancel();
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.2,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const startWaveAnimation = () => {
    Animated.loop(
      Animated.timing(waveAnimation, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    ).start();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderWaveform = () => {
    const bars = Array.from({ length: 20 }, (_, i) => {
      const height = Math.sin((i / 20) * Math.PI * 2 + waveAnimation._value * Math.PI * 2) * 20 + 20;
      return (
        <Animated.View
          key={i}
          style={[
            styles.waveBar,
            {
              height: height,
              opacity: isRecording ? 1 : 0.3,
            }
          ]}
        />
      );
    });

    return <View style={styles.waveform}>{bars}</View>;
  };

  if (!isVisible) return null;

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Voice Message</Text>
        <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
          <Ionicons name="close" size={24} color="#6B7280" />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.recordingContainer}>
          <Animated.View
            style={[
              styles.recordingButton,
              {
                transform: [{ scale: pulseAnimation }],
                backgroundColor: isRecording ? '#EF4444' : '#3154A5',
              }
            ]}
          >
            <Ionicons
              name={isRecording ? 'stop' : 'mic'}
              size={32}
              color="#FFFFFF"
            />
          </Animated.View>

          {isRecording && (
            <View style={styles.recordingInfo}>
              <Text style={styles.durationText}>
                {formatDuration(recordingDuration)}
              </Text>
              <Text style={styles.statusText}>
                {isPaused ? 'Paused' : 'Recording...'}
              </Text>
            </View>
          )}
        </View>

        {isRecording && (
          <View style={styles.visualizerContainer}>
            {renderWaveform()}
            <View style={styles.audioLevelContainer}>
              <View
                style={[
                  styles.audioLevelBar,
                  { width: `${audioLevel}%` }
                ]}
              />
            </View>
          </View>
        )}

        <View style={styles.controls}>
          {!isRecording ? (
            <TouchableOpacity
              style={styles.startButton}
              onPress={handleStartRecording}
            >
              <Ionicons name="mic" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Start Recording</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.recordingControls}>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={handlePauseResume}
              >
                <Ionicons
                  name={isPaused ? 'play' : 'pause'}
                  size={20}
                  color="#3154A5"
                />
                <Text style={styles.controlButtonText}>
                  {isPaused ? 'Resume' : 'Pause'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.controlButton, styles.stopButton]}
                onPress={handleStopRecording}
              >
                <Ionicons name="stop" size={20} color="#FFFFFF" />
                <Text style={[styles.controlButtonText, styles.stopButtonText]}>
                  Stop
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.tips}>
          <Text style={styles.tipsTitle}>Tips:</Text>
          <Text style={styles.tipText}>• Hold the microphone steady</Text>
          <Text style={styles.tipText}>• Speak clearly and at normal volume</Text>
          <Text style={styles.tipText}>• Maximum recording time: {maxDuration} seconds</Text>
        </View>
        </View>
      </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 16,
    maxHeight: '80%',
    width: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  cancelButton: {
    padding: 4,
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  recordingContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  recordingButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  recordingInfo: {
    alignItems: 'center',
  },
  durationText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 14,
    color: '#6B7280',
  },
  visualizerContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    marginBottom: 16,
  },
  waveBar: {
    width: 3,
    backgroundColor: '#3154A5',
    marginHorizontal: 1,
    borderRadius: 2,
  },
  audioLevelContainer: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  audioLevelBar: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 2,
  },
  controls: {
    width: '100%',
    marginBottom: 24,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  recordingControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3154A5',
    backgroundColor: '#FFFFFF',
  },
  controlButtonText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  stopButton: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  stopButtonText: {
    color: '#FFFFFF',
  },
  tips: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
});

export default VoiceRecorder;
