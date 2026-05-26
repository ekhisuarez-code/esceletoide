/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Sliders, Play, Camera, Eye, HelpCircle, Sparkles, RefreshCw, User, Smile } from 'lucide-react';
import { Point } from '../types';

interface NeonColorOption {
  id: string;
  name: string;
  lineColor: string;
  jointColor: string;
  glowColor: string;
}

const NEON_COLORS: NeonColorOption[] = [
  { id: 'cyan', name: 'Neón Cian', lineColor: '#00f2fe', jointColor: '#4facfe', glowColor: 'rgba(0, 242, 254, 0.4)' },
  { id: 'emerald', name: 'Verde Eléctrico', lineColor: '#10b981', jointColor: '#34d399', glowColor: 'rgba(16, 185, 129, 0.4)' },
  { id: 'pink', name: 'Rosa Cyberpunk', lineColor: '#ff007f', jointColor: '#ff2a85', glowColor: 'rgba(255, 0, 127, 0.4)' },
  { id: 'solar', name: 'Ámbar Solar', lineColor: '#f59e0b', jointColor: '#fbbf24', glowColor: 'rgba(245, 158, 11, 0.4)' },
  { id: 'purple', name: 'Hipervioleta', lineColor: '#a855f7', jointColor: '#c084fc', glowColor: 'rgba(168, 85, 247, 0.4)' },
];

