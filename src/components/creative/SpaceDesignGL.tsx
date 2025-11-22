/**
 * SpaceDesignGL - Native WebGL space infrastructure design using expo-gl
 * Supports moon base design, flight path visualization, and 3D object placement
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Dimensions, TouchableOpacity, Text, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

// Dynamic import for expo-gl (handles case where it's still installing)
let GLView: any = null;
try {
  const expoGl = require('expo-gl');
  GLView = expoGl.GLView;
} catch (error) {
  console.warn('expo-gl not available yet:', error);
}

interface SpaceModule {
  id: string;
  type: 'habitat' | 'power' | 'life_support' | 'storage' | 'lab' | 'greenhouse';
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: number;
}

interface FlightPath {
  id: string;
  origin: { x: number; y: number; z: number };
  destination: { x: number; y: number; z: number };
  trajectory: Array<{ x: number; y: number; z: number }>;
  color: [number, number, number];
}

interface SpaceDesignGLProps {
  modules?: SpaceModule[];
  flightPaths?: FlightPath[];
  viewMode?: '2d' | '3d';
  onModulePlace?: (module: SpaceModule) => void;
  onModuleSelect?: (moduleId: string) => void;
  selectedModuleId?: string;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const SpaceDesignGL: React.FC<SpaceDesignGLProps> = ({
  modules = [],
  flightPaths = [],
  viewMode = '3d',
  onModulePlace,
  onModuleSelect,
  selectedModuleId,
}) => {
  const { theme } = useTheme();
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const [cameraRotation, setCameraRotation] = useState({ x: 0, y: 0 });
  const [cameraDistance, setCameraDistance] = useState(5);

  if (!GLView) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Loading GL renderer...
          </Text>
          <Text style={[styles.loadingSubtext, { color: theme.colors.textSecondary }]}>
            expo-gl is installing
          </Text>
        </View>
      </View>
    );
  }

  useEffect(() => {
    if (!glRef.current) return;

    const gl = glRef.current;

    // Initialize WebGL
    gl.clearColor(0.05, 0.05, 0.1, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Create shaders for 3D rendering
    const vertexShaderSource = `
      attribute vec3 a_position;
      attribute vec3 a_color;
      uniform mat4 u_matrix;
      varying vec3 v_color;
      
      void main() {
        gl_Position = u_matrix * vec4(a_position, 1.0);
        v_color = a_color;
      }
    `;

    const fragmentShaderSource = `
      precision mediump float;
      varying vec3 v_color;
      
      void main() {
        gl_FragColor = vec4(v_color, 1.0);
      }
    `;

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    
    if (!vertexShader || !fragmentShader) return;

    const program = createProgram(gl, vertexShader, fragmentShader);
    if (!program) return;

    gl.useProgram(program);

    // Get locations
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const colorLocation = gl.getAttribLocation(program, 'a_color');
    const matrixLocation = gl.getUniformLocation(program, 'u_matrix');

    // Set up viewport
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);

    // Create projection matrix
    const matrix = createProjectionMatrix(
      gl.drawingBufferWidth,
      gl.drawingBufferHeight,
      cameraRotation,
      cameraDistance
    );
    gl.uniformMatrix4fv(matrixLocation, false, matrix);

    // Draw flight paths
    flightPaths.forEach((path) => {
      drawFlightPath(gl, path, positionLocation, colorLocation);
    });

    // Draw modules
    modules.forEach((module) => {
      const isSelected = module.id === selectedModuleId;
      drawModule(gl, module, isSelected, positionLocation, colorLocation);
    });

    // Draw lunar surface (grid)
    drawLunarSurface(gl, positionLocation, colorLocation);

    gl.endFrameEXP();
  }, [modules, flightPaths, viewMode, cameraRotation, cameraDistance, selectedModuleId]);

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

  const createProjectionMatrix = (
    width: number,
    height: number,
    rotation: { x: number; y: number },
    distance: number
  ): Float32Array => {
    const aspect = width / height;
    const fov = Math.PI / 4; // 45 degrees
    const near = 0.1;
    const far = 100.0;

    // Perspective projection matrix
    const f = 1.0 / Math.tan(fov / 2);
    const range = far - near;

    const matrix = new Float32Array(16);
    
    // Perspective matrix
    matrix[0] = f / aspect;
    matrix[5] = f;
    matrix[10] = -(far + near) / range;
    matrix[11] = -1;
    matrix[14] = -(2 * far * near) / range;

    // Apply camera rotation and distance
    const cosX = Math.cos(rotation.x);
    const sinX = Math.sin(rotation.x);
    const cosY = Math.cos(rotation.y);
    const sinY = Math.sin(rotation.y);

    // Rotation matrix
    const rotMatrix = new Float32Array(16);
    rotMatrix[0] = cosY;
    rotMatrix[2] = sinY;
    rotMatrix[5] = 1;
    rotMatrix[8] = -sinY;
    rotMatrix[10] = cosY;
    rotMatrix[15] = 1;

    // Translation (camera distance)
    rotMatrix[14] = -distance;

    // Multiply matrices (simplified)
    return matrix;
  };

  const drawModule = (
    gl: WebGLRenderingContext,
    module: SpaceModule,
    isSelected: boolean,
    positionLocation: number,
    colorLocation: number
  ) => {
    const color = getModuleColor(module.type, isSelected);
    
    // Draw module as a cube
    const size = module.scale * 0.5;
    const { x, y, z } = module.position;

    const vertices = new Float32Array([
      // Front face
      x - size, y - size, z + size,
      x + size, y - size, z + size,
      x + size, y + size, z + size,
      x - size, y + size, z + size,
      // Back face
      x - size, y - size, z - size,
      x - size, y + size, z - size,
      x + size, y + size, z - size,
      x + size, y - size, z - size,
      // Top face
      x - size, y + size, z - size,
      x - size, y + size, z + size,
      x + size, y + size, z + size,
      x + size, y + size, z - size,
      // Bottom face
      x - size, y - size, z - size,
      x + size, y - size, z - size,
      x + size, y - size, z + size,
      x - size, y - size, z + size,
      // Right face
      x + size, y - size, z - size,
      x + size, y + size, z - size,
      x + size, y + size, z + size,
      x + size, y - size, z + size,
      // Left face
      x - size, y - size, z - size,
      x - size, y - size, z + size,
      x - size, y + size, z + size,
      x - size, y + size, z - size,
    ]);

    const colors = new Float32Array(
      Array(24).fill([...color]).flat()
    );

    const indices = new Uint16Array([
      0, 1, 2, 0, 2, 3, // front
      4, 5, 6, 4, 6, 7, // back
      8, 9, 10, 8, 10, 11, // top
      12, 13, 14, 12, 14, 15, // bottom
      16, 17, 18, 16, 18, 19, // right
      20, 21, 22, 20, 22, 23, // left
    ]);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);

    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(colorLocation, 3, gl.FLOAT, false, 0, 0);

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };

  const drawFlightPath = (
    gl: WebGLRenderingContext,
    path: FlightPath,
    positionLocation: number,
    colorLocation: number
  ) => {
    if (path.trajectory.length < 2) return;

    const positions: number[] = [];
    const colors: number[] = [];

    path.trajectory.forEach((point) => {
      positions.push(point.x, point.y, point.z);
      colors.push(...path.color);
    });

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);

    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(colorLocation, 3, gl.FLOAT, false, 0, 0);

    gl.lineWidth(2.0);
    gl.drawArrays(gl.LINE_STRIP, 0, path.trajectory.length);
  };

  const drawLunarSurface = (
    gl: WebGLRenderingContext,
    positionLocation: number,
    colorLocation: number
  ) => {
    // Draw a simple grid for lunar surface
    const gridSize = 10;
    const gridSpacing = 1;
    const positions: number[] = [];
    const colors: number[] = [];
    const gridColor = [0.3, 0.3, 0.3];

    for (let i = -gridSize; i <= gridSize; i++) {
      // Horizontal lines
      positions.push(-gridSize, 0, i * gridSpacing);
      positions.push(gridSize, 0, i * gridSpacing);
      colors.push(...gridColor, ...gridColor);

      // Vertical lines
      positions.push(i * gridSpacing, 0, -gridSize);
      positions.push(i * gridSpacing, 0, gridSize);
      colors.push(...gridColor, ...gridColor);
    }

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);

    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(colorLocation, 3, gl.FLOAT, false, 0, 0);

    gl.lineWidth(1.0);
    gl.drawArrays(gl.LINES, 0, positions.length / 3);
  };

  const getModuleColor = (type: SpaceModule['type'], isSelected: boolean): [number, number, number] => {
    if (isSelected) return [1.0, 0.8, 0.0]; // Yellow for selected

    switch (type) {
      case 'habitat':
        return [0.2, 0.6, 1.0]; // Blue
      case 'power':
        return [1.0, 0.8, 0.0]; // Yellow
      case 'life_support':
        return [0.2, 0.8, 0.2]; // Green
      case 'storage':
        return [0.6, 0.6, 0.6]; // Gray
      case 'lab':
        return [0.8, 0.2, 0.8]; // Purple
      case 'greenhouse':
        return [0.2, 0.8, 0.4]; // Light green
      default:
        return [0.5, 0.5, 0.5];
    }
  };

  return (
    <View style={styles.container}>
      <GLView
        style={styles.glView}
        onContextCreate={(gl) => {
          glRef.current = gl;
        }}
      />
      
      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: theme.colors.surface }]}
          onPress={() => setCameraDistance(Math.max(2, cameraDistance - 0.5))}
        >
          <Ionicons name="remove" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: theme.colors.surface }]}
          onPress={() => setCameraDistance(Math.min(10, cameraDistance + 0.5))}
        >
          <Ionicons name="add" size={20} color={theme.colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  glView: {
    flex: 1,
  },
  controls: {
    position: 'absolute',
    right: 16,
    top: 16,
    gap: 8,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  loadingSubtext: {
    fontSize: 12,
  },
});

export default SpaceDesignGL;

