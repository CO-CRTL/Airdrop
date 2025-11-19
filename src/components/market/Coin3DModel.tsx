/**
 * Coin3DModel - 3D model visualization for coins
 * Uses WebView to render 3D models (Three.js, Babylon.js, etc.)
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

interface Coin3DModelProps {
  coinSymbol: string;
  coinName: string;
  modelUrl?: string;
  rotationSpeed?: number;
  cameraDistance?: number;
  onError?: (error: string) => void;
}

const Coin3DModel: React.FC<Coin3DModelProps> = ({
  coinSymbol,
  coinName,
  modelUrl,
  rotationSpeed = 0.5,
  cameraDistance = 5,
  onError,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Generate HTML for Three.js 3D model
  const generate3DHTML = () => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <style>
    body {
      margin: 0;
      padding: 0;
      overflow: hidden;
      background: transparent;
    }
    canvas {
      display: block;
    }
  </style>
</head>
<body>
  <script>
    let scene, camera, renderer, coin;
    let rotationSpeed = ${rotationSpeed};
    let isPaused = false;

    function init() {
      // Scene
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf0f0f0);

      // Camera
      camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = ${cameraDistance};

      // Renderer
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      document.body.appendChild(renderer.domElement);

      // Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(5, 5, 5);
      scene.add(directionalLight);

      // Create coin geometry (cylinder)
      const geometry = new THREE.CylinderGeometry(1, 1, 0.2, 32);
      const material = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        metalness: 0.8,
        roughness: 0.2,
      });
      coin = new THREE.Mesh(geometry, material);
      scene.add(coin);

      // Add text on coin (simplified - using geometry)
      const textGeometry = new THREE.RingGeometry(0.7, 0.9, 32);
      const textMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        side: THREE.DoubleSide,
      });
      const textRing = new THREE.Mesh(textGeometry, textMaterial);
      textRing.rotation.x = Math.PI / 2;
      coin.add(textRing);

      // Handle window resize
      window.addEventListener('resize', onWindowResize, false);

      // Animation loop
      animate();
    }

    function animate() {
      requestAnimationFrame(animate);
      
      if (!isPaused && coin) {
        coin.rotation.y += rotationSpeed * 0.01;
      }
      
      renderer.render(scene, camera);
    }

    function onWindowResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // Pause/resume control
    window.addEventListener('message', function(event) {
      if (event.data === 'pause') {
        isPaused = true;
      } else if (event.data === 'resume') {
        isPaused = false;
      } else if (event.data === 'reset') {
        if (coin) {
          coin.rotation.y = 0;
        }
      }
    });

    init();
  </script>
</body>
</html>
    `;
  };

  const handleLoadEnd = () => {
    setLoading(false);
  };

  const handleError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    const errorMsg = nativeEvent.description || 'Failed to load 3D model';
    setError(errorMsg);
    setLoading(false);
    onError?.(errorMsg);
  };

  const handlePause = () => {
    setIsPaused(!isPaused);
    // Send message to WebView to pause/resume
  };

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>Failed to load 3D model</Text>
          <Text style={styles.errorSubtext}>{error}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{coinName} 3D Model</Text>
        <TouchableOpacity onPress={handlePause} style={styles.controlButton}>
          <Ionicons name={isPaused ? 'play' : 'pause'} size={20} color="#3154A5" />
        </TouchableOpacity>
      </View>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading 3D model...</Text>
        </View>
      )}
      <WebView
        source={{ html: generate3DHTML() }}
        style={styles.webview}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 300,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  controlButton: {
    padding: 8,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginTop: 12,
  },
  errorSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default Coin3DModel;

