import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CopyrightExpiredContentService, { ContentUpload } from '../services/CopyrightExpiredContentService';

const CopyrightContentUploadScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [uploadData, setUploadData] = useState<ContentUpload>({
    title: '',
    description: '',
    type: 'film',
    year: new Date().getFullYear(),
    originalCopyrightYear: 1920,
    duration: 0,
    fileSize: 0,
    fileUrl: '',
    thumbnailUrl: '',
    metadata: {
      director: '',
      composer: '',
      genre: [],
      language: 'English',
      country: 'US',
      rating: 'G',
      tags: []
    }
  });

  const copyrightService = CopyrightExpiredContentService.getInstance();

  const handleUpload = async () => {
    if (!user?.userId || !user?.username) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    // Validate required fields
    if (!uploadData.title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    if (!uploadData.description.trim()) {
      Alert.alert('Error', 'Please enter a description');
      return;
    }

    if (uploadData.duration <= 0) {
      Alert.alert('Error', 'Please enter a valid duration');
      return;
    }

    if (uploadData.fileSize <= 0) {
      Alert.alert('Error', 'Please enter a valid file size');
      return;
    }

    if (!uploadData.fileUrl.trim()) {
      Alert.alert('Error', 'Please provide a file URL');
      return;
    }

    setIsUploading(true);

    try {
      const result = await copyrightService.uploadContent(
        user.userId,
        user.username,
        uploadData
      );

      if (result.success) {
        Alert.alert(
          'Upload Successful!',
          'Your content has been uploaded and is pending verification. You will be notified once it\'s approved.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setUploadData({
                  title: '',
                  description: '',
                  type: 'film',
                  year: new Date().getFullYear(),
                  originalCopyrightYear: 1920,
                  duration: 0,
                  fileSize: 0,
                  fileUrl: '',
                  thumbnailUrl: '',
                  metadata: {
                    director: '',
                    composer: '',
                    genre: [],
                    language: 'English',
                    country: 'US',
                    rating: 'G',
                    tags: []
                  }
                });
              }
            }
          ]
        );
      } else {
        Alert.alert('Upload Failed', result.error || 'Something went wrong');
      }
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Error', 'Failed to upload content');
    } finally {
      setIsUploading(false);
    }
  };

  const renderGuidelines = () => (
    <View style={[styles.guidelinesCard, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.guidelinesHeader}>
        <Ionicons name="information-circle" size={24} color="#F59E0B" />
        <Text style={[styles.guidelinesTitle, { color: theme.colors.text }]}>
          Copyright Guidelines
        </Text>
      </View>
      <Text style={[styles.guidelinesText, { color: theme.colors.textSecondary }]}>
        Please read and understand these guidelines before uploading:
      </Text>
      <View style={styles.guidelinesList}>
        {copyrightService.getCopyrightGuidelines().map((guideline, index) => (
          <Text key={index} style={[styles.guidelineItem, { color: theme.colors.textSecondary }]}>
            • {guideline}
          </Text>
        ))}
      </View>
      <TouchableOpacity
        style={[styles.guidelinesButton, { backgroundColor: theme.colors.primary }]}
        onPress={() => setShowGuidelines(false)}
      >
        <Text style={[styles.guidelinesButtonText, { color: theme.colors.background }]}>
          I Understand
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderBasicInfo = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Basic Information
      </Text>
      
      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Title *</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.title}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, title: text }))}
        placeholder="Enter content title"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Description *</Text>
      <TextInput
        style={[
          styles.textArea,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.description}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, description: text }))}
        placeholder="Describe the content"
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        numberOfLines={4}
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Type</Text>
      <View style={styles.typeSelector}>
        {['film', 'music', 'documentary', 'animation'].map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.typeButton,
              {
                backgroundColor: uploadData.type === type ? theme.colors.primary : theme.colors.background,
                borderColor: uploadData.type === type ? theme.colors.primary : theme.colors.border
              }
            ]}
            onPress={() => setUploadData(prev => ({ ...prev, type: type as any }))}
          >
            <Text style={[
              styles.typeButtonText,
              { color: uploadData.type === type ? theme.colors.background : theme.colors.text }
            ]}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderCopyrightInfo = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Copyright Information
      </Text>
      
      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Release Year</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.year.toString()}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, year: parseInt(text) || 0 }))}
        placeholder="Year of release"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="numeric"
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Original Copyright Year</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.originalCopyrightYear.toString()}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, originalCopyrightYear: parseInt(text) || 0 }))}
        placeholder="Year copyright was first established"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="numeric"
      />

      <View style={styles.copyrightWarning}>
        <Ionicons name="warning" size={20} color="#F59E0B" />
        <Text style={[styles.copyrightWarningText, { color: theme.colors.textSecondary }]}>
          Ensure copyright has expired (typically 70+ years after creator's death)
        </Text>
      </View>
    </View>
  );

  const renderFileInfo = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        File Information
      </Text>
      
      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Duration (seconds) *</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.duration.toString()}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, duration: parseInt(text) || 0 }))}
        placeholder="Duration in seconds"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="numeric"
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>File Size (bytes) *</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.fileSize.toString()}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, fileSize: parseInt(text) || 0 }))}
        placeholder="File size in bytes"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="numeric"
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>File URL *</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.fileUrl}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, fileUrl: text }))}
        placeholder="https://example.com/file.mp4"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="url"
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Thumbnail URL (optional)</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.thumbnailUrl || ''}
        onChangeText={(text) => setUploadData(prev => ({ ...prev, thumbnailUrl: text }))}
        placeholder="https://example.com/thumbnail.jpg"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="url"
      />
    </View>
  );

  const renderMetadata = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Additional Metadata
      </Text>
      
      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Director/Composer</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.metadata.director || ''}
        onChangeText={(text) => setUploadData(prev => ({ 
          ...prev, 
          metadata: { ...prev.metadata, director: text }
        }))}
        placeholder="Director or composer name"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Language</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.metadata.language || ''}
        onChangeText={(text) => setUploadData(prev => ({ 
          ...prev, 
          metadata: { ...prev.metadata, language: text }
        }))}
        placeholder="Language"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Country</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={uploadData.metadata.country || ''}
        onChangeText={(text) => setUploadData(prev => ({ 
          ...prev, 
          metadata: { ...prev.metadata, country: text }
        }))}
        placeholder="Country of origin"
        placeholderTextColor={theme.colors.textSecondary}
      />
    </View>
  );

  if (showGuidelines) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {renderGuidelines()}
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Upload Copyright-Expired Content
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          Share public domain films, music, and more
        </Text>
        <TouchableOpacity
          style={[styles.guidelinesToggle, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowGuidelines(true)}
        >
          <Ionicons name="information-circle" size={16} color={theme.colors.background} />
          <Text style={[styles.guidelinesToggleText, { color: theme.colors.background }]}>
            Read Guidelines
          </Text>
        </TouchableOpacity>
      </View>

      {renderBasicInfo()}
      {renderCopyrightInfo()}
      {renderFileInfo()}
      {renderMetadata()}

      <View style={styles.uploadSection}>
        <TouchableOpacity
          style={[
            styles.uploadButton,
            {
              backgroundColor: isUploading ? theme.colors.textSecondary : theme.colors.primary,
              opacity: isUploading ? 0.7 : 1
            }
          ]}
          onPress={handleUpload}
          disabled={isUploading}
        >
          {isUploading ? (
            <ActivityIndicator color={theme.colors.background} />
          ) : (
            <>
              <Ionicons name="cloud-upload" size={20} color={theme.colors.background} />
              <Text style={[styles.uploadButtonText, { color: theme.colors.background }]}>
                Upload Content
              </Text>
            </>
          )}
        </TouchableOpacity>
        
        <Text style={[styles.uploadNote, { color: theme.colors.textSecondary }]}>
          Content will be reviewed for copyright compliance before being published
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
  },
  guidelinesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  guidelinesToggleText: {
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    margin: 15,
    padding: 20,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    marginTop: 15,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  typeButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  copyrightWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    gap: 10,
  },
  copyrightWarningText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  uploadSection: {
    padding: 20,
    alignItems: 'center',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
    gap: 10,
    marginBottom: 15,
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  uploadNote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  guidelinesCard: {
    margin: 20,
    padding: 20,
    borderRadius: 12,
  },
  guidelinesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  guidelinesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  guidelinesText: {
    fontSize: 14,
    marginBottom: 15,
  },
  guidelinesList: {
    marginBottom: 20,
  },
  guidelineItem: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
  guidelinesButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  guidelinesButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default CopyrightContentUploadScreen;
