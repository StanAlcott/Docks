import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Sky } from '@react-three/drei';
import { Physics, usePlane, useBox } from '@react-three/cannon';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { AssetType } from '@/utils/constants';

interface WorldViewerProps {
  assets: any[];
  onAssetSelect?: (asset: any) => void;
  className?: string;
}

const Ground: React.FC = () => {
  const [ref] = usePlane(() => ({
    rotation: [-Math.PI / 2, 0, 0],
    position: [0, 0, 0],
  }));

  return (
    <mesh ref={ref} receiveShadow>
      <planeGeometry args={[1000, 1000]} />
      <meshStandardMaterial color="#4ade80" />
    </mesh>
  );
};

const AssetObject: React.FC<{
  asset: any;
  position: [number, number, number];
  onClick: () => void;
}> = ({ asset, position, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
      meshRef.current.scale.setScalar(hovered ? 1.1 : 1);
    }
  });

  const getGeometry = () => {
    switch (asset.type) {
      case AssetType.LAND:
        return <boxGeometry args={[2, 0.5, 2]} />;
      case AssetType.BUILDING:
        return <boxGeometry args={[1, 2, 1]} />;
      case AssetType.ITEM:
        return <sphereGeometry args={[0.5]} />;
      case AssetType.CHARACTER:
        return <coneGeometry args={[0.5, 1.5]} />;
      default:
        return <boxGeometry args={[1, 1, 1]} />;
    }
  };

  const getColor = () => {
    switch (asset.type) {
      case AssetType.LAND:
        return '#8b5cf6';
      case AssetType.BUILDING:
        return '#f59e0b';
      case AssetType.ITEM:
        return '#10b981';
      case AssetType.CHARACTER:
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  return (
    <mesh
      ref={meshRef}
      position={position}
      onClick={onClick}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      castShadow
    >
      {getGeometry()}
      <meshStandardMaterial color={getColor()} />
    </mesh>
  );
};

const Scene: React.FC<WorldViewerProps> = ({ assets, onAssetSelect }) => {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      
      <Ground />
      
      <Environment preset="sunset" />
      
      {assets.map((asset, index) => (
        <AssetObject
          key={asset._id}
          asset={asset}
          position={[
            (index % 10) * 3 - 15,
            0.5,
            Math.floor(index / 10) * 3 - 15
          ]}
          onClick={() => onAssetSelect?.(asset)}
        />
      ))}
    </>
  );
};

const WorldViewer: React.FC<WorldViewerProps> = ({
  assets,
  onAssetSelect,
  className = ''
}) => {
  const [selectedAsset, setSelectedAsset] = useState<any>(null);

  const handleAssetSelect = (asset: any) => {
    setSelectedAsset(asset);
    onAssetSelect?.(asset);
  };

  return (
    <div className={`relative ${className}`}>
      <Canvas
        shadows
        camera={{ position: [10, 10, 10], fov: 75 }}
        style={{ background: 'linear-gradient(to bottom, #87ceeb, #98fb98)' }}
      >
        <Physics gravity={[0, -9.82, 0]}>
          <Scene assets={assets} onAssetSelect={handleAssetSelect} />
        </Physics>
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={5}
          maxDistance={50}
        />
      </Canvas>

      {/* Asset info panel */}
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

      {/* Controls info */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 text-sm text-gray-600">
        <p>🖱️ Left click: Select asset</p>
        <p>🖱️ Right click + drag: Rotate view</p>
        <p>🖱️ Scroll: Zoom in/out</p>
      </div>
    </div>
  );
};

export default WorldViewer;
