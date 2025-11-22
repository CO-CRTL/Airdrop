/**
 * FlowChartGL - Native WebGL flow chart visualization using expo-gl
 * Renders AI process flows, node connections, and real-time status updates
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Dimensions, Text, ActivityIndicator } from 'react-native';
import { AIProcessNode, AIProcessFlow } from '../../services/AIProcessVisualizationService';

// Dynamic import for expo-gl (handles case where it's still installing)
let GLView: any = null;
try {
  const expoGl = require('expo-gl');
  GLView = expoGl.GLView;
} catch (error) {
  console.warn('expo-gl not available yet:', error);
}

interface FlowChartGLProps {
  flow: AIProcessFlow | null;
  nodes?: AIProcessNode[];
  onNodeSelect?: (nodeId: string) => void;
  selectedNodeId?: string;
  viewMode?: '2d' | '3d';
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const FlowChartGL: React.FC<FlowChartGLProps> = ({
  flow,
  nodes,
  onNodeSelect,
  selectedNodeId,
  viewMode = '2d',
}) => {
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const [glAvailable, setGlAvailable] = useState(!!GLView);

  if (!GLView) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading GL renderer...</Text>
          <Text style={styles.loadingSubtext}>expo-gl is installing</Text>
        </View>
      </View>
    );
  }

  useEffect(() => {
    if (!glRef.current) return;

    const gl = glRef.current;
    const nodesToRender = nodes || flow?.nodes || [];

    // Initialize WebGL
    gl.clearColor(0.1, 0.1, 0.15, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Create shaders
    const vertexShaderSource = `
      attribute vec2 a_position;
      attribute vec4 a_color;
      varying vec4 v_color;
      
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
        v_color = a_color;
      }
    `;

    const fragmentShaderSource = `
      precision mediump float;
      varying vec4 v_color;
      
      void main() {
        gl_FragColor = v_color;
      }
    `;

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    
    if (!vertexShader || !fragmentShader) return;

    const program = createProgram(gl, vertexShader, fragmentShader);
    if (!program) return;

    gl.useProgram(program);

    // Get attribute locations
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const colorLocation = gl.getAttribLocation(program, 'a_color');

    // Set up viewport
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);

    // Normalize coordinates to -1 to 1
    const normalizeX = (x: number) => (x / gl.drawingBufferWidth) * 2 - 1;
    const normalizeY = (y: number) => 1 - (y / gl.drawingBufferHeight) * 2;

    // Draw connections (edges)
    nodesToRender.forEach((node) => {
      node.connections.forEach((connectedId) => {
        const connectedNode = nodesToRender.find((n) => n.id === connectedId);
        if (!connectedNode) return;

        // Draw line between nodes
        const x1 = normalizeX(node.position.x);
        const y1 = normalizeY(node.position.y);
        const x2 = normalizeX(connectedNode.position.x);
        const y2 = normalizeY(connectedNode.position.y);

        // Line color based on status
        const lineColor = getConnectionColor(node.status, connectedNode.status);

        drawLine(gl, x1, y1, x2, y2, lineColor, positionLocation, colorLocation);
      });
    });

    // Draw nodes
    nodesToRender.forEach((node) => {
      const x = normalizeX(node.position.x);
      const y = normalizeY(node.position.y);
      const isSelected = node.id === selectedNodeId;
      const nodeColor = getNodeColor(node.type, node.status, isSelected);
      const nodeSize = isSelected ? 0.03 : 0.02;

      drawNode(gl, x, y, nodeSize, nodeColor, positionLocation, colorLocation);
    });

    gl.endFrameEXP();
  }, [flow, nodes, selectedNodeId, viewMode]);

  const createShader = (
    gl: WebGLRenderingContext,
    type: number,
    source: string
  ): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }

    return shader;
  };

  const createProgram = (
    gl: WebGLRenderingContext,
    vertexShader: WebGLShader,
    fragmentShader: WebGLShader
  ): WebGLProgram | null => {
    const program = gl.createProgram();
    if (!program) return null;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }

    return program;
  };

  const drawLine = (
    gl: WebGLRenderingContext,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number[],
    positionLocation: number,
    colorLocation: number
  ) => {
    const positions = new Float32Array([x1, y1, x2, y2]);
    const colors = new Float32Array([...color, ...color]);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(colorLocation, 4, gl.FLOAT, false, 0, 0);

    gl.lineWidth(2.0);
    gl.drawArrays(gl.LINES, 0, 2);
  };

  const drawNode = (
    gl: WebGLRenderingContext,
    x: number,
    y: number,
    size: number,
    color: number[],
    positionLocation: number,
    colorLocation: number
  ) => {
    // Draw node as a circle (approximated with triangle fan)
    const segments = 16;
    const positions: number[] = [x, y]; // Center
    const colors: number[] = [...color];

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      positions.push(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
      colors.push(...color);
    }

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(colorLocation, 4, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.TRIANGLE_FAN, 0, segments + 2);
  };

  const getNodeColor = (
    type: AIProcessNode['type'],
    status: AIProcessNode['status'],
    isSelected: boolean
  ): number[] => {
    if (isSelected) return [1.0, 0.8, 0.0, 1.0]; // Yellow for selected

    switch (status) {
      case 'completed':
        return [0.2, 0.8, 0.2, 1.0]; // Green
      case 'running':
        return [0.2, 0.6, 1.0, 1.0]; // Blue
      case 'failed':
        return [1.0, 0.2, 0.2, 1.0]; // Red
      case 'warning':
        return [1.0, 0.6, 0.0, 1.0]; // Orange
      default:
        return [0.5, 0.5, 0.5, 1.0]; // Gray
    }
  };

  const getConnectionColor = (
    status1: AIProcessNode['status'],
    status2: AIProcessNode['status']
  ): number[] => {
    if (status1 === 'failed' || status2 === 'failed') {
      return [1.0, 0.2, 0.2, 0.5]; // Red
    }
    if (status1 === 'warning' || status2 === 'warning') {
      return [1.0, 0.6, 0.0, 0.5]; // Orange
    }
    return [0.5, 0.5, 0.5, 0.3]; // Gray
  };

  return (
    <View style={styles.container}>
      <GLView
        style={styles.glView}
        onContextCreate={(gl) => {
          glRef.current = gl;
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  glView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  loadingSubtext: {
    fontSize: 12,
    color: '#999',
  },
});

export default FlowChartGL;

