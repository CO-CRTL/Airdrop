import React, { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import NASAAPIService, { SpaceObject, ISSPosition } from '../services/NASAAPIService';

interface SpaceMapVisualizationProps {
  spaceObjects: SpaceObject[];
  currentLocation?: { lat: number; lng: number };
  onObjectSelect?: (object: SpaceObject) => void;
  selectedObject?: SpaceObject | null;
}

interface Constellation {
  name: string;
  stars: { x: number; y: number }[];
  color: string;
}

const CONSTELLATIONS: Constellation[] = [
  {
    name: 'Ursa Major (Big Dipper)',
    stars: [
      { x: 50, y: 30 }, { x: 60, y: 35 }, { x: 70, y: 32 },
      { x: 75, y: 40 }, { x: 65, y: 50 }, { x: 55, y: 48 }, { x: 52, y: 42 }
    ],
    color: '#FFD700'
  },
  {
    name: 'Orion',
    stars: [
      { x: 40, y: 60 }, { x: 50, y: 65 }, { x: 45, y: 70 },
      { x: 55, y: 75 }, { x: 50, y: 80 }
    ],
    color: '#FF6347'
  },
  {
    name: 'Cassiopeia',
    stars: [
      { x: 20, y: 20 }, { x: 25, y: 25 }, { x: 30, y: 22 },
      { x: 35, y: 27 }, { x: 40, y: 24 }
    ],
    color: '#9370DB'
  },
  {
    name: 'Leo',
    stars: [
      { x: 60, y: 70 }, { x: 70, y: 75 }, { x: 80, y: 72 },
      { x: 75, y: 85 }, { x: 65, y: 82 }
    ],
    color: '#FFA500'
  },
  {
    name: 'Scorpius',
    stars: [
      { x: 70, y: 50 }, { x: 75, y: 55 }, { x: 80, y: 60 },
      { x: 85, y: 65 }, { x: 90, y: 70 }, { x: 85, y: 75 }
    ],
    color: '#FF0000'
  },
  {
    name: 'Cygnus (Northern Cross)',
    stars: [
      { x: 80, y: 30 }, { x: 85, y: 40 }, { x: 90, y: 35 },
      { x: 85, y: 50 }, { x: 80, y: 45 }
    ],
    color: '#00CED1'
  }
];

const SpaceMapVisualization: React.FC<SpaceMapVisualizationProps> = ({
  spaceObjects,
  currentLocation,
  onObjectSelect,
  selectedObject
}) => {
  const [issPosition, setISSPosition] = useState<ISSPosition | null>(null);
  const [isTrackingISS, setIsTrackingISS] = useState(false);
  const [viewMode, setViewMode] = useState<'earth' | 'space' | 'solar'>('earth');
  const [timeSpeed, setTimeSpeed] = useState<number>(1); // 1x, 2x, 5x, 10x
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const nasaService = NASAAPIService.getInstance();

  // Update ISS position every 5 seconds
  useEffect(() => {
    const updateISSPosition = async () => {
      try {
        const position = await nasaService.getISSPosition();
        setISSPosition(position);
      } catch (error) {
        console.error('Error updating ISS position:', error);
      }
    };

    updateISSPosition();
    const interval = setInterval(updateISSPosition, 5000);
    return () => clearInterval(interval);
  }, []);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      if (canvasRef.current) {
        drawSpaceMap();
      }
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [spaceObjects, issPosition, viewMode, timeSpeed]);

  const drawSpaceMap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // Draw background based on view mode
    drawBackground(ctx, width, height);

    // Draw constellations if in space mode (looking up from earth)
    if (viewMode === 'earth') {
      drawConstellations(ctx, width, height);
    }

    // Draw space objects
    spaceObjects.forEach(obj => {
      drawSpaceObject(ctx, obj, width, height);
    });

    // Draw ISS if tracking
    if (isTrackingISS && issPosition) {
      drawISS(ctx, issPosition, width, height);
    }

    // Draw current location if available
    if (currentLocation) {
      drawCurrentLocation(ctx, currentLocation, width, height);
    }
  };

  const drawBackground = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const gradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, width/2);
    
    switch (viewMode) {
      case 'earth':
        gradient.addColorStop(0, '#1e3a8a'); // Deep blue center
        gradient.addColorStop(0.7, '#1e40af'); // Blue
        gradient.addColorStop(1, '#000000'); // Black space
        break;
      case 'space':
        gradient.addColorStop(0, '#000000'); // Black center
        gradient.addColorStop(0.5, '#1a1a2e'); // Dark blue
        gradient.addColorStop(1, '#16213e'); // Darker blue
        break;
      case 'solar':
        gradient.addColorStop(0, '#fbbf24'); // Sun yellow
        gradient.addColorStop(0.3, '#f59e0b'); // Orange
        gradient.addColorStop(0.7, '#dc2626'); // Red
        gradient.addColorStop(1, '#000000'); // Black space
        break;
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Add stars
    drawStars(ctx, width, height);
  };

  const drawStars = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.fillStyle = 'white';
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const size = Math.random() * 2;
      
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawConstellations = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    CONSTELLATIONS.forEach(constellation => {
      if (constellation.stars.length < 2) return;

      // Draw constellation lines
      ctx.strokeStyle = constellation.color + '60';
      ctx.lineWidth = 1;
      ctx.setLineDash([]);

      for (let i = 0; i < constellation.stars.length - 1; i++) {
        const star1 = constellation.stars[i];
        const star2 = constellation.stars[i + 1];
        
        // Scale star positions to canvas size
        const x1 = (star1.x / 100) * width;
        const y1 = (star1.y / 100) * height;
        const x2 = (star2.x / 100) * width;
        const y2 = (star2.y / 100) * height;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Draw constellation stars
      constellation.stars.forEach(star => {
        const x = (star.x / 100) * width;
        const y = (star.y / 100) * height;
        
        // Draw star
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();

        // Add glow
        const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, 8);
        glowGradient.addColorStop(0, constellation.color + '80');
        glowGradient.addColorStop(1, constellation.color + '00');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  };

  const drawSpaceObject = (ctx: CanvasRenderingContext2D, obj: SpaceObject, width: number, height: number) => {
    if (!obj.coordinates.lat || !obj.coordinates.lng) return;

    // Convert lat/lng to screen coordinates
    const x = (obj.coordinates.lng + 180) * (width / 360);
    const y = (90 - obj.coordinates.lat) * (height / 180);

    // Set color based on object type
    let color = '#3b82f6';
    let size = 6;
    
    switch (obj.type) {
      case 'spacecraft':
        color = '#8b5cf6';
        size = 8;
        break;
      case 'satellite':
        color = '#10b981';
        size = 6;
        break;
      case 'asteroid':
        color = '#f59e0b';
        size = 4;
        break;
      case 'natural_event':
        color = '#ef4444';
        size = 10;
        break;
    }

    // Draw object
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    // Add glow effect
    const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
    glowGradient.addColorStop(0, color + '40');
    glowGradient.addColorStop(1, color + '00');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(x, y, size * 3, 0, Math.PI * 2);
    ctx.fill();

    // Draw name if selected
    if (selectedObject?.id === obj.id) {
      ctx.fillStyle = 'white';
      ctx.font = '12px Arial';
      ctx.fillText(obj.name, x + size + 5, y - 5);
    }
  };

  const drawISS = (ctx: CanvasRenderingContext2D, iss: ISSPosition, width: number, height: number) => {
    const x = (iss.longitude + 180) * (width / 360);
    const y = (90 - iss.latitude) * (height / 180);

    // Draw ISS trail
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x - 20, y);
    ctx.lineTo(x + 20, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw ISS
    ctx.fillStyle = '#8b5cf6';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();

    // Add pulsing effect
    const pulseGradient = ctx.createRadialGradient(x, y, 0, x, y, 15);
    pulseGradient.addColorStop(0, '#8b5cf640');
    pulseGradient.addColorStop(1, '#8b5cf600');
    ctx.fillStyle = pulseGradient;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();

    // Draw ISS info
    ctx.fillStyle = 'white';
    ctx.font = 'bold 14px Arial';
    ctx.fillText('ISS', x + 8, y - 8);
    
    ctx.font = '10px Arial';
    ctx.fillText(`${iss.altitude.toFixed(0)}km`, x + 8, y + 4);
    ctx.fillText(`${iss.velocity.toFixed(0)} km/h`, x + 8, y + 16);
  };

  const drawCurrentLocation = (ctx: CanvasRenderingContext2D, location: { lat: number; lng: number }, width: number, height: number) => {
    const x = (location.lng + 180) * (width / 360);
    const y = (90 - location.lat) * (height / 180);

    // Draw location marker
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Add pulsing effect
    const pulseGradient = ctx.createRadialGradient(x, y, 0, x, y, 12);
    pulseGradient.addColorStop(0, '#ef444440');
    pulseGradient.addColorStop(1, '#ef444400');
    ctx.fillStyle = pulseGradient;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Find clicked object
    const clickedObject = spaceObjects.find(obj => {
      if (!obj.coordinates.lat || !obj.coordinates.lng) return false;
      
      const objX = (obj.coordinates.lng + 180) * (canvas.width / 360);
      const objY = (90 - obj.coordinates.lat) * (canvas.height / 180);
      
      const distance = Math.sqrt((x - objX) ** 2 + (y - objY) ** 2);
      return distance < 20; // Click radius
    });

    if (clickedObject && onObjectSelect) {
      onObjectSelect(clickedObject);
    }
  };

  return (
    <div className="relative w-full h-full bg-black rounded-lg overflow-hidden">
      {/* Controls */}
      <div className="absolute top-4 left-4 z-10 space-y-2">
        <div className="bg-black bg-opacity-50 rounded-lg p-2">
          <div className="flex space-x-1">
            {[
              { mode: 'earth', icon: 'globe', label: 'Earth' },
              { mode: 'space', icon: 'planet', label: 'Space' },
              { mode: 'solar', icon: 'sunny', label: 'Solar' }
            ].map(({ mode, icon, label }) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode as any)}
                className={`p-2 rounded text-xs ${
                  viewMode === mode 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Ionicons name={icon as any} size={16} />
              </button>
            ))}
          </div>
        </div>

        <div className="bg-black bg-opacity-50 rounded-lg p-2">
          <div className="flex items-center space-x-2">
            <Ionicons name="speedometer" size={16} color="white" />
            <input
              type="range"
              min="1"
              max="10"
              value={timeSpeed}
              onChange={(e) => setTimeSpeed(parseInt(e.target.value))}
              className="w-20"
            />
            <span className="text-white text-xs">{timeSpeed}x</span>
          </div>
        </div>

        <button
          onClick={() => setIsTrackingISS(!isTrackingISS)}
          className={`p-2 rounded text-xs ${
            isTrackingISS 
              ? 'bg-purple-500 text-white' 
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          <Ionicons name="rocket" size={16} />
          <span className="ml-1">ISS</span>
        </button>
      </div>

      {/* Info Panel */}
      <div className="absolute top-4 right-4 z-10">
        <div className="bg-black bg-opacity-50 rounded-lg p-3 text-white text-xs">
          <div className="space-y-1">
            <div>Objects: {spaceObjects.length}</div>
            {issPosition && (
              <div>ISS: {issPosition.altitude.toFixed(0)}km</div>
            )}
            <div>Mode: {viewMode}</div>
            <div>Speed: {timeSpeed}x</div>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-full cursor-crosshair"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-10">
        <div className="bg-black bg-opacity-50 rounded-lg p-3 text-white text-xs max-h-96 overflow-y-auto">
          <div className="space-y-1 mb-2 pb-2 border-b border-gray-600">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span>Spacecraft</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span>Satellites</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span>Asteroids</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>Events</span>
            </div>
          </div>
          
          {viewMode === 'earth' && (
            <div className="space-y-1">
              <div className="text-xs font-semibold mb-1">Constellations:</div>
              {CONSTELLATIONS.map((constellation, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: constellation.color }}
                  ></div>
                  <span className="text-xs">{constellation.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpaceMapVisualization;
