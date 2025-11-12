/**
 * Chain Convergence Diagram Component
 * Visual representation like Cardano logo - chains converging toward center
 * Shows all connected chains and bridge relationships
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MultiChainBridgeService, { ChainBridge } from '../../services/MultiChainBridgeService';
import PluggableChainRegistry, { PluggableChain } from '../../services/PluggableChainRegistry';

interface ChainConvergenceDiagramProps {
  selectedChain?: string;
  onChainSelect?: (chainId: string) => void;
}

const { width } = Dimensions.get('window');
const CENTER_X = width / 2;
const CENTER_Y = 200;
const RADIUS = 150;

const ChainConvergenceDiagram: React.FC<ChainConvergenceDiagramProps> = ({
  selectedChain,
  onChainSelect
}) => {
  const [chains, setChains] = useState<PluggableChain[]>([]);
  const [bridges, setBridges] = useState<ChainBridge[]>([]);
  const [expanded, setExpanded] = useState(false);

  const chainRegistry = PluggableChainRegistry;
  const bridgeService = MultiChainBridgeService;

  useEffect(() => {
    loadChains();
  }, []);

  const loadChains = async () => {
    const allChains = chainRegistry.getAllChains();
    const allBridges = bridgeService.getAllBridges();
    setChains(allChains);
    setBridges(allBridges);
  };

  // Calculate positions for chains (converging toward center)
  const getChainPosition = (index: number, total: number) => {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2; // Start from top
    const distance = expanded ? RADIUS * 0.8 : RADIUS;
    
    return {
      x: CENTER_X + distance * Math.cos(angle),
      y: CENTER_Y + distance * Math.sin(angle),
      angle
    };
  };

  const getChainColor = (chain: PluggableChain) => {
    if (chain.type === 'eutxo') return '#0033AD'; // Cardano blue
    if (chain.type === 'account') return '#627EEA'; // Ethereum purple
    if (chain.type === 'utxo') return '#F7931A'; // Bitcoin orange
    return '#6B7280'; // Gray
  };

  const getChainIcon = (chain: PluggableChain) => {
    if (chain.metadata?.icon) return chain.metadata.icon;
    if (chain.type === 'eutxo') return 'cube';
    if (chain.type === 'account') return 'layers';
    if (chain.type === 'utxo') return 'diamond';
    return 'ellipse';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Chain Convergence</Text>
        <TouchableOpacity onPress={() => setExpanded(!expanded)}>
          <Ionicons 
            name={expanded ? 'contract' : 'expand'} 
            size={20} 
            color="#3154A5" 
          />
        </TouchableOpacity>
      </View>

      <View style={styles.diagramContainer}>
        {/* Center (EUTXO Core) */}
        <View style={[styles.centerCore, { left: CENTER_X - 30, top: CENTER_Y - 30 }]}>
          <Ionicons name="cube" size={24} color="#FFFFFF" />
          <Text style={styles.coreText}>EUTXO</Text>
          <Text style={styles.coreSubtext}>Core</Text>
        </View>

        {/* Chain Nodes */}
        {chains.map((chain, index) => {
          const position = getChainPosition(index, chains.length);
          const color = getChainColor(chain);
          const isSelected = selectedChain === chain.id;
          const isEUTXO = chain.type === 'eutxo';

          return (
            <React.Fragment key={chain.id}>
              {/* Connection Line to Center */}
              <View
                style={[
                  styles.connectionLine,
                  {
                    left: CENTER_X,
                    top: CENTER_Y,
                    width: Math.abs(position.x - CENTER_X),
                    height: Math.abs(position.y - CENTER_Y),
                    transform: [
                      {
                        rotate: `${Math.atan2(
                          position.y - CENTER_Y,
                          position.x - CENTER_X
                        )}rad`
                      }
                    ]
                  }
                ]}
              />

              {/* Chain Node */}
              <TouchableOpacity
                style={[
                  styles.chainNode,
                  {
                    left: position.x - 25,
                    top: position.y - 25,
                    backgroundColor: isSelected ? color : '#FFFFFF',
                    borderColor: color,
                    borderWidth: isEUTXO ? 3 : 2,
                    shadowColor: color,
                    shadowOpacity: isSelected ? 0.5 : 0.2,
                  }
                ]}
                onPress={() => onChainSelect?.(chain.id)}
              >
                <Ionicons 
                  name={getChainIcon(chain) as any} 
                  size={20} 
                  color={isSelected ? '#FFFFFF' : color} 
                />
                {expanded && (
                  <Text 
                    style={[
                      styles.chainLabel,
                      { color: isSelected ? '#FFFFFF' : '#111827' }
                    ]}
                    numberOfLines={1}
                  >
                    {chain.symbol}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Chain Name (on hover/expand) */}
              {expanded && (
                <View
                  style={[
                    styles.chainNameLabel,
                    {
                      left: position.x - 40,
                      top: position.y + 35,
                    }
                  ]}
                >
                  <Text style={styles.chainNameText}>{chain.name}</Text>
                  {chain.type === 'eutxo' && (
                    <View style={styles.eutxoBadge}>
                      <Text style={styles.eutxoBadgeText}>EUTXO</Text>
                    </View>
                  )}
                </View>
              )}
            </React.Fragment>
          );
        })}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#0033AD' }]} />
          <Text style={styles.legendText}>EUTXO (Core)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#627EEA' }]} />
          <Text style={styles.legendText}>Account-Based</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#F7931A' }]} />
          <Text style={styles.legendText}>UTXO</Text>
        </View>
      </View>

      {/* Stats */}
      <View style={styles.stats}>
        <Text style={styles.statsText}>
          {chains.length} Chains Connected
        </Text>
        <Text style={styles.statsText}>
          {bridges.length} Bridges Available
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  diagramContainer: {
    height: 400,
    position: 'relative',
    marginBottom: 16,
  },
  centerCore: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0033AD',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#0033AD',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  coreText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 2,
  },
  coreSubtext: {
    fontSize: 8,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  connectionLine: {
    position: 'absolute',
    backgroundColor: '#E5E7EB',
    height: 1,
    opacity: 0.3,
    zIndex: 1,
  },
  chainNode: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  chainLabel: {
    fontSize: 8,
    fontWeight: '600',
    marginTop: 2,
  },
  chainNameLabel: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 3,
  },
  chainNameText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  eutxoBadge: {
    marginTop: 2,
    backgroundColor: '#0033AD',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  eutxoBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 10,
    color: '#6B7280',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  statsText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default ChainConvergenceDiagram;