const GeminiSlingshot: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States for tracker configuration
  const [loading, setLoading] = useState<boolean>(true);
  
  // Combined tracking states to minimize React re-renders
  const [detections, setDetections] = useState({
    pose: false,
    left: false,
    right: false,
    face: false,
  });

  const poseDetected = detections.pose;
  const leftHandDetected = detections.left;
  const rightHandDetected = detections.right;
  const faceDetected = detections.face;

  // Track detections in a ref for fast comparison in the event loop
  const detectionsRef = useRef({
    pose: false,
    left: false,
    right: false,
    face: false,
  });

  const [selectedColor, setSelectedColor] = useState<NeonColorOption>(NEON_COLORS[0]);
  const [cameraOpacity, setCameraOpacity] = useState<number>(0.85); // 0 to 1
  const [lineWidth, setLineWidth] = useState<number>(3);
  const [jointRadius, setJointRadius] = useState<number>(5);
  const [extraPointsPerBone, setExtraPointsPerBone] = useState<number>(3); // Número de puntos adicionales interpolados entre articulaciones (0 a 10)
  const [enableGlow, setEnableGlow] = useState<boolean>(true);
  const [enableVisor, setEnableVisor] = useState<boolean>(true); // Activa visor cibernético por defecto en lugar de máscara
  const [enableCyberMesh, setEnableCyberMesh] = useState<boolean>(true); // Activa máscara/malla 3D para todo el cuerpo
  const [cyberMeshWidth, setCyberMeshWidth] = useState<number>(18); // Ancho o volumen de la malla corporal
  const [enableFaceMask, setEnableFaceMask] = useState<boolean>(true); // Activa máscara holográfica facial 3D detallada
  const [faceMaskDetail, setFaceMaskDetail] = useState<number>(6); // Nivel de detalle/resolución de la malla facial (1 a 10)
  const [enableLaserScanner, setEnableLaserScanner] = useState<boolean>(true); // Activa escáner láser horizontal en el rostro
  const [enableBodyTriangulation, setEnableBodyTriangulation] = useState<boolean>(true); // Activa malla de triangulación corporal completa 3D
  const [enableCyberSpine, setEnableCyberSpine] = useState<boolean>(true); // Activa columna vertebral y costillas holográficas
  const [showControls, setShowControls] = useState<boolean>(true);
  const [mirrorCamera, setMirrorCamera] = useState<boolean>(true);
  const [cameraActive, setCameraActive] = useState<boolean>(true);

  // Keep slider values accessible to rendering loop without reinitialize camera
  const configRef = useRef({
    selectedColor,
    cameraOpacity,
    lineWidth,
    jointRadius,
    extraPointsPerBone,
    enableGlow,
    enableVisor,
    enableCyberMesh,
    cyberMeshWidth,
    enableFaceMask,
    faceMaskDetail,
    enableLaserScanner,
    enableBodyTriangulation,
    enableCyberSpine,
    mirrorCamera
  });

  useEffect(() => {
    configRef.current = {
      selectedColor,
      cameraOpacity,
      lineWidth,
      jointRadius,
      extraPointsPerBone,
      enableGlow,
      enableVisor,
      enableCyberMesh,
      cyberMeshWidth,
      enableFaceMask,
      faceMaskDetail,
      enableLaserScanner,
      enableBodyTriangulation,
      enableCyberSpine,
      mirrorCamera
    };
  }, [selectedColor, cameraOpacity, lineWidth, jointRadius, extraPointsPerBone, enableGlow, enableVisor, enableCyberMesh, cyberMeshWidth, enableFaceMask, faceMaskDetail, enableLaserScanner, enableBodyTriangulation, enableCyberSpine, mirrorCamera]);

  useEffect(() => {
    if (!videoRef.current || !canvasRef.current || !containerRef.current || !cameraActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Measure initial size asynchronously using ResizeObserver to prevent layout thrashing
    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length > 0) {
        const { width, height } = entries[0].contentRect;
        canvas.width = width;
        canvas.height = height;
      }
    });
    resizeObserver.observe(container);

    let camera: any = null;
    let holistic: any = null;

    const onResults = (results: any) => {
      setLoading(false);

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const currentConfig = configRef.current;

      // 1. Draw Video Feed (if camera opacity > 0)
      if (currentConfig.cameraOpacity > 0 && results.image) {
        ctx.save();
        ctx.globalAlpha = currentConfig.cameraOpacity;
        ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      } else {
        // Dark velvet canvas if webcam is faded out completely
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Add elegant tech overlay lines if webcam is shown
      if (currentConfig.cameraOpacity > 0) {
        ctx.fillStyle = `rgba(10, 10, 10, ${1 - currentConfig.cameraOpacity})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // 2. Process Body & Hand Landmarks
      let poseFound = false;
      let leftHandFound = false;
      let rightHandFound = false;
      let faceFound = false;

      // Helper to dynamically calculate and draw extra nodes between connections
      const drawInnerGridPoints = (landmarks: any[], connections: any[]) => {
        if (!connections || !landmarks) return;
        const numExtra = currentConfig.extraPointsPerBone;
        if (numExtra === 0) return;

        ctx.save();
        connections.forEach(([startIdx, endIdx]) => {
          const ptStart = landmarks[startIdx];
          const ptEnd = landmarks[endIdx];
          if (ptStart && ptEnd && (ptStart.visibility === undefined || ptStart.visibility > 0.5) && (ptEnd.visibility === undefined || ptEnd.visibility > 0.5)) {
            const sx = ptStart.x * canvas.width;
            const sy = ptStart.y * canvas.height;
            const ex = ptEnd.x * canvas.width;
            const ey = ptEnd.y * canvas.height;

            for (let i = 1; i <= numExtra; i++) {
              const t = i / (numExtra + 1);
              const ix = sx + (ex - sx) * t;
              const iy = sy + (ey - sy) * t;

              // Draw neon midpoint dot
              ctx.beginPath();
              ctx.arc(ix, iy, currentConfig.jointRadius * 0.7, 0, Math.PI * 2);
              ctx.fillStyle = currentConfig.selectedColor.jointColor;
              ctx.fill();

              if (currentConfig.enableGlow) {
                ctx.beginPath();
                ctx.arc(ix, iy, currentConfig.jointRadius * 1.4, 0, Math.PI * 2);
                ctx.fillStyle = currentConfig.selectedColor.glowColor;
                ctx.fill();
              }
            }
          }
        });
        ctx.restore();
      };

      // Dibuja una malla tridimensional digital / máscara poligonal (Cyber Mesh) que envuelve el cuerpo hueso a hueso
      const drawHolographicMesh = (landmarks: any[], connections: any[]) => {
        if (!connections || !landmarks || !currentConfig.enableCyberMesh) return;
        const numExtra = currentConfig.extraPointsPerBone;
        const meshWidthBase = currentConfig.cyberMeshWidth;

        ctx.save();
        connections.forEach(([startIdx, endIdx]) => {
          const ptStart = landmarks[startIdx];
          const ptEnd = landmarks[endIdx];
          
          if (ptStart && ptEnd && 
              (ptStart.visibility === undefined || ptStart.visibility > 0.5) && 
              (ptEnd.visibility === undefined || ptEnd.visibility > 0.5)) {
            
            const sx = ptStart.x * canvas.width;
            const sy = ptStart.y * canvas.height;
            const ex = ptEnd.x * canvas.width;
            const ey = ptEnd.y * canvas.height;

            const dx = ex - sx;
            const dy = ey - sy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 8) return;

            // Vector normal unitario perpendicular al hueso
            const nx = -dy / dist;
            const ny = dx / dist;

            // Escalar el grosor/volumen de la malla según la longitud del segmento óseo para perspectiva 3D
            const scale = Math.min(1.5, Math.max(0.35, dist / 150));
            const w = meshWidthBase * scale;

            // Coordenadas de las barras laterales de la malla
            const sxL = sx + nx * w;
            const syL = sy + ny * w;
            const sxR = sx - nx * w;
            const syR = sy - ny * w;

            const exL = ex + nx * w;
            const eyL = ey + ny * w;
            const exR = ex - nx * w;
            const eyR = ey - ny * w;

            // 1. Dibujar rieles laterales neón tensados
            ctx.beginPath();
            ctx.moveTo(sxL, syL);
            ctx.lineTo(exL, eyL);
            ctx.moveTo(sxR, syR);
            ctx.lineTo(exR, eyR);
            ctx.strokeStyle = currentConfig.selectedColor.glowColor;
            ctx.lineWidth = currentConfig.lineWidth / 2.2;
            ctx.stroke();

            // 2. Coleccionar anillos transversales
            const ptsL: { x: number; y: number }[] = [{ x: sxL, y: syL }];
            const ptsR: { x: number; y: number }[] = [{ x: sxR, y: syR }];

            // Obtener todos los segmentos intermedios basados en la densidad de puntos extra
            const segmentsCount = numExtra > 0 ? numExtra : 3; // Incluso en densidad baja dibujamos algunos anillos de la malla para el look
            for (let i = 1; i <= segmentsCount; i++) {
              const t = i / (segmentsCount + 1);
              const px = sx + dx * t;
              const py = sy + dy * t;
              ptsL.push({ x: px + nx * w, y: py + ny * w });
              ptsR.push({ x: px - nx * w, y: py - ny * w });
            }

            ptsL.push({ x: exL, y: eyL });
            ptsR.push({ x: exR, y: eyR });

            // Dibujar las costillas transversales de la armería digital
            ctx.beginPath();
            for (let i = 0; i < ptsL.length; i++) {
              ctx.moveTo(ptsL[i].x, ptsL[i].y);
              ctx.lineTo(ptsR[i].x, ptsR[i].y);
            }
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = 0.5;
            ctx.stroke();

            // Dibujar las diagonales en X cruzadas (rejilla triangulada / malla de polígonos de máscara facial)
            ctx.beginPath();
            for (let i = 0; i < ptsL.length - 1; i++) {
              ctx.moveTo(ptsL[i].x, ptsL[i].y);
              ctx.lineTo(ptsR[i + 1].x, ptsR[i + 1].y);
              ctx.moveTo(ptsR[i].x, ptsR[i].y);
              ctx.lineTo(ptsL[i + 1].x, ptsL[i + 1].y);
            }
            ctx.strokeStyle = currentConfig.selectedColor.lineColor;
            ctx.lineWidth = 0.35;
            ctx.stroke();
          }
        });
        ctx.restore();
      };

      // Dibuja la armadura holográfica de triangulación para todo el cuerpo (Full Cybernetic Body Wireframe)
      const drawInteractiveBodyMesh = (landmarks: any[]) => {
        if (!landmarks || !currentConfig.enableBodyTriangulation) return;

        ctx.save();
        if (currentConfig.enableGlow) {
          ctx.shadowBlur = 8;
          ctx.shadowColor = currentConfig.selectedColor.lineColor;
        }

        const getPtCoord = (idx: number) => {
          const pt = landmarks[idx];
          return pt && (pt.visibility === undefined || pt.visibility > 0.5) 
            ? { x: pt.x * canvas.width, y: pt.y * canvas.height } 
            : null;
        };

        // Pares de index para triangulación biomecánica interactiva cruzada
        const customBodyLinks = [
          [11, 14], [12, 13], // Cruce de hombros y codos
          [13, 24], [14, 23], // Flancos codos a caderas opuestas
          [11, 24], [12, 23], // Cruce diagonal enorme de torso
          [13, 14],          // Conexión horizontal de codos
          [13, 16], [14, 15], // Conexión cruzada de muñecas/antebrazos
          [15, 16],          // Conexión horizontal de muñecas
          [23, 26], [24, 25], // Cruce de muslos (caderas a rodillas)
          [25, 26],          // Conexión horizontal de rodillas
          [25, 28], [26, 27], // Cruce de pantorrillas (rodillas a tobillos)
          [27, 28],          // Conexión horizontal de tobillos
          [29, 30], [31, 32], // Pies
          [27, 30], [28, 29]
        ];

        ctx.beginPath();
        customBodyLinks.forEach(([idxA, idxB]) => {
          const pA = getPtCoord(idxA);
          const pB = getPtCoord(idxB);
          if (pA && pB) {
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
          }
        });

        ctx.strokeStyle = currentConfig.selectedColor.glowColor;
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // Partículas en el baricentro de los cuadrantes corporales para densificar la rejilla
        ctx.beginPath();
        const centerPoints = [
          [11, 12, 23, 24],
          [23, 24, 25, 26],
          [25, 26, 27, 28]
        ];

        centerPoints.forEach(quad => {
          const pts = quad.map(idx => getPtCoord(idx)).filter(Boolean) as {x: number, y: number}[];
          if (pts.length === 4) {
            const cx = pts.reduce((sum, p) => sum + p.x, 0) / 4;
            const cy = pts.reduce((sum, p) => sum + p.y, 0) / 4;
            ctx.moveTo(cx + 2, cy);
            ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
          }
        });
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.restore();
      };

      // Dibuja la columna vertebral bio-mecánica interactiva (3D Cyber Spine)
      const drawBiomechanicalSpine = (landmarks: any[]) => {
        if (!landmarks || !currentConfig.enableCyberSpine) return;

        const getPtCoord = (idx: number) => {
          const pt = landmarks[idx];
          return pt && (pt.visibility === undefined || pt.visibility > 0.5) 
            ? { x: pt.x * canvas.width, y: pt.y * canvas.height } 
            : null;
        };

        const shL = getPtCoord(11);
        const shR = getPtCoord(12);
        const hipL = getPtCoord(23);
        const hipR = getPtCoord(24);

        if (shL && shR && hipL && hipR) {
          ctx.save();
          if (currentConfig.enableGlow) {
            ctx.shadowBlur = 10;
            ctx.shadowColor = currentConfig.selectedColor.lineColor;
          }

          const neckX = (shL.x + shR.x) / 2;
          const neckY = (shL.y + shR.y) / 2;
          const pelvisX = (hipL.x + hipR.x) / 2;
          const pelvisY = (hipL.y + hipR.y) / 2;

          const dx = pelvisX - neckX;
          const dy = pelvisY - neckY;
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len < 15) {
            ctx.restore();
            return;
          }

          const nx = -dy / len;
          const ny = dx / len;

          // 1. Canal espinal central (doble riel fino)
          const canalOffset = 2.5;
          ctx.beginPath();
          ctx.moveTo(neckX + nx * canalOffset, neckY + ny * canalOffset);
          ctx.lineTo(pelvisX + nx * canalOffset, pelvisY + ny * canalOffset);
          ctx.moveTo(neckX - nx * canalOffset, neckY - ny * canalOffset);
          ctx.lineTo(pelvisX - nx * canalOffset, pelvisY - ny * canalOffset);
          ctx.strokeStyle = currentConfig.selectedColor.lineColor;
          ctx.lineWidth = currentConfig.lineWidth / 3;
          ctx.stroke();

          // 2. Interpolación de 9 Vértebras
          const vCount = 9;
          for (let i = 0; i <= vCount; i++) {
            const t = i / vCount;
            const vx = neckX + dx * t;
            const vy = neckY + dy * t;

            const wingWidth = currentConfig.jointRadius * (2.8 - Math.sin(t * Math.PI) * 0.9);
            const lx = vx + nx * wingWidth;
            const ly = vy + ny * wingWidth;
            const rx = vx - nx * wingWidth;
            const ry = vy - ny * wingWidth;

            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(rx, ry);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.8;
            ctx.stroke();

            // Dibujar costillas curvadas hacia los flancos
            if (i > 1 && i < vCount - 1) {
              const ribCurveness = 5 + (wingWidth * 2);
              const ribEndX_L = lx + nx * ribCurveness;
              const ribEndY_L = ly + ny * 2;
              const ribEndX_R = rx - nx * ribCurveness;
              const ribEndY_R = ry + ny * 2;

              ctx.beginPath();
              ctx.moveTo(vx, vy);
              ctx.quadraticCurveTo(lx, ly, ribEndX_L, ribEndY_L);
              ctx.moveTo(vx, vy);
              ctx.quadraticCurveTo(rx, ry, ribEndX_R, ribEndY_R);
              ctx.strokeStyle = currentConfig.selectedColor.glowColor;
              ctx.lineWidth = 0.45;
              ctx.stroke();
            }

            // Cuerpo vertebral (disco neón brillante)
            ctx.beginPath();
            ctx.arc(vx, vy, currentConfig.jointRadius * 0.7, 0, Math.PI * 2);
            ctx.fillStyle = currentConfig.selectedColor.jointColor;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(vx, vy, currentConfig.jointRadius * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }

          ctx.restore();
        }
      };

      // Dibuja la máscara facial holográfica interactiva ultra-detallada (3D Cyber Face Mask)
      const drawInteractiveFaceMask = (landmarks: any[]) => {
        if (!landmarks || !currentConfig.enableFaceMask) return;
        faceFound = true;

        ctx.save();
        if (currentConfig.enableGlow) {
          ctx.shadowBlur = 12;
          ctx.shadowColor = currentConfig.selectedColor.lineColor;
        }

        const getPtCoord = (idx: number) => {
          const pt = landmarks[idx];
          return pt ? { x: pt.x * canvas.width, y: pt.y * canvas.height, z: pt.z } : null;
        };

        // 1. Contorno de la Mandíbula y Rostro Completo (Jawline / Silhouette)
        const jawlineIndices = [
          10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 
          400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 
          54, 103, 67, 109, 10
        ];

        // 2. Cejas (Eyebrows)
        const leftEyebrow = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
        const rightEyebrow = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];

        // 3. Ojos (Eyes Contours)
        const leftEyeContour = [33, 160, 158, 133, 153, 144, 33];
        const rightEyeContour = [263, 385, 387, 362, 373, 380, 263];

        // 4. Labios Externos (Lips Contour)
        const lipContour = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 185, 61];

        // 5. Nariz (Nose Bridge & Base)
        const noseBridge = [168, 6, 197, 195, 5];
        const noseBase = [98, 97, 2, 326, 327];

        const drawPath = (indices: number[], color: string, width: number, close = false) => {
          ctx.beginPath();
          let started = false;
          indices.forEach(idx => {
            const pt = getPtCoord(idx);
            if (pt) {
              if (!started) {
                ctx.moveTo(pt.x, pt.y);
                started = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            }
          });
          if (close) ctx.closePath();
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke();
        };

        // Dibujar curvas estructurales de la máscara
        drawPath(jawlineIndices, currentConfig.selectedColor.lineColor, currentConfig.lineWidth / 1.5);
        drawPath(leftEyebrow, currentConfig.selectedColor.lineColor, currentConfig.lineWidth / 2);
        drawPath(rightEyebrow, currentConfig.selectedColor.lineColor, currentConfig.lineWidth / 2);
        drawPath(leftEyeContour, '#ffffff', 1.2, true);
        drawPath(rightEyeContour, '#ffffff', 1.2, true);
        drawPath(lipContour, currentConfig.selectedColor.lineColor, currentConfig.lineWidth / 1.8, true);
        drawPath(noseBridge, currentConfig.selectedColor.lineColor, currentConfig.lineWidth / 2);
        drawPath(noseBase, currentConfig.selectedColor.lineColor, currentConfig.lineWidth / 2);

        // 6. Conexiones Poligonales Internas (Triangulación Cibernética / Malla de Alambre 3D)
        // Agregamos líneas cruzadas para dar un look ultra tecnológico 3D ("Iron Man face wireframe")
        // La densidad de la malla se controla dinámicamente según el slider faceMaskDetail (1 a 10)
        ctx.beginPath();
        
        // Conexiones de la frente a cejas y sienes
        const foreheadLinks = [
          [10, 109], [10, 338], [109, 67], [338, 297], 
          [109, 168], [338, 168], [168, 9], [9, 107], [9, 336]
        ];
        
        // Cejas a ojos y nariz
        const browEyeLinks = [
          [70, 33], [107, 133], [300, 263], [336, 362],
          [105, 158], [293, 385], [107, 168], [336, 168]
        ];

        // Ojos a mejillas y pómulos
        const cheekLinks = [
          [133, 116], [362, 345], [144, 117], [380, 346],
          [116, 123], [345, 352], [123, 147], [352, 376],
          [147, 152], [376, 152], [147, 58], [376, 288]
        ];

        // Nariz a pómulos y labios
        const noseLipLinks = [
          [2, 164], [5, 164], [164, 0], [0, 11], [11, 12],
          [2, 61], [2, 291], [98, 116], [327, 345],
          [2, 168], [168, 197]
        ];

        // Labios a barbilla y mandíbula lateral
        const chinLinks = [
          [61, 91], [291, 321], [17, 152], [314, 152], [84, 152],
          [91, 172], [321, 397], [181, 150], [405, 378],
          [17, 377], [17, 400]
        ];

        const allCustomConnections = [
          ...foreheadLinks,
          ...browEyeLinks,
          ...cheekLinks,
          ...noseLipLinks,
          ...chinLinks
        ];

        // Filtrar dinámicamente las conexiones secundarias para ajustar la densidad (regulador faceMaskDetail)
        allCustomConnections.forEach((pair, idx) => {
          // El slider faceMaskDetail (1 a 10) determina cuántas líneas de malla cruzadas renderizamos
          const detailThreshold = (idx % 10);
          if (detailThreshold >= currentConfig.faceMaskDetail) return;

          const p1 = getPtCoord(pair[0]);
          const p2 = getPtCoord(pair[1]);
          if (p1 && p2) {
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
          }
        });

        ctx.strokeStyle = currentConfig.selectedColor.glowColor;
        ctx.lineWidth = 0.55;
        ctx.stroke();

        // 7. Retícula de Partículas en los Puntos Clave Faciales
        // Dibujamos micro-nodos en las uniones para que parezca una constelación de datos interactiva
        const keyNodes = [
          10, 168, 9, 152, 33, 133, 263, 362, 116, 345, 147, 376, 2, 61, 291, 17, 288, 58
        ];
        keyNodes.forEach(idx => {
          const pt = getPtCoord(idx);
          if (pt) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, Math.min(3, currentConfig.jointRadius * 0.5), 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, Math.min(6, currentConfig.jointRadius * 1.1), 0, Math.PI * 2);
            ctx.strokeStyle = currentConfig.selectedColor.jointColor;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });

        // 8. Escáner Láser de Rostro (Face Scan Simulation HUD)
        if (currentConfig.enableLaserScanner) {
          // Obtener límites del bounding box
          let minY = Infinity, maxY = -Infinity;
          let minX = Infinity, maxX = -Infinity;
          landmarks.forEach(pt => {
            if (pt.y < minY) minY = pt.y;
            if (pt.y > maxY) maxY = pt.y;
            if (pt.x < minX) minX = pt.x;
            if (pt.x > maxX) maxX = pt.x;
          });

          if (minY !== Infinity && maxY !== -Infinity) {
            const padY = 0.05; // Margen extra
            const boxMinY = (minY - padY) * canvas.height;
            const boxMaxY = (maxY + padY) * canvas.height;
            const boxMinX = (minX - padY) * canvas.width;
            const boxMaxX = (maxX + padY) * canvas.width;
            const boxHeight = boxMaxY - boxMinY;

            // Ciclo de animación del láser
            const timeCycle = (Date.now() % 2400) / 2400; // Oscila cada 2.4s
            // Onda senoidal para movimiento de ida y vuelta suave (ping-pong)
            const sinPos = (Math.sin(timeCycle * Math.PI * 2) + 1) / 2;
            const laserY = boxMinY + boxHeight * sinPos;

            // Dibujar línea del escáner láser de alta tecnología
            const grad = ctx.createLinearGradient(0, laserY - 12, 0, laserY + 12);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            grad.addColorStop(0.5, currentConfig.selectedColor.lineColor);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.beginPath();
            ctx.rect(boxMinX, laserY - 10, boxMaxX - boxMinX, 20);
            ctx.fillStyle = grad;
            ctx.fill();

            // Línea central brillante blanca-neón
            ctx.beginPath();
            ctx.moveTo(boxMinX, laserY);
            ctx.lineTo(boxMaxX, laserY);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Detalle de mira HUD del escáner lateral del rostro
            ctx.fillStyle = currentConfig.selectedColor.lineColor;
            ctx.font = 'bold 7px monospace';
            ctx.fillText(`SCANNING_FACE_ID_SECURE: ${(95 + sinPos * 4.9).toFixed(1)}%`, boxMaxX + 4, laserY + 2);
            ctx.fillText(`HZ: 60.0`, boxMinX - 45, laserY + 2);
            
            // Ángulo de esquina del recuadro HUD del escáner
            ctx.beginPath();
            ctx.moveTo(boxMinX, boxMinY + 15); ctx.lineTo(boxMinX, boxMinY); ctx.lineTo(boxMinX + 15, boxMinY);
            ctx.moveTo(boxMaxX, boxMinY + 15); ctx.lineTo(boxMaxX, boxMinY); ctx.lineTo(boxMaxX - 15, boxMinY);
            ctx.moveTo(boxMinX, boxMaxY - 15); ctx.lineTo(boxMinX, boxMaxY); ctx.lineTo(boxMinX + 15, boxMaxY);
            ctx.moveTo(boxMaxX, boxMaxY - 15); ctx.lineTo(boxMaxX, boxMaxY); ctx.lineTo(boxMaxX - 15, boxMaxY);
            ctx.strokeStyle = currentConfig.selectedColor.lineColor;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        ctx.restore();
      };

      // Draw Face Mesh
      if (results.faceLandmarks && results.faceLandmarks.length > 0) {
        drawInteractiveFaceMask(results.faceLandmarks);
      }

      // Draw Pose (Full Body Skeleton)
      if (results.poseLandmarks && results.poseLandmarks.length > 0) {
        poseFound = true;
        
        ctx.save();
        if (currentConfig.enableGlow) {
          ctx.shadowBlur = 15;
          ctx.shadowColor = currentConfig.selectedColor.lineColor;
        }

        if (window.drawConnectors && window.POSE_CONNECTIONS) {
          // Filtrar conexiones para excluir las articulaciones faciales de pose estándar (puntos < 11)
          // y evitar que se fusionen las líneas de la cara antigua/vieja con la máscara facial HD.
          const bodyPoseConnections = window.POSE_CONNECTIONS.filter(
            ([startIdx, endIdx]: [number, number]) => startIdx >= 11 && endIdx >= 11
          );

          window.drawConnectors(ctx, results.poseLandmarks, bodyPoseConnections, {
            color: currentConfig.selectedColor.lineColor,
            lineWidth: currentConfig.lineWidth,
          });
          
          // Draw intermediate matrix points if detailed settings are active
          drawInnerGridPoints(results.poseLandmarks, bodyPoseConnections);

          // Draw complete 3D body network wireframe mask (Cyber Mesh)
          drawHolographicMesh(results.poseLandmarks, bodyPoseConnections);

          // Draw detailed full-body premium biomechanical triangulation wireframe
          drawInteractiveBodyMesh(results.poseLandmarks);

          // Draw central biomechanical cybernetic spine scanner
          drawBiomechanicalSpine(results.poseLandmarks);
        }
        ctx.restore();

        // Visor holográfico cibernético (Ojos, Orejas, Boca, Nariz)
        // Pose landmarks: 0=nariz, 1=ojo-izq-int, 2=ojo-izq, 3=ojo-izq-ext, 4=ojo-der-int, 5=ojo-der, 6=ojo-der-ext, 7=oreja-izq, 8=oreja-der, 9=boca-izq, 10=boca-der
        if (currentConfig.enableVisor && !faceFound) {
          ctx.save();
          if (currentConfig.enableGlow) {
            ctx.shadowBlur = 10;
            ctx.shadowColor = currentConfig.selectedColor.lineColor;
          }

          const getPt = (idx: number) => {
            const pt = results.poseLandmarks[idx];
            return pt && pt.visibility > 0.5 ? { x: pt.x * canvas.width, y: pt.y * canvas.height } : null;
          };

          const nose = getPt(0);
          const eyeL = getPt(2);
          const eyeR = getPt(5);
          const earL = getPt(7);
          const earR = getPt(8);
          const mouthL = getPt(9);
          const mouthR = getPt(10);

          // 1. Dibujar línea del visor que conecta Oreja -> Ojo -> Ojo -> Oreja
          if (earL && eyeL && eyeR && earR) {
            ctx.beginPath();
            ctx.moveTo(earL.x, earL.y);
            ctx.lineTo(eyeL.x, eyeL.y);
            ctx.lineTo(eyeR.x, eyeR.y);
            ctx.lineTo(earR.x, earR.y);
            ctx.strokeStyle = currentConfig.selectedColor.lineColor;
            ctx.lineWidth = currentConfig.lineWidth / 1.5;
            ctx.stroke();
          }

          // 2. Destello/Retícula en los ojos (Efecto terminador/HUD cibernético)
          [eyeL, eyeR].forEach((eye, index) => {
            if (eye) {
              // Círculo exterior
              ctx.beginPath();
              ctx.arc(eye.x, eye.y, currentConfig.jointRadius * 2, 0, Math.PI * 2);
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1;
              ctx.stroke();

              // Detalle de mira
              ctx.beginPath();
              ctx.moveTo(eye.x - 6, eye.y); ctx.lineTo(eye.x + 6, eye.y);
              ctx.moveTo(eye.x, eye.y - 6); ctx.lineTo(eye.x, eye.y + 6);
              ctx.strokeStyle = currentConfig.selectedColor.lineColor;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          });

          // 3. Conexión de boca sutil
          if (mouthL && mouthR) {
            ctx.beginPath();
            ctx.moveTo(mouthL.x, mouthL.y);
            ctx.lineTo(mouthR.x, mouthR.y);
            ctx.strokeStyle = currentConfig.selectedColor.lineColor;
            ctx.lineWidth = currentConfig.lineWidth / 2;
            ctx.stroke();
          }

          // 4. Pirámide de la nariz proyectada
          if (nose && eyeL && eyeR) {
            ctx.beginPath();
            ctx.moveTo(eyeL.x, eyeL.y);
            ctx.lineTo(nose.x, nose.y);
            ctx.lineTo(eyeR.x, eyeR.y);
            ctx.strokeStyle = currentConfig.selectedColor.glowColor;
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          ctx.restore();
        }

        // 1. Núcleo Biomecánico del pecho (Core Reactor) y Ángulos de Articulación en Tiempo Real
        const getPtRaw = (idx: number) => {
          const pt = results.poseLandmarks[idx];
          return pt && (pt.visibility === undefined || pt.visibility > 0.5) ? pt : null;
        };

        const getPtPx = (idx: number) => {
          const pt = getPtRaw(idx);
          return pt ? { x: pt.x * canvas.width, y: pt.y * canvas.height } : null;
        };

        // Función para calcular ángulo en 2D entre 3 articulaciones
        const getAngle = (p1: any, p2: any, p3: any) => {
          const t1 = Math.atan2(p1.y - p2.y, p1.x - p2.x);
          const t2 = Math.atan2(p3.y - p2.y, p3.x - p2.x);
          let deg = Math.abs((t1 - t2) * (180 / Math.PI));
          if (deg > 180) deg = 360 - deg;
          return Math.round(deg);
        };

        // Dibujar Núcleo central del pecho (Torso Core)
        const shL = getPtPx(11);
        const shR = getPtPx(12);
        const hipL = getPtPx(23);
        const hipR = getPtPx(24);

        if (shL && shR && hipL && hipR) {
          const coreX = (shL.x + shR.x + hipL.x + hipR.x) / 4;
          const coreY = (shL.y + shR.y + hipL.y + hipR.y) / 4;

          ctx.save();
          if (currentConfig.enableGlow) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = currentConfig.selectedColor.lineColor;
          }

          // Reactor central neón hexagonal/circular
          ctx.beginPath();
          ctx.arc(coreX, coreY, currentConfig.jointRadius * 3, 0, Math.PI * 2);
          ctx.strokeStyle = currentConfig.selectedColor.lineColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Núcleo brillante
          ctx.beginPath();
          ctx.arc(coreX, coreY, currentConfig.jointRadius * 1.2, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();

          // Marcas de retícula angular alrededor del core
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 2) {
            const sx = coreX + Math.cos(a) * (currentConfig.jointRadius * 4);
            const sy = coreY + Math.sin(a) * (currentConfig.jointRadius * 4);
            const ex = coreX + Math.cos(a) * (currentConfig.jointRadius * 5.5);
            const ey = coreY + Math.sin(a) * (currentConfig.jointRadius * 5.5);
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
          }
          ctx.strokeStyle = currentConfig.selectedColor.glowColor;
          ctx.lineWidth = 1;
          ctx.stroke();

          // Etiqueta HUD de Torso
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 9px monospace';
          ctx.fillText('CORE REACTOR ACTV', coreX + (currentConfig.jointRadius * 5), coreY - 2);
          ctx.fillStyle = currentConfig.selectedColor.lineColor;
          ctx.font = '8px monospace';
          ctx.fillText(`SYS_STABLE_100%`, coreX + (currentConfig.jointRadius * 5), coreY + 8);

          ctx.restore();

          // 3D-styled Cyber Grid Abdominal y de Pecho si está activa la malla holográfica (Cyber Mesh)
          if (currentConfig.enableCyberMesh) {
            ctx.save();
            // La resolución de la retícula torácica depende del slider de puntos por hueso
            const levels = Math.max(3, Math.min(8, 2 + currentConfig.extraPointsPerBone));
            const segments = Math.max(3, Math.min(8, 2 + currentConfig.extraPointsPerBone));
            const torsoGrid: { x: number; y: number }[][] = [];

            // Generar cuadrícula interpolada suavemente entre hombros y caderas
            for (let i = 0; i <= levels; i++) {
              const tVert = i / levels;
              const leftPt = {
                x: shL.x + (hipL.x - shL.x) * tVert,
                y: shL.y + (hipL.y - shL.y) * tVert,
              };
              const rightPt = {
                x: shR.x + (hipR.x - shR.x) * tVert,
                y: shR.y + (hipR.y - shR.y) * tVert,
              };
              torsoGrid[i] = [];
              for (let j = 0; j <= segments; j++) {
                const tHoriz = j / segments;
                torsoGrid[i][j] = {
                  x: leftPt.x + (rightPt.x - leftPt.x) * tHoriz,
                  y: leftPt.y + (rightPt.y - leftPt.y) * tHoriz,
                };
              }
            }

            // Dibujar costillas longitudinales y transversales de la rejilla principal
            ctx.beginPath();
            // Líneas horizontales (transversales)
            for (let i = 0; i <= levels; i++) {
              ctx.moveTo(torsoGrid[i][0].x, torsoGrid[i][0].y);
              for (let j = 1; j <= segments; j++) {
                ctx.lineTo(torsoGrid[i][j].x, torsoGrid[i][j].y);
              }
            }
            // Líneas verticales (longitudinales)
            for (let j = 0; j <= segments; j++) {
              ctx.moveTo(torsoGrid[0][j].x, torsoGrid[0][j].y);
              for (let i = 1; i <= levels; i++) {
                ctx.lineTo(torsoGrid[i][j].x, torsoGrid[i][j].y);
              }
            }
            ctx.strokeStyle = currentConfig.selectedColor.glowColor;
            ctx.lineWidth = currentConfig.lineWidth / 3.2;
            ctx.stroke();

            // Dibujar cruzados diagonales para simular polígonos 3D de máscara facial (Triangulated HUD)
            ctx.beginPath();
            for (let i = 0; i < levels; i++) {
              for (let j = 0; j < segments; j++) {
                // Diagonal izquierda-arriba -> derecha-abajo
                ctx.moveTo(torsoGrid[i][j].x, torsoGrid[i][j].y);
                ctx.lineTo(torsoGrid[i + 1][j + 1].x, torsoGrid[i + 1][j + 1].y);
                // Diagonal derecha-arriba -> izquierda-abajo
                ctx.moveTo(torsoGrid[i][j + 1].x, torsoGrid[i][j + 1].y);
                ctx.lineTo(torsoGrid[i + 1][j].x, torsoGrid[i + 1][j].y);
              }
            }
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = 0.4;
            ctx.stroke();

            ctx.restore();
          }
        }

        // Medidor de Ángulos e interfaz detallada en Codos y Rodillas
        const jointsToAnalyse = [
          { name: 'CODO_I', p1: 11, p2: 13, p3: 15, label: 'L_ELBOW' },
          { name: 'CODO_D', p1: 12, p2: 14, p3: 16, label: 'R_ELBOW' },
          { name: 'RODI_I', p1: 23, p2: 25, p3: 27, label: 'L_KNEE' },
          { name: 'RODI_D', p1: 24, p2: 26, p3: 28, label: 'R_KNEE' }
        ];

        jointsToAnalyse.forEach(j => {
          const pt1 = getPtPx(j.p1);
          const pt2 = getPtPx(j.p2);
          const pt3 = getPtPx(j.p3);

          if (pt1 && pt2 && pt3) {
            const angle = getAngle(pt1, pt2, pt3);

            ctx.save();
            // 1. Dibujar arco de flexión neón en la articulación
            ctx.beginPath();
            const startAngle = Math.atan2(pt1.y - pt2.y, pt1.x - pt2.x);
            const endAngle = Math.atan2(pt3.y - pt2.y, pt3.x - pt2.x);
            ctx.arc(pt2.x, pt2.y, currentConfig.jointRadius * 3.5, startAngle, endAngle);
            ctx.strokeStyle = currentConfig.selectedColor.glowColor;
            ctx.lineWidth = 2;
            ctx.stroke();

            // 2. Línea guía HUD hacia el texto interactivo
            ctx.beginPath();
            ctx.moveTo(pt2.x, pt2.y);
            const textOffsetX = pt2.x > canvas.width / 2 ? -45 : 20;
            const textOffsetY = -25;
            const lineEnd = { x: pt2.x + textOffsetX, y: pt2.y + textOffsetY };
            ctx.lineTo(lineEnd.x, lineEnd.y);
            ctx.lineTo(lineEnd.x + (textOffsetX > 0 ? 30 : -30), lineEnd.y);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.6;
            ctx.stroke();

            // 3. Imprimir el ángulo dinámico en pantalla
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px monospace';
            ctx.fillText(`${angle}°`, lineEnd.x + (textOffsetX > 0 ? 5 : -25), lineEnd.y - 5);
            ctx.fillStyle = currentConfig.selectedColor.lineColor;
            ctx.font = '7px monospace';
            ctx.fillText(j.label, lineEnd.x + (textOffsetX > 0 ? 5 : -25), lineEnd.y + 10);

            ctx.restore();
          }
        });

        // Draw Pose Joints (Keypoints de hombros y extremidades excluyendo rostro con retículas aumentadas)
        results.poseLandmarks.forEach((landmark: any, index: number) => {
          // Omitir puntos faciales estándar de pose (0 a 10) para evitar colisión de capas
          // con la nueva Máscara Facial 3D o el Visor.
          if (index <= 10) return;

          // Retículas aumentadas para articulaciones estratégicas (Hombros, Codos, Muñecas, Rodillas)
          const isMajorJoint = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].includes(index);

          // Si es densidad mínima (0), omitir puntos que no sean articulaciones principales para un look minimalista
          if (currentConfig.extraPointsPerBone === 0 && !isMajorJoint) return;

          // Check visibility threshold (pose points sometimes have low visibility)
          if (landmark.visibility !== undefined && landmark.visibility < 0.5) return;

          const cx = landmark.x * canvas.width;
          const cy = landmark.y * canvas.height;

          ctx.save();
          if (isMajorJoint) {
            // Anillo holográfico exterior técnico
            ctx.beginPath();
            ctx.arc(cx, cy, currentConfig.jointRadius * 3, 0, Math.PI * 2);
            ctx.strokeStyle = currentConfig.selectedColor.glowColor;
            ctx.lineWidth = 0.8;
            ctx.stroke();

            // Crosshairs pequeños en los puntos clave del esqueleto
            ctx.beginPath();
            ctx.moveTo(cx - (currentConfig.jointRadius * 3.5), cy);
            ctx.lineTo(cx + (currentConfig.jointRadius * 3.5), cy);
            ctx.moveTo(cx, cy - (currentConfig.jointRadius * 3.5));
            ctx.lineTo(cx, cy + (currentConfig.jointRadius * 3.5));
            ctx.strokeStyle = currentConfig.selectedColor.lineColor;
            ctx.lineWidth = 0.5;
            ctx.stroke();

            // Pequeño texto con posición X, Y normalizada en joints de la mano/muñeca
            if ((index === 15 || index === 16) && Math.random() > 0.3) {
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.font = '6px monospace';
              ctx.fillText(`X:${landmark.x.toFixed(2)} Y:${landmark.y.toFixed(2)}`, cx + 8, cy - 4);
            }
          }

          // Glowing outer node
          if (currentConfig.enableGlow) {
            ctx.beginPath();
            ctx.arc(cx, cy, currentConfig.jointRadius * 1.8, 0, Math.PI * 2);
            ctx.fillStyle = currentConfig.selectedColor.glowColor;
            ctx.fill();
          }

          // Solid inner node
          ctx.beginPath();
          ctx.arc(cx, cy, currentConfig.jointRadius * 0.9, 0, Math.PI * 2);
          ctx.fillStyle = currentConfig.selectedColor.jointColor;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, cy, currentConfig.jointRadius * 0.9, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          ctx.restore();
        });
      }

      // Draw Left Hand Skeleton (Nodos interpolados dinámicamente con el regulador de detalle)
      if (results.leftHandLandmarks && results.leftHandLandmarks.length > 0) {
        leftHandFound = true;

        ctx.save();
        if (currentConfig.enableGlow) {
          ctx.shadowBlur = 15;
          ctx.shadowColor = currentConfig.selectedColor.lineColor;
        }

        if (window.drawConnectors && window.HAND_CONNECTIONS) {
          window.drawConnectors(ctx, results.leftHandLandmarks, window.HAND_CONNECTIONS, {
            color: currentConfig.selectedColor.lineColor,
            lineWidth: currentConfig.lineWidth,
          });
          
          // Interpolate extra nodes along the hand's joints
          drawInnerGridPoints(results.leftHandLandmarks, window.HAND_CONNECTIONS);

          // Draw complete 3D body network wireframe mask (Cyber Mesh) on hand
          drawHolographicMesh(results.leftHandLandmarks, window.HAND_CONNECTIONS);
        }
        ctx.restore();

        results.leftHandLandmarks.forEach((landmark: any) => {
          const cx = landmark.x * canvas.width;
          const cy = landmark.y * canvas.height;

          if (currentConfig.enableGlow) {
            ctx.beginPath();
            ctx.arc(cx, cy, currentConfig.jointRadius * 2, 0, Math.PI * 2);
            ctx.fillStyle = currentConfig.selectedColor.glowColor;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(cx, cy, currentConfig.jointRadius, 0, Math.PI * 2);
          ctx.fillStyle = currentConfig.selectedColor.jointColor;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, cy, currentConfig.jointRadius, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      // Draw Right Hand Skeleton (Nodos interpolados dinámicamente con el regulador de detalle)
      if (results.rightHandLandmarks && results.rightHandLandmarks.length > 0) {
        rightHandFound = true;

        ctx.save();
        if (currentConfig.enableGlow) {
          ctx.shadowBlur = 15;
          ctx.shadowColor = currentConfig.selectedColor.lineColor;
        }

        if (window.drawConnectors && window.HAND_CONNECTIONS) {
          window.drawConnectors(ctx, results.rightHandLandmarks, window.HAND_CONNECTIONS, {
            color: currentConfig.selectedColor.lineColor,
            lineWidth: currentConfig.lineWidth,
          });
          
          // Interpolate extra nodes along the hand's joints
          drawInnerGridPoints(results.rightHandLandmarks, window.HAND_CONNECTIONS);

          // Draw complete 3D body network wireframe mask (Cyber Mesh) on hand
          drawHolographicMesh(results.rightHandLandmarks, window.HAND_CONNECTIONS);
        }
        ctx.restore();

        results.rightHandLandmarks.forEach((landmark: any) => {
          const cx = landmark.x * canvas.width;
          const cy = landmark.y * canvas.height;

          if (currentConfig.enableGlow) {
            ctx.beginPath();
            ctx.arc(cx, cy, currentConfig.jointRadius * 2, 0, Math.PI * 2);
            ctx.fillStyle = currentConfig.selectedColor.glowColor;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(cx, cy, currentConfig.jointRadius, 0, Math.PI * 2);
          ctx.fillStyle = currentConfig.selectedColor.jointColor;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, cy, currentConfig.jointRadius, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      // Set Detection States only if they actually changed (Avoid redundant React re-renders)
      const changed = 
        detectionsRef.current.pose !== poseFound ||
        detectionsRef.current.left !== leftHandFound ||
        detectionsRef.current.right !== rightHandFound ||
        detectionsRef.current.face !== faceFound;

      if (changed) {
        const nextState = { pose: poseFound, left: leftHandFound, right: rightHandFound, face: faceFound };
        detectionsRef.current = nextState;
        setDetections(nextState);
      }

      ctx.restore();
    };

    if (window.Holistic) {
      holistic = new window.Holistic({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`,
      });
      
      holistic.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        smoothSegmentation: false,
        refineFaceLandmarks: true, // Refinado de rostro premium de alta resolución activado
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      
      holistic.onResults(onResults);

      if (window.Camera) {
        camera = new window.Camera(video, {
          onFrame: async () => {
            if (videoRef.current && holistic) {
              await holistic.send({ image: videoRef.current });
            }
          },
          width: 1280,
          height: 720,
        });
        camera.start();
      }
    }

    return () => {
      resizeObserver.disconnect();
      if (camera) camera.stop();
      if (holistic) holistic.close();
    };
  }, [cameraActive]);

  // Handle mirroring class on canvas
  const mirrorStyle = mirrorCamera ? { transform: 'scaleX(-1)' } : {};

  // Check if anything is being tracked
  const anyDetection = poseDetected || leftHandDetected || rightHandDetected;

  return (
    <div className="flex w-full h-screen bg-[#0a0a0a] overflow-hidden font-sans text-gray-200">
      
      {/* Dynamic Camera / Rendering Area */}
      <div id="holistic-tracking-arena" ref={containerRef} className="flex-1 relative h-full overflow-hidden">
        <video ref={videoRef} className="absolute hidden" playsInline style={mirrorStyle} />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover transition-transform duration-300" style={mirrorStyle} />

        {/* Custom Screen Subtle Scanline Grid for Retro-futuristic theme */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,_rgba(255,0,0,0.06),_rgba(0,255,0,0.02),_rgba(0,0,255,0.06))] bg-[size:100%_4px,_6px_100%] opacity-20" />

        {/* Loading overlay until camera start */}
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] z-50 transition-opacity">
            <Loader2 className="w-12 h-12 text-[#00f2fe] animate-spin mb-4" />
            <h3 className="text-lg font-medium text-white tracking-widest uppercase">Iniciando Sensor de Cuerpo...</h3>
            <p className="text-gray-500 text-sm mt-2 max-w-xs text-center leading-relaxed font-sans">
              Por favor concede permiso de cámara web cuando el navegador te lo solicite para proyectar el esqueleto completo en tiempo real.
            </p>
          </div>
        )}

        {/* Floating Header Bar */}
        <div className="absolute top-6 left-6 right-6 z-40 flex flex-wrap justify-between items-center gap-4 pointer-events-none">
          <div className="bg-[#121212]/90 backdrop-blur-md px-5 py-3 rounded-2xl border border-gray-800 shadow-xl flex items-center gap-3 pointer-events-auto">
            <div className="bg-[#00f2fe]/10 p-2 rounded-xl">
              <Sparkles className="w-5 h-5 text-[#00f2fe] animate-pulse" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-widest text-white uppercase font-sans">Esqueleto Corporal</h1>
              <span className="text-[10px] text-gray-400 uppercase font-mono tracking-wider">MediaPipe Holistic Engine</span>
            </div>
          </div>

          <div className="flex gap-3 pointer-events-auto">
            {/* Body tracker status pill */}
            <div className={`px-4 py-2.5 rounded-xl border backdrop-blur-md font-mono text-xs flex items-center gap-2.5 shadow-lg transition-colors duration-300
              ${anyDetection 
                ? 'bg-emerald-950/75 border-emerald-500/30 text-emerald-400' 
                : 'bg-amber-950/50 border-amber-500/20 text-amber-400'
              }
            `}>
              <span className={`w-2.5 h-2.5 rounded-full ${anyDetection ? 'bg-emerald-400 animate-ping' : 'bg-amber-400 animate-pulse'}`} />
              <span className="font-bold uppercase tracking-wider">
                {anyDetection ? 'DISPOSITIVO CAPTURANDO' : 'BUSCANDO CUERPO...'}
              </span>
            </div>

            {/* Quick layout reveal controllers toggle */}
            <button
              onClick={() => setShowControls(prev => !prev)}
              className={`p-3 rounded-xl border shadow-lg cursor-pointer transition-all duration-200 backdrop-blur-md
                ${showControls 
                  ? 'bg-[#00f2fe]/10 border-[#00f2fe]/40 text-[#00f2fe]' 
                  : 'bg-[#121212]/80 border-gray-800 text-gray-400 hover:text-white'
                }
              `}
              title="Panel de Ajustes"
            >
              <Sliders className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Instructions Overlay */}
        {!anyDetection && !loading && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 p-6 text-center animate-fade-in">
            <div className="bg-[#121212]/85 backdrop-blur-md border border-gray-800 p-8 rounded-3xl max-w-md shadow-2xl flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-cyan-950/50 flex items-center justify-center border border-cyan-500/30 mb-4 animate-bounce">
                <Smile className="w-6 h-6 text-[#00f2fe]" strokeWidth={2.5} />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">¡Ponte frente a la cámara!</h2>
              <p className="text-gray-400 text-sm leading-relaxed mb-4 font-sans">
                Sitúate de manera que la cámara vea tus hombros, brazos y manos. Notarás cómo el esqueleto robótico neón se ensambla sobre tu cuerpo.
              </p>
              <div className="flex gap-2 justify-center flex-wrap">
                <span className="bg-gray-850 px-3 py-1 rounded-full text-[10px] text-gray-300 font-mono border border-gray-800">Cuerpo Completo</span>
                <span className="bg-gray-850 px-3 py-1 rounded-full text-[10px] text-gray-300 font-mono border border-gray-800 font-bold">Ambas Manos</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Panel: Controls & Customizations */}
      {showControls && (
        <div id="settings-pannel" className="w-full md:w-[380px] bg-[#121212]/95 backdrop-blur-xl border-t md:border-t-0 md:border-l border-gray-800 flex flex-col h-[50vh] md:h-full overflow-hidden shadow-2xl z-40 relative transition-transform duration-300">
          
          {/* Header Panel */}
          <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-black/20">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#00f2fe]" />
              <h2 className="font-bold text-sm tracking-widest uppercase text-white font-sans">Configuración</h2>
            </div>
            <span className="text-[10px] font-mono bg-gray-800 px-2.5 py-1 rounded-full text-cyan-400">Holistic v2.0</span>
          </div>

          {/* Config Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">

            {/* SECCIÓN REGISTRO ACTIVO */}
            <div className="space-y-3 bg-black/30 border border-gray-800 rounded-xl p-4">
              <span className="text-[10px] font-mono font-bold tracking-wider text-gray-400 uppercase block">
                Sensores de tracking activos
              </span>
              <div className="space-y-2 mt-1 font-mono text-[11px]">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Esqueleto Corporal:</span>
                  <span className={poseDetected ? 'text-[#10b981] font-bold' : 'text-amber-500 font-bold'}>
                    {poseDetected ? '● DETECTADO' : '○ BUSCANDO'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Mano Izquierda:</span>
                  <span className={leftHandDetected ? 'text-[#10b981] font-bold' : 'text-amber-500 font-bold'}>
                    {leftHandDetected ? '● DETECTADO' : '○ BUSCANDO'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Mano Derecha:</span>
                  <span className={rightHandDetected ? 'text-[#10b981] font-bold' : 'text-amber-500 font-bold'}>
                    {rightHandDetected ? '● DETECTADO' : '○ BUSCANDO'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Máscara Facial 3D:</span>
                  <span className={faceDetected ? 'text-[#10b981] font-bold' : 'text-amber-500 font-bold'}>
                    {faceDetected ? '● DETECTADO' : '○ BUSCANDO'}
                  </span>
                </div>
              </div>
            </div>

            {/* COLOR SWITCHER */}
            <div className="space-y-3">
              <label className="text-xs font-mono font-medium tracking-wider text-gray-400 uppercase block">
                Color de Esqueleto
              </label>
              <div className="grid grid-cols-5 gap-2">
                {NEON_COLORS.map(color => {
                  const isSelected = selectedColor.id === color.id;
                  return (
                    <button
                      key={color.id}
                      onClick={() => setSelectedColor(color)}
                      className={`relative aspect-square rounded-xl cursor-pointer flex flex-col items-center justify-center p-1.5 border transition-all duration-200 group
                        ${isSelected 
                          ? 'border-white bg-[#121212] shadow-lg shadow-white/5 scale-105' 
                          : 'border-gray-800 hover:border-gray-700 bg-black/40 hover:bg-black/60'
                        }
                      `}
                      title={color.name}
                    >
                      <span 
                        className="w-5 h-5 rounded-full shadow-inner block"
                        style={{ background: `radial-gradient(circle at 35% 35%, ${color.lineColor}, ${color.jointColor})` }}
                      />
                      <span className="text-[8px] mt-1 text-gray-500 group-hover:text-gray-300 font-mono whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
                        {color.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SLIDERS SECTION */}
            <div className="space-y-5 pt-2">
              
              {/* Opacity slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                  <span className="uppercase tracking-wider">Opacidad de Cámara</span>
                  <span className="text-[#00f2fe] font-bold">{Math.round(cameraOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={cameraOpacity}
                  onChange={(e) => setCameraOpacity(parseFloat(e.target.value))}
                  className="w-full accent-[#00f2fe] cursor-pointer bg-gray-800 h-1.5 rounded-lg appearance-none"
                />
                <span className="text-[10px] text-gray-550 block leading-tight font-sans">
                  Arrastra a 0% para sumergirte en la oscuridad extrema y ver solo el esqueleto flotar en el espacio.
                </span>
              </div>

              {/* Line thickness */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                  <span className="uppercase tracking-wider">Ancho de Línea</span>
                  <span className="text-[#00f2fe] font-bold">{lineWidth}px</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="8"
                  step="1"
                  value={lineWidth}
                  onChange={(e) => setLineWidth(parseInt(e.target.value))}
                  className="w-full accent-[#00f2fe] cursor-pointer bg-gray-800 h-1.5 rounded-lg appearance-none"
                />
              </div>

              {/* Joint radius */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                  <span className="uppercase tracking-wider">Tamaño de Nodos</span>
                  <span className="text-[#00f2fe] font-bold">{jointRadius}px</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="10"
                  step="1"
                  value={jointRadius}
                  onChange={(e) => setJointRadius(parseInt(e.target.value))}
                  className="w-full accent-[#00f2fe] cursor-pointer bg-gray-800 h-1.5 rounded-lg appearance-none"
                />
              </div>

              {/* Detalle y Cantidad de Puntos en el Esqueleto */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                  <span className="uppercase tracking-wider">Puntos en el Esqueleto</span>
                  <span className="text-[#00f2fe] font-bold">
                    {extraPointsPerBone === 0 ? 'Mínimo (Solo Articulaciones)' : `+${extraPointsPerBone} Puntos por Hueso`}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="1"
                  value={extraPointsPerBone}
                  onChange={(e) => setExtraPointsPerBone(parseInt(e.target.value))}
                  className="w-full accent-[#00f2fe] cursor-pointer bg-gray-800 h-1.5 rounded-lg appearance-none"
                />
                <span className="text-[10px] text-gray-400 block leading-tight font-sans">
                  {extraPointsPerBone === 0 && 'Muestra únicamente los puntos clave del esqueleto.'}
                  {extraPointsPerBone > 0 && extraPointsPerBone <= 3 && 'Agrega partículas intermedias para mayor suavidad visual.'}
                  {extraPointsPerBone > 3 && extraPointsPerBone <= 7 && 'Detalle cibernético avanzado con red de partículas densas.'}
                  {extraPointsPerBone > 7 && 'Matriz ultra detallada de alta resolución con cientos de nodos neón en tiempo real.'}
                </span>
              </div>

              {/* Volumen/Ancho de la Malla Cyber Mesh */}
              {enableCyberMesh && (
                <div className="space-y-2 animate-fade-in">
                  <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                    <span className="uppercase tracking-wider">Volumen Malla Holográfica</span>
                    <span className="text-[#00f2fe] font-bold">{cyberMeshWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="45"
                    step="1"
                    value={cyberMeshWidth}
                    onChange={(e) => setCyberMeshWidth(parseInt(e.target.value))}
                    className="w-full accent-[#00f2fe] cursor-pointer bg-gray-800 h-1.5 rounded-lg appearance-none"
                  />
                  <span className="text-[10px] text-gray-550 block leading-tight font-sans">
                    Ajusta el volumen en píxeles del envoltorio cilíndrico de líneas sobre extremidades y torso.
                  </span>
                </div>
              )}

              {/* Densidad/Resolución de la Máscara Facial 3D */}
              {enableFaceMask && (
                <div className="space-y-2 animate-fade-in">
                  <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                    <span className="uppercase tracking-wider">Densidad Malla Facial</span>
                    <span className="text-[#00f2fe] font-bold">Nivel {faceMaskDetail}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={faceMaskDetail}
                    onChange={(e) => setFaceMaskDetail(parseInt(e.target.value))}
                    className="w-full accent-[#00f2fe] cursor-pointer bg-gray-800 h-1.5 rounded-lg appearance-none"
                  />
                  <span className="text-[10px] text-gray-500 block leading-tight font-sans">
                    Regula la densidad del alambrado 3D interno sobre facciones, pómulos, nariz y frente.
                  </span>
                </div>
              )}
            </div>

            {/* TOGGLES & CONFIGS */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-mono font-medium tracking-wider text-gray-400 uppercase block">
                Filtros y Renderizado
              </label>

              <div className="space-y-2">
                
                {/* Glow toggle */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-gray-800 hover:border-gray-700 cursor-pointer text-sm">
                  <span className="text-gray-300 font-medium">Efecto Brillo Neón</span>
                  <input
                    type="checkbox"
                    checked={enableGlow}
                    onChange={(e) => setEnableGlow(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Cyber Mesh Toggle */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-[#00f2fe]/20 hover:border-[#00f2fe]/40 cursor-pointer text-sm transition-all">
                  <div>
                    <span className="text-white font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00f2fe]" /> Malla Corporal 3D
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">Dibuja la armadura de líneas en todo el cuerpo</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableCyberMesh}
                    onChange={(e) => setEnableCyberMesh(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Body Triangulation Premium Toggle */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-[#00f2fe]/20 hover:border-[#00f2fe]/40 cursor-pointer text-sm transition-all">
                  <div>
                    <span className="text-white font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00f2fe]" /> Triangulación Corporal (Premium)
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">Conexiones cruzadas simétricas ultra detalladas</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableBodyTriangulation}
                    onChange={(e) => setEnableBodyTriangulation(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Spine Scanner Toggle */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-[#00f2fe]/20 hover:border-[#00f2fe]/40 cursor-pointer text-sm transition-all">
                  <div>
                    <span className="text-white font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00f2fe]" /> Columna Vertebral 3D (Premium)
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">Columna e implante de costillas fluorescentes</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableCyberSpine}
                    onChange={(e) => setEnableCyberSpine(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Máscara Facial 3D */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-[#00f2fe]/20 hover:border-[#00f2fe]/40 cursor-pointer text-sm transition-all">
                  <div>
                    <span className="text-white font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00f2fe] animate-pulse" /> Máscara Facial 3D (Premium)
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">Dibuja la armadura del rostro en 3D de alta definición</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableFaceMask}
                    onChange={(e) => setEnableFaceMask(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Escáner Láser Facial */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-gray-800 hover:border-gray-700 cursor-pointer text-sm">
                  <div>
                    <span className="text-gray-300 font-medium block">Escáner Láser Facial</span>
                    <span className="text-[10px] text-gray-500 font-mono">Línea de análisis y escaneo dinámico</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableLaserScanner}
                    onChange={(e) => setEnableLaserScanner(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Cybernetic Visor Toggle */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-gray-800 hover:border-gray-700 cursor-pointer text-sm">
                  <div>
                    <span className="text-gray-300 font-medium block">Visor de Respaldo HUD</span>
                    <span className="text-[10px] text-gray-500 font-mono">Dibuja la mira simplificada si la máscara está apagada</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableVisor}
                    onChange={(e) => setEnableVisor(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Mirror toggle */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-gray-800 hover:border-gray-700 cursor-pointer text-sm">
                  <span className="text-gray-300 font-medium太平洋">Espejo Horizontal (Cámara)</span>
                  <input
                    type="checkbox"
                    checked={mirrorCamera}
                    onChange={(e) => setMirrorCamera(e.target.checked)}
                    className="w-4 h-4 accent-[#00f2fe] rounded cursor-pointer"
                  />
                </label>

                {/* Reset Camera stream sensor */}
                <button
                  onClick={() => {
                    setCameraActive(false);
                    setLoading(true);
                    setTimeout(() => setCameraActive(true), 400);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-gray-800 hover:border-gray-700 hover:bg-gray-800/40 cursor-pointer text-xs font-mono text-gray-400 hover:text-white transition-all duration-150"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reiniciar Sensor de Cámara
                </button>
              </div>
            </div>

            {/* Scientific Legend info box */}
            <div className="bg-gray-900/50 border border-gray-800/60 p-4 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-gray-200 font-semibold text-xs">
                <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>¿Cómo funciona?</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                La aplicación utiliza la red neuronal subyacente de <strong>MediaPipe Holistic</strong>. Combina de forma simultánea los sub-modelos de estimación de pose, detección de manos y visor HUD simplificado para optimizar el rendimiento.
              </p>
            </div>

          </div>

          {/* Footer Panel */}
          <div className="p-4 bg-black/40 border-t border-gray-800 text-center flex items-center justify-center gap-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Powered by MediaPipe Holistic</span>
          </div>

        </div>
      )}

    </div>
  );
};

export default GeminiSlingshot;
