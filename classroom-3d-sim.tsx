import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function ClassroomSimulator() {
  const mountRef = useRef(null);
  const [selectedObject, setSelectedObject] = useState('chair');
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const objectsRef = useRef([]);
  const isDraggingRef = useRef(false);
  const previousMouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!mountRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    sceneRef.current = scene;

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Floor
    const floorGeometry = new THREE.PlaneGeometry(20, 20);
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xd2b48c });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Walls
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xf5f5dc });
    
    // Back wall
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), wallMaterial);
    backWall.position.set(0, 4, -10);
    scene.add(backWall);

    // Left wall
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), wallMaterial);
    leftWall.position.set(-10, 4, 0);
    leftWall.rotation.y = Math.PI / 2;
    scene.add(leftWall);

    // Right wall
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), wallMaterial);
    rightWall.position.set(10, 4, 0);
    rightWall.rotation.y = -Math.PI / 2;
    scene.add(rightWall);

    // Blackboard
    const blackboard = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 3),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a })
    );
    blackboard.position.set(0, 4, -9.9);
    scene.add(blackboard);

    // Camera controls
    let theta = 0;
    let phi = Math.PI / 4;
    let radius = 12;

    const handleMouseDown = (e) => {
      if (e.button === 2 || e.button === 0) {
        isDraggingRef.current = true;
        previousMouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseMove = (e) => {
      if (!isDraggingRef.current) return;

      const deltaX = e.clientX - previousMouseRef.current.x;
      const deltaY = e.clientY - previousMouseRef.current.y;

      theta -= deltaX * 0.01;
      phi -= deltaY * 0.01;
      phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.1, phi));

      previousMouseRef.current = { x: e.clientX, y: e.clientY };

      updateCamera();
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e) => {
      e.preventDefault();
      radius += e.deltaY * 0.01;
      radius = Math.max(5, Math.min(25, radius));
      updateCamera();
    };

    const handleClick = (e) => {
      if (isDraggingRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects([floor]);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        addObject(point.x, point.z);
      }
    };

    const updateCamera = () => {
      camera.position.x = radius * Math.sin(phi) * Math.cos(theta);
      camera.position.y = radius * Math.cos(phi);
      camera.position.z = radius * Math.sin(phi) * Math.sin(theta);
      camera.lookAt(0, 0, 0);
    };

    const addObject = (x, z) => {
      let object;

      if (selectedObject === 'chair') {
        const group = new THREE.Group();
        
        // Seat
        const seat = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.1, 0.8),
          new THREE.MeshStandardMaterial({ color: 0x8b4513 })
        );
        seat.position.y = 0.5;
        seat.castShadow = true;
        group.add(seat);

        // Backrest
        const backrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.8, 0.1),
          new THREE.MeshStandardMaterial({ color: 0x8b4513 })
        );
        backrest.position.set(0, 0.9, -0.35);
        backrest.castShadow = true;
        group.add(backrest);

        // Legs
        for (let i = 0; i < 4; i++) {
          const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.5),
            new THREE.MeshStandardMaterial({ color: 0x654321 })
          );
          leg.position.set(
            i % 2 === 0 ? -0.3 : 0.3,
            0.25,
            i < 2 ? -0.3 : 0.3
          );
          leg.castShadow = true;
          group.add(leg);
        }

        object = group;
      } else if (selectedObject === 'podium') {
        const group = new THREE.Group();

        // Base
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1, 0.2, 1),
          new THREE.MeshStandardMaterial({ color: 0x654321 })
        );
        base.position.y = 0.1;
        base.castShadow = true;
        group.add(base);

        // Column
        const column = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 1, 0.8),
          new THREE.MeshStandardMaterial({ color: 0x8b4513 })
        );
        column.position.y = 0.7;
        column.castShadow = true;
        group.add(column);

        // Top
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.1, 0.8),
          new THREE.MeshStandardMaterial({ color: 0x654321 })
        );
        top.position.y = 1.25;
        top.castShadow = true;
        group.add(top);

        object = group;
      } else if (selectedObject === 'desk') {
        const group = new THREE.Group();

        // Desktop
        const desktop = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.1, 0.8),
          new THREE.MeshStandardMaterial({ color: 0x8b4513 })
        );
        desktop.position.y = 0.75;
        desktop.castShadow = true;
        group.add(desktop);

        // Legs
        for (let i = 0; i < 4; i++) {
          const leg = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.7, 0.1),
            new THREE.MeshStandardMaterial({ color: 0x654321 })
          );
          leg.position.set(
            i % 2 === 0 ? -0.65 : 0.65,
            0.35,
            i < 2 ? -0.35 : 0.35
          );
          leg.castShadow = true;
          group.add(leg);
        }

        object = group;
      }

      object.position.set(x, 0, z);
      scene.add(object);
      objectsRef.current.push(object);
    };

    renderer.domElement.addEventListener('mousedown', handleMouseDown);
    renderer.domElement.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('mouseup', handleMouseUp);
    renderer.domElement.addEventListener('wheel', handleWheel);
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Handle window resize
    const handleResize = () => {
      if (!mountRef.current) return;
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('mousedown', handleMouseDown);
      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('mouseup', handleMouseUp);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      renderer.domElement.removeEventListener('click', handleClick);
      if (mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, [selectedObject]);

  const clearObjects = () => {
    objectsRef.current.forEach(obj => {
      sceneRef.current.remove(obj);
    });
    objectsRef.current = [];
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gray-900">
      <div className="bg-gray-800 p-4 shadow-lg">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-white">3D Classroom Simulator</h1>
          <div className="flex gap-4 items-center">
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedObject('chair')}
                className={`px-4 py-2 rounded font-semibold transition ${
                  selectedObject === 'chair'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Chair
              </button>
              <button
                onClick={() => setSelectedObject('desk')}
                className={`px-4 py-2 rounded font-semibold transition ${
                  selectedObject === 'desk'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Desk
              </button>
              <button
                onClick={() => setSelectedObject('podium')}
                className={`px-4 py-2 rounded font-semibold transition ${
                  selectedObject === 'podium'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Podium
              </button>
            </div>
            <button
              onClick={clearObjects}
              className="px-4 py-2 bg-red-600 text-white rounded font-semibold hover:bg-red-700 transition"
            >
              Clear All
            </button>
          </div>
        </div>
      </div>
      
      <div className="flex-1 relative">
        <div ref={mountRef} className="w-full h-full" />
        <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white p-4 rounded text-sm">
          <div className="font-bold mb-2">Controls:</div>
          <div>🖱️ Click & Drag: Rotate camera 360°</div>
          <div>🖱️ Scroll: Zoom in/out</div>
          <div>👆 Click floor: Place selected object</div>
        </div>
      </div>
    </div>
  );
}