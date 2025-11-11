/**
 * EDI Diagram Card Component
 * Displays Edinburgh Decentralisation Index visualization
 * Supports compact and expanded views
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EDIScore } from '../../services/EdinburghDecentralisationIndexService';

interface EDIDiagramCardProps {
  edi: EDIScore;
  compact?: boolean;
  onExpand?: () => void;
  showInfoIcons?: boolean; // Show ? I C R TM icons
}

const EDIDiagramCard: React.FC<EDIDiagramCardProps> = ({ 
  edi, 
  compact = true, 
  onExpand,
  showInfoIcons = true
}) => {
  const [expanded, setExpanded] = useState(false);

  const handleExpand = () => {
    setExpanded(true);
    onExpand?.();
  };

  const handleCollapse = () => {
    setExpanded(false);
  };

  const getLevelColor = (level: EDIScore['level']) => {
    switch (level) {
      case 'high':
        return '#10B981'; // Green
      case 'medium':
        return '#F59E0B'; // Amber
      case 'low':
        return '#EF4444'; // Red
    }
  };

  const getLevelIcon = (level: EDIScore['level']) => {
    switch (level) {
      case 'high':
        return 'shield-checkmark';
      case 'medium':
        return 'shield-half';
      case 'low':
        return 'shield-outline';
    }
  };

  return (
    <>
      {/* Compact view - shows mini diagram */}
      {compact && !expanded && (
        <TouchableOpacity 
          style={styles.compactContainer}
          onPress={handleExpand}
          activeOpacity={0.7}
        >
          <View style={styles.compactHeader}>
            <View style={styles.scoreContainer}>
              <Ionicons 
                name={getLevelIcon(edi.level) as any} 
                size={16} 
                color={getLevelColor(edi.level)} 
              />
              <Text style={[styles.scoreText, { color: getLevelColor(edi.level) }]}>
                EDI {edi.score}
              </Text>
            </View>
            
            {showInfoIcons && (
              <View style={styles.infoIconsRow}>
                <Ionicons name="help-circle-outline" size={14} color="#6B7280" />
                <Ionicons name="information-circle-outline" size={14} color="#6B7280" />
                <Ionicons name="checkmark-circle-outline" size={14} color="#6B7280" />
                <Ionicons name="time-outline" size={14} color="#6B7280" />
                <Ionicons name="trademark-outline" size={14} color="#6B7280" />
              </View>
            )}
          </View>

          {/* Mini EDI visualization */}
          <View style={styles.miniDiagram}>
            <EDIMiniVisualization components={edi.components} />
          </View>
        </TouchableOpacity>
      )}

      {/* Expanded view - shows full diagram */}
      {expanded && (
        <Modal
          visible={expanded}
          transparent
          animationType="slide"
          onRequestClose={handleCollapse}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.expandedContainer}>
              <View style={styles.expandedHeader}>
                <Text style={styles.expandedTitle}>Edinburgh Decentralisation Index</Text>
                <TouchableOpacity onPress={handleCollapse} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <View style={styles.scoreDisplay}>
                <View style={[styles.scoreCircle, { borderColor: getLevelColor(edi.level) }]}>
                  <Text style={[styles.largeScoreText, { color: getLevelColor(edi.level) }]}>
                    {edi.score}
                  </Text>
                  <Text style={styles.scoreLabel}>EDI Score</Text>
                  <View style={[styles.levelBadge, { backgroundColor: getLevelColor(edi.level) }]}>
                    <Text style={styles.levelBadgeText}>{edi.level.toUpperCase()}</Text>
                  </View>
                </View>
              </View>

              {/* Full EDI diagram */}
              <View style={styles.fullDiagram}>
                <EDIFullDiagram diagram={edi.diagram} components={edi.components} />
              </View>

              {/* Component breakdown */}
              <View style={styles.componentsBreakdown}>
                <Text style={styles.componentsTitle}>Component Scores</Text>
                {Object.entries(edi.components).map(([key, value]) => (
                  <View key={key} style={styles.componentRow}>
                    <Text style={styles.componentLabel}>
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                    </Text>
                    <View style={styles.progressBarContainer}>
                      <View 
                        style={[
                          styles.progressBar, 
                          { width: `${value}%`, backgroundColor: getLevelColor(edi.level) }
                        ]} 
                      />
                    </View>
                    <Text style={styles.componentValue}>{value}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.lastUpdated}>
                Last updated: {new Date(edi.lastUpdated).toLocaleString()}
              </Text>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
};

/**
 * Mini EDI Visualization (compact view)
 */
const EDIMiniVisualization: React.FC<{ components: EDIScore['components'] }> = ({ components }) => {
  const centerX = 30;
  const centerY = 30;
  const radius = 20;

  const nodes = [
    { key: 'governance', angle: 0, value: components.governance },
    { key: 'infrastructure', angle: (2 * Math.PI) / 5, value: components.infrastructure },
    { key: 'ownership', angle: (4 * Math.PI) / 5, value: components.ownership },
    { key: 'data', angle: (6 * Math.PI) / 5, value: components.data },
    { key: 'network', angle: (8 * Math.PI) / 5, value: components.network }
  ];

  return (
    <View style={styles.miniVizContainer}>
      <View style={styles.miniViz}>
        {nodes.map((node, index) => {
          const x = centerX + radius * Math.cos(node.angle);
          const y = centerY + radius * Math.sin(node.angle);
          const size = (node.value / 100) * 8 + 4; // Scale node size by value
          
          return (
            <View
              key={node.key}
              style={[
                styles.miniNode,
                {
                  left: x - size / 2,
                  top: y - size / 2,
                  width: size,
                  height: size,
                  backgroundColor: `rgba(16, 185, 129, ${node.value / 100})`
                }
              ]}
            />
          );
        })}
        {/* Center dot */}
        <View style={[styles.centerDot, { left: centerX - 3, top: centerY - 3 }]} />
      </View>
    </View>
  );
};

/**
 * Full EDI Diagram (expanded view)
 */
const EDIFullDiagram: React.FC<{ 
  diagram: EDIScore['diagram']; 
  components: EDIScore['components'] 
}> = ({ diagram, components }) => {
  // This would render a more detailed visualization
  // For now, show a simplified version
  return (
    <View style={styles.fullVizContainer}>
      <Text style={styles.diagramNote}>
        Full interactive diagram visualization would be rendered here
      </Text>
      {/* In a real implementation, this would use a charting library like react-native-svg */}
    </View>
  );
};

const styles = StyleSheet.create({
  compactContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  compactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '700',
  },
  infoIconsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniDiagram: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniVizContainer: {
    width: 60,
    height: 60,
    position: 'relative',
  },
  miniViz: {
    width: 60,
    height: 60,
    position: 'relative',
  },
  miniNode: {
    position: 'absolute',
    borderRadius: 50,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  centerDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandedContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxHeight: '80%',
  },
  expandedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  expandedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  scoreDisplay: {
    alignItems: 'center',
    marginBottom: 24,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  largeScoreText: {
    fontSize: 36,
    fontWeight: '700',
  },
  scoreLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  levelBadge: {
    position: 'absolute',
    bottom: -8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  fullDiagram: {
    height: 200,
    marginBottom: 24,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullVizContainer: {
    width: '100%',
    height: '100%',
  },
  diagramNote: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },
  componentsBreakdown: {
    marginBottom: 16,
  },
  componentsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  componentLabel: {
    width: 100,
    fontSize: 12,
    color: '#6B7280',
  },
  progressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  componentValue: {
    width: 40,
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'right',
  },
  lastUpdated: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default EDIDiagramCard;


