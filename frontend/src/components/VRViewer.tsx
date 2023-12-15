import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Environment, Sky } from '@react-three/drei';
import { VRButton, ARButton, XR } from '@react-three/xr';

interface VRViewerProps {
  assets: any[];
  onAssetSelect?: (asset: any) => void;
  className?: string;
}

const VRScene: React.FC<VRViewerProps> = ({ assets, onAssetSelect }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
    }
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      
      {/* Ground */}
      <mesh position={[0, -1, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#4ade80" />
      </mesh>

      {/* Assets */}
      {assets.map((asset, index) => (
        <mesh
          key={asset._id}
          position={[
            (index % 10) * 3 - 15,
            0,
            Math.floor(index / 10) * 3 - 15
          ]}
          onClick={() => onAssetSelect?.(asset)}
          castShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#8b5cf6" />
        </mesh>
      ))}

      <Environment preset="sunset" />
    </>
  );
};

const VRViewer: React.FC<VRViewerProps> = ({
  assets,
  onAssetSelect,
  className = ''
}) => {
  const [isVRSupported, setIsVRSupported] = useState(false);
  const [isARSupported, setIsARSupported] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);

  useEffect(() => {
    // Check VR support
    if ('xr' in navigator) {
      navigator.xr.isSessionSupported('immersive-vr').then(setIsVRSupported);
      navigator.xr.isSessionSupported('immersive-ar').then(setIsARSupported);
    }
  }, []);

  const handleAssetSelect = (asset: any) => {
    setSelectedAsset(asset);
    onAssetSelect?.(asset);
  };

  return (
    <div className={`relative ${className}`}>
      {/* VR/AR Controls */}
      <div className="absolute top-4 right-4 z-10 flex space-x-2">
        {isVRSupported && (
          <VRButton
            style={{
              background: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          />
        )}
        {isARSupported && (
          <ARButton
            style={{
              background: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          />
        )}
      </div>

      {/* 3D Scene */}
      <XR>
        <Canvas
          shadows
          camera={{ position: [0, 1.6, 3], fov: 75 }}
          style={{ background: 'linear-gradient(to bottom, #87ceeb, #98fb98)' }}
        >
          <VRScene assets={assets} onAssetSelect={handleAssetSelect} />
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={1}
            maxDistance={50}
          />
        </Canvas>
      </XR>

      {/* Asset Info Panel */}
      {selectedAsset && (
        <div className="absolute top-4 left-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-4 shadow-lg max-w-sm">
          <h3 className="font-semibold text-lg">{selectedAsset.name}</h3>
          <p className="text-sm text-gray-600 mt-1">{selectedAsset.description}</p>
          <div className="mt-2">
            <span className="inline-block px-2 py-1 bg-primary-500 text-white text-xs rounded-full">
              {selectedAsset.type}
            </span>
          </div>
          <div className="mt-2 text-sm">
            <p>Owner: {selectedAsset.owner?.username}</p>
            <p>Creator: {selectedAsset.creator?.username}</p>
          </div>
          <button
            onClick={() => setSelectedAsset(null)}
            className="mt-2 text-sm text-gray-500 hover:text-gray-700"
          >
            Close
          </button>
        </div>
      )}

      {/* VR Instructions */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 text-sm text-gray-600">
        <p>🥽 VR Mode: Use VR headset for immersive experience</p>
        <p>📱 AR Mode: Use mobile device for augmented reality</p>
        <p>🖱️ Mouse: Click and drag to rotate view</p>
      </div>

      {/* VR Support Warning */}
      {!isVRSupported && !isARSupported && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md text-center">
            <h3 className="text-lg font-semibold mb-2">VR/AR Not Supported</h3>
            <p className="text-gray-600 mb-4">
              Your device doesn't support VR or AR. Please use a compatible device or browser.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
            >
              Refresh Page
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VRViewer;
