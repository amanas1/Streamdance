

import React, { useEffect, useRef } from 'react';
import { VisualizerVariant, VisualizerSettings, VisualMode } from '../types';

interface AudioVisualizerProps {
  analyserNode: AnalyserNode | null;
  isPlaying: boolean;
  variant?: VisualizerVariant;
  settings?: VisualizerSettings;
  visualMode?: VisualMode;
}

interface CelestialObject {
  id: number;
  type: 'planet' | 'star' | 'nebula' | 'galaxy';
  name?: string;
  x: number;
  y: number;
  z: number;
  size: number;
  hue: number;
  saturation: number;
  lightness: number;
  angle: number;
  rotationSpeed: number;
  hasRings?: boolean;
}

// Параметры для одного кадра танца
interface DanceParams {
    bounce: number;
    hipSway: number;
    headWobble: number;
    shoulderXMod: number;
    armWaveL: number;
    armWaveR: number;
    stompL: number;
    stompR: number;
    manualLean: number;
    fingerWiggleIntensity: number;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ 
  analyserNode, 
  isPlaying, 
  variant = 'segmented',
  settings = { scaleX: 1, scaleY: 1, brightness: 100, contrast: 100, saturation: 100, hue: 0, opacity: 1, speed: 1, autoIdle: true, performanceMode: true, energySaver: false },
  visualMode = 'medium'
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const particlesRef = useRef<any[]>([]);
  const starsRef = useRef<any[]>([]);
  const journeyObjectsRef = useRef<CelestialObject[]>([]);
  const lastFrameTimeRef = useRef<number>(0);
  
  const smoothedLowRef = useRef(0);
  const smoothedMidRef = useRef(0);
  const smoothedHighRef = useRef(0);
  const movementTimeRef = useRef(0); 

  // КОНТРОЛЬ АКТИВНОСТИ И ЗАДЕРЖКИ
  const activityLevelRef = useRef(0); 
  const playStartTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        const dpr = window.devicePixelRatio || 1;
        const rect = parent.getBoundingClientRect();
        let width = rect.width;
        let height = rect.height;
        let scaleFactor = dpr;
        if (visualMode === 'low' || settings.energySaver) {
            scaleFactor = 1.0; 
        } else if (visualMode === 'medium') {
            scaleFactor = Math.min(dpr, 1.5);
        } else {
            scaleFactor = Math.min(dpr, 2.0);
        }
        canvas.width = width * scaleFactor;
        canvas.height = height * scaleFactor;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(scaleFactor, scaleFactor);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

    const renderFrame = (timestamp: number) => {
      const targetFPS = settings.energySaver ? 15 : (visualMode === 'low' ? 24 : visualMode === 'medium' ? 30 : 60);
      const interval = 1000 / targetFPS;
      const elapsed = timestamp - lastFrameTimeRef.current;

      if (elapsed < interval) {
          animationRef.current = requestAnimationFrame(renderFrame);
          return;
      }

      const delta = elapsed / 1000; 
      lastFrameTimeRef.current = timestamp - (elapsed % interval);

      const width = canvas.width / (canvas.width / canvas.getBoundingClientRect().width);
      const height = canvas.height / (canvas.height / canvas.getBoundingClientRect().height);
      
      if (width <= 0 || height <= 0) {
        animationRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      
      if (settings.energySaver) {
          if (starsRef.current.length === 0) {
              starsRef.current = Array.from({ length: 50 }, () => ({
                  x: Math.random() * width,
                  y: Math.random() * height,
                  size: Math.random() * 1.5 + 0.5,
                  phase: Math.random() * Math.PI * 2
              }));
          }
          const timeNow = Date.now() / 2000;
          starsRef.current.forEach(s => {
              const flicker = Math.sin(timeNow + s.phase) * 0.5 + 0.5;
              ctx.fillStyle = `rgba(255, 255, 255, ${0.1 + flicker * 0.4})`;
              ctx.beginPath();
              ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
              ctx.fill();
          });
          animationRef.current = requestAnimationFrame(renderFrame);
          return;
      }

      const bufferLength = analyserNode?.frequencyBinCount || 128;
      const dataArray = new Uint8Array(bufferLength);
      if (analyserNode && isPlaying) {
        analyserNode.getByteFrequencyData(dataArray);
      }

      const low = isPlaying ? (dataArray[4] || 0) : 0; 
      const mid = isPlaying ? (dataArray[25] || 0) : 0; 
      const high = isPlaying ? (dataArray[120] || 0) : 0;
      
      const lerpFactor = 0.12;
      smoothedLowRef.current += (low - smoothedLowRef.current) * lerpFactor;
      smoothedMidRef.current += (mid - smoothedMidRef.current) * lerpFactor;
      smoothedHighRef.current += (high - smoothedHighRef.current) * lerpFactor;
      
      const sLow = smoothedLowRef.current;
      const sMid = smoothedMidRef.current;
      const sHigh = smoothedHighRef.current;
      
      const beatVal = sLow / 255;
      const midVal = sMid / 255;
      const trebleVal = sHigh / 255;

      // --- ЛОГИКА АКТИВНОСТИ И ЗАДЕРЖКИ СТАРТА ---
      let targetActivity = 0;
      if (isPlaying) {
          if (playStartTimeRef.current === null) playStartTimeRef.current = timestamp;
          const timeSincePlay = timestamp - playStartTimeRef.current;
          
          // Ждем 2000мс (2 секунды) перед тем как начать двигаться
          if (timeSincePlay > 2000) {
              targetActivity = 1;
          }
      } else {
          playStartTimeRef.current = null;
          targetActivity = 0;
      }

      // Плавное изменение текущей активности (lerp)
      // Если target=1, растем. Если target=0, затухаем.
      const activitySpeed = targetActivity > activityLevelRef.current ? 1.5 : 3.0; // Быстрее останавливаемся, медленнее начинаем
      activityLevelRef.current += (targetActivity - activityLevelRef.current) * delta * activitySpeed;
      
      // Обрезаем микро-значения для чистоты
      if (activityLevelRef.current < 0.001) activityLevelRef.current = 0;
      if (activityLevelRef.current > 0.999) activityLevelRef.current = 1;

      const act = activityLevelRef.current;

      const speedMultiplier = isPlaying ? (1.0 + beatVal * 2.5) : 1.0;
      
      // Время движения накапливается только если есть активность
      if (act > 0.01) {
          movementTimeRef.current += delta * settings.speed * speedMultiplier;
      }
      const time = movementTimeRef.current;

      const drawStars = (baseCount: number, syncToBeat: boolean) => {
        const multiplier = visualMode === 'low' ? 0.3 : visualMode === 'medium' ? 0.6 : 1;
        const finalCount = Math.floor(baseCount * multiplier);
        if (starsRef.current.length === 0) {
          starsRef.current = Array.from({ length: finalCount }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 2.0 + 0.5,
            phase: Math.random() * Math.PI * 2,
            isBeacon: Math.random() > 0.85
          }));
        }
        starsRef.current.forEach(s => {
          const flicker = Math.sin(time * 6 + s.phase) * 0.5 + 0.5;
          let musicBoost = syncToBeat ? beatVal * 2.5 : beatVal * 0.5;
          if (s.isBeacon && isPlaying) musicBoost *= 3.0;
          const finalOpacity = Math.min(1, (0.1 + musicBoost) * flicker);
          const finalSize = s.size * (1 + beatVal * (s.isBeacon ? 2.0 : 1.2));
          ctx.fillStyle = `rgba(255, 255, 255, ${finalOpacity})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, finalSize, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      const drawStageLights = () => {
        if (visualMode === 'low') return;
        if (beatVal > 0.8) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(beatVal - 0.8) * 0.3})`;
          ctx.fillRect(0, 0, width, height);
        }
        const spotCount = visualMode === 'medium' ? 4 : 6;
        for (let i = 0; i < spotCount; i++) {
          const xPos = (width / (spotCount + 1)) * (i + 1);
          const angle = Math.sin(time * 0.5 + i) * 0.5;
          const beamWidth = 60 + beatVal * 100;
          const hue = (settings.hue + i * (360 / spotCount) + time * 20) % 360;
          ctx.save();
          ctx.translate(xPos, 0);
          ctx.rotate(angle);
          const grd = ctx.createLinearGradient(0, 0, 0, height);
          grd.addColorStop(0, `hsla(${hue}, 100%, 70%, ${0.2 + beatVal * 0.4})`);
          grd.addColorStop(1, 'transparent');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.moveTo(-beamWidth / 2, 0);
          ctx.lineTo(beamWidth / 2, 0);
          ctx.lineTo(beamWidth * 2, height);
          ctx.lineTo(-beamWidth * 2, height);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      };

      // Функция вычисления параметров конкретного стиля
      const getStyleParams = (style: number, dancerScale: number): DanceParams => {
        let p: DanceParams = {
            bounce: 0, hipSway: 0, headWobble: 0, shoulderXMod: 0, armWaveL: 0, armWaveR: 0, stompL: 0, stompR: 0, manualLean: 0, fingerWiggleIntensity: 1.0
        };

        if (style === 1) { // Groove
          p.bounce = (sLow / 255) * 30 * dancerScale;
          p.hipSway = Math.sin(time * 4) * 25 * dancerScale;
          p.headWobble = Math.sin(time * 4) * (midVal) * 10 * dancerScale; 
          p.armWaveL = Math.sin(time * 6) * (midVal) * 60 * dancerScale;
          p.armWaveR = Math.sin(time * 6 + Math.PI) * (midVal) * 60 * dancerScale;
          p.stompL = Math.max(0, Math.sin(time * 4)) * (sLow / 255) * 35 * dancerScale;
          p.stompR = Math.max(0, Math.sin(time * 4 + Math.PI)) * (sLow / 255) * 35 * dancerScale;
        } else if (style === 2) { // Shuffle
          p.bounce = (midVal) * 30 * dancerScale;
          p.hipSway = Math.sin(time * 2) * 40 * dancerScale;
          p.headWobble = Math.sin(time * 4) * 15 * dancerScale;
          p.shoulderXMod = Math.sin(time * 3) * 15 * dancerScale;
          p.armWaveL = Math.sin(time * 4) * 50 * dancerScale;
          p.armWaveR = Math.sin(time * 4 + Math.PI) * 50 * dancerScale;
          p.stompL = Math.abs(Math.sin(time * 2)) * 20 * dancerScale;
          p.stompR = Math.abs(Math.cos(time * 2)) * 20 * dancerScale;
        } else if (style === 3) { // Robot
          const step = Math.floor(time * 2) % 4;
          p.bounce = step % 2 === 0 ? 10 * dancerScale : 0;
          p.armWaveL = step === 0 ? -80 * dancerScale : step === 1 ? 40 * dancerScale : 0;
          p.armWaveR = step === 2 ? -80 * dancerScale : step === 3 ? 40 * dancerScale : 0;
          p.headWobble = trebleVal > 0.4 ? (Math.random() - 0.5) * 30 * dancerScale : 0;
          p.fingerWiggleIntensity = 0.2;
        } else if (style === 4) { // Helicopter
          p.bounce = (sLow / 255) * 40 * dancerScale;
          p.armWaveL = Math.cos(time * 8) * 80 * dancerScale;
          p.armWaveR = Math.sin(time * 8) * 80 * dancerScale;
          p.hipSway = Math.sin(time * 4) * 15 * dancerScale;
        } else if (style === 5) { // Disco
          p.bounce = (midVal) * 20 * dancerScale;
          const discoT = Math.sin(time * 6);
          p.armWaveL = discoT * 80 * dancerScale;
          p.armWaveR = -discoT * 80 * dancerScale;
          p.shoulderXMod = discoT * 10 * dancerScale;
        } else if (style === 6) { // High Jump
          const jumping = Math.max(0, Math.sin(time * 4));
          p.bounce = jumping * (sLow / 255) * 150 * dancerScale;
          p.armWaveL = -60 * dancerScale;
          p.armWaveR = -60 * dancerScale;
          p.headWobble = Math.sin(time * 12) * 10 * dancerScale;
        } else if (style === 7) { // Fluid Wave
          p.bounce = Math.sin(time * 2) * 15 * dancerScale;
          p.armWaveL = Math.sin(time * 3) * 70 * dancerScale;
          p.armWaveR = Math.sin(time * 3 + 1) * 70 * dancerScale;
          p.hipSway = Math.sin(time * 3) * 30 * dancerScale;
          p.headWobble = Math.cos(time * 3) * 10 * dancerScale;
        } else if (style === 9) { // Breakdance / Toprock
          p.bounce = (sLow / 255) * 50 * dancerScale;
          const crossT = Math.sin(time * 8);
          p.armWaveL = crossT * 40 * dancerScale;
          p.armWaveR = -crossT * 40 * dancerScale;
          p.hipSway = crossT * 20 * dancerScale;
          p.stompL = Math.abs(Math.sin(time * 4)) * 30 * dancerScale;
          p.stompR = Math.abs(Math.cos(time * 4)) * 30 * dancerScale;
        } else if (style === 10) { // Moonwalk
          p.manualLean = 0.2; 
          p.bounce = Math.sin(time * 10) * 5 * dancerScale;
          const slideT = time * 5;
          p.stompL = (slideT % 2 < 1) ? 5 * dancerScale : 20 * dancerScale;
          p.stompR = (slideT % 2 >= 1) ? 5 * dancerScale : 20 * dancerScale;
          p.armWaveL = Math.sin(time * 2) * 30 * dancerScale;
          p.armWaveR = -Math.sin(time * 2) * 30 * dancerScale;
        } else if (style === 11) { // Vogue
          const pose = Math.floor(time * 2) % 4;
          p.bounce = 0;
          p.headWobble = (pose % 2 === 0) ? 15 * dancerScale : -15 * dancerScale;
          p.armWaveL = (pose === 0) ? -100 * dancerScale : (pose === 1) ? 0 : 50 * dancerScale;
          p.armWaveR = (pose === 2) ? -100 * dancerScale : (pose === 3) ? 0 : 50 * dancerScale;
          p.hipSway = Math.sin(time * 2) * 20 * dancerScale;
        } else if (style === 12) { // Headbanger
          p.bounce = (sLow / 255) * 20 * dancerScale;
          const metalT = Math.sin(time * 12);
          p.headWobble = metalT * 40 * dancerScale;
          p.armWaveL = 40 * dancerScale + metalT * 10;
          p.armWaveR = 40 * dancerScale - metalT * 10;
          p.stompL = 10 * dancerScale;
          p.stompR = 10 * dancerScale;
        } else if (style === 13) { // The Twist
          p.bounce = Math.abs(Math.sin(time * 8)) * 10 * dancerScale;
          const twistT = Math.sin(time * 10);
          p.shoulderXMod = twistT * 35 * dancerScale;
          p.hipSway = -twistT * 35 * dancerScale;
          p.armWaveL = -twistT * 20 * dancerScale;
          p.armWaveR = twistT * 20 * dancerScale;
        } else if (style === 14) { // Arm Wave
          const waveT = Math.sin(time * 4);
          p.bounce = (sLow/255) * 15 * dancerScale;
          p.armWaveL = waveT * 90 * dancerScale;
          p.armWaveR = Math.sin(time * 4 + Math.PI) * 90 * dancerScale;
          p.headWobble = waveT * 15 * dancerScale;
          p.hipSway = Math.cos(time * 4) * 10 * dancerScale;
        } else if (style === 15) { // Flamenco
          p.manualLean = -0.1;
          p.bounce = Math.floor(time * 10) % 2 * 5 * dancerScale;
          const stompT = Math.sin(time * 12);
          p.stompL = stompT > 0 ? 30 * dancerScale * beatVal : 0;
          p.stompR = stompT < 0 ? 30 * dancerScale * beatVal : 0;
          p.armWaveL = -80 * dancerScale + Math.sin(time * 20) * 10;
          p.armWaveR = -80 * dancerScale + Math.cos(time * 20) * 10;
        } else if (style === 16) { // Zen Flow
          const flowT = time * 0.8;
          p.bounce = Math.sin(flowT) * 10 * dancerScale;
          p.hipSway = Math.cos(flowT) * 30 * dancerScale;
          p.armWaveL = Math.sin(flowT * 2) * 100 * dancerScale;
          p.armWaveR = Math.cos(flowT * 2) * 100 * dancerScale;
          p.headWobble = Math.sin(flowT) * 10 * dancerScale;
          p.fingerWiggleIntensity = 0.5;
        } else if (style === 17) { // Jazz Fingers
          p.bounce = (sLow/255) * 40 * dancerScale;
          const shakeT = Math.sin(time * 15);
          p.armWaveL = -110 * dancerScale + shakeT * 10;
          p.armWaveR = -110 * dancerScale - shakeT * 10;
          p.headWobble = Math.sin(time * 5) * 20 * dancerScale;
          p.hipSway = Math.sin(time * 5) * 15 * dancerScale;
          p.fingerWiggleIntensity = 3.0;
        } else if (style === 18) { // Salsa Spin
          p.bounce = 0;
          p.hipSway = Math.sin(time * 6) * 45 * dancerScale;
          p.shoulderXMod = Math.cos(time * 6) * 20 * dancerScale;
          p.armWaveL = Math.sin(time * 6) * 50 * dancerScale;
          p.armWaveR = Math.sin(time * 6 + Math.PI) * 50 * dancerScale;
          p.headWobble = Math.sin(time * 12) * 5 * dancerScale;
        } else { // Classic Step (8)
          const stepTime = Math.floor(time * 4) % 4;
          p.bounce = stepTime % 2 === 0 ? 15 * dancerScale : 0;
          p.hipSway = stepTime === 1 ? 20 * dancerScale : stepTime === 3 ? -20 * dancerScale : 0;
          p.headWobble = (trebleVal) > 0.5 ? (Math.random()-0.5)*20*dancerScale : 0;
          p.armWaveL = stepTime === 0 ? -50 * dancerScale : 0;
          p.armWaveR = stepTime === 2 ? 50 * dancerScale : 0;
          p.stompL = stepTime === 1 ? 30 * dancerScale : 0;
          p.stompR = stepTime === 3 ? 30 * dancerScale : 0;
        }
        return p;
      };

      const drawDancer = (x: number, y: number, dancerScale: number, style: number, settings: VisualizerSettings) => {
        const armIntensity = settings.danceArmIntensity ?? 1.0;
        const legIntensity = settings.danceLegIntensity ?? 1.0;
        const headIntensity = settings.danceHeadIntensity ?? 1.0;

        // ПЛАВНЫЙ ПЕРЕХОД МЕЖДУ СТИЛЯМИ
        const cycleDuration = 5000;
        const transitionDuration = 1000;
        const now = Date.now();
        const elapsedInCycle = now % cycleDuration;
        
        const currentStyleIdx = style;
        const nextStyleIdx = (currentStyleIdx % 18) + 1;
        
        const params1 = getStyleParams(currentStyleIdx, dancerScale);
        let finalParams = params1;

        if (elapsedInCycle > cycleDuration - transitionDuration) {
            const params2 = getStyleParams(nextStyleIdx, dancerScale);
            let blend = (elapsedInCycle - (cycleDuration - transitionDuration)) / transitionDuration;
            // Easing для красоты
            blend = blend * blend * (3 - 2 * blend); 

            // Смешиваем все параметры
            finalParams = {
                bounce: params1.bounce * (1 - blend) + params2.bounce * blend,
                hipSway: params1.hipSway * (1 - blend) + params2.hipSway * blend,
                headWobble: params1.headWobble * (1 - blend) + params2.headWobble * blend,
                shoulderXMod: params1.shoulderXMod * (1 - blend) + params2.shoulderXMod * blend,
                armWaveL: params1.armWaveL * (1 - blend) + params2.armWaveL * blend,
                armWaveR: params1.armWaveR * (1 - blend) + params2.armWaveR * blend,
                stompL: params1.stompL * (1 - blend) + params2.stompL * blend,
                stompR: params1.stompR * (1 - blend) + params2.stompR * blend,
                manualLean: params1.manualLean * (1 - blend) + params2.manualLean * blend,
                fingerWiggleIntensity: params1.fingerWiggleIntensity * (1 - blend) + params2.fingerWiggleIntensity * blend
            };
        }

        // --- ГЛАВНАЯ ЛОГИКА ОСТАНОВКИ ---
        // Умножаем все параметры движения на коэффициент активности.
        // Если act=0, все смещения становятся 0 (танцор останавливается).
        
        let { bounce, hipSway, headWobble, shoulderXMod, armWaveL, armWaveR, stompL, stompR, manualLean, fingerWiggleIntensity } = finalParams;

        bounce *= act;
        hipSway *= act;
        headWobble *= act;
        shoulderXMod *= act;
        armWaveL *= act;
        armWaveR *= act;
        stompL *= act;
        stompR *= act;
        manualLean *= act;
        fingerWiggleIntensity *= act;

        // Также применяем настройки интенсивности от пользователя
        bounce *= legIntensity;
        stompL *= legIntensity;
        stompR *= legIntensity;
        armWaveL *= armIntensity;
        armWaveR *= armIntensity;
        headWobble *= headIntensity;

        const hipY = y - 100 * dancerScale - bounce;
        const hipX = x + hipSway;
        const torsoHeight = 80 * dancerScale;
        const shoulderY = hipY - Math.cos(manualLean) * torsoHeight;
        const shoulderX = hipX + shoulderXMod + Math.sin(manualLean) * torsoHeight;
        const headY = shoulderY - 30 * dancerScale;

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 10 * dancerScale; 
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // НОГИ
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        const lKneeX = hipX - 25 * dancerScale;
        const lKneeY = y - 50 * dancerScale - bounce * 0.5;
        ctx.lineTo(lKneeX, lKneeY);
        ctx.lineTo(x - 30 * dancerScale, y - stompL);
        ctx.lineTo(x - 45 * dancerScale, y - stompL);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        const rKneeX = hipX + 25 * dancerScale;
        const rKneeY = y - 50 * dancerScale - bounce * 0.5;
        ctx.lineTo(rKneeX, rKneeY);
        ctx.lineTo(x + 30 * dancerScale, y - stompR);
        ctx.lineTo(x + 45 * dancerScale, y - stompR);
        ctx.stroke();

        // ТОРС
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(shoulderX, shoulderY);
        ctx.stroke();

        // РУКИ
        // Добавляем смещение для "покоя": если act < 1, руки опускаются вниз.
        // 50 * dancerScale - это примерное расстояние, чтобы руки висели вдоль тела.
        const restingArmOffset = 50 * dancerScale * (1 - act);

        const drawArmWithFingers = (startX: number, startY: number, elbowX: number, elbowY: number, handX: number, handY: number) => {
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(elbowX, elbowY);
            ctx.lineTo(handX, handY);
            ctx.stroke();

            ctx.save();
            ctx.lineWidth = 2.5 * dancerScale;
            ctx.translate(handX, handY);
            const fingerBaseAngle = Math.atan2(handY - elbowY, handX - elbowX);
            const wiggle = Math.sin(time * 10) * 0.2 * trebleVal * fingerWiggleIntensity;
            for (let i = 0; i < 4; i++) {
                const angleOffset = (i - 1.5) * 0.3 + wiggle;
                const fLen = 10 * dancerScale;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(fingerBaseAngle + angleOffset) * fLen, Math.sin(fingerBaseAngle + angleOffset) * fLen);
                ctx.stroke();
            }
            ctx.restore();
        };

        const lElbowX = shoulderX - 35 * dancerScale;
        // Применяем offset: когда act=0, руки ниже (висят). Когда act=1, руки поднимаются в танцевальную позу.
        const lElbowY = shoulderY + restingArmOffset + armWaveL * 0.6;
        const lHandX = lElbowX - 20 * dancerScale;
        const lHandY = lElbowY - 10 * dancerScale;
        drawArmWithFingers(shoulderX, shoulderY, lElbowX, lElbowY, lHandX, lHandY);

        const rElbowX = shoulderX + 35 * dancerScale;
        const rElbowY = shoulderY + restingArmOffset + armWaveR * 0.6;
        const rHandX = rElbowX + 20 * dancerScale;
        const rHandY = rElbowY - 10 * dancerScale;
        drawArmWithFingers(shoulderX, shoulderY, rElbowX, rElbowY, rHandX, rHandY);

        // ВОЛОСЫ
        const hX = shoulderX + headWobble;
        const hY = headY;
        const hRadius = 25 * dancerScale;
        const hairShake = Math.sin(time * 15) * trebleVal * 15 * dancerScale * act; // Волосы тоже не трясутся если стоим
        const hairJump = trebleVal * 10 * dancerScale * act;
        ctx.save();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3 * dancerScale;
        ctx.translate(hX, hY - 22 * dancerScale - hairJump);
        for (let i = 0; i < 5; i++) {
            const hAngle = (i - 2) * 0.4 + (Math.sin(time * 10 + i) * 0.2 * trebleVal * act);
            const hLen = (15 + Math.random() * 5) * dancerScale;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(Math.sin(hAngle) * hLen * 0.5 + hairShake, -hLen * 0.5, Math.sin(hAngle) * hLen + hairShake, -hLen);
            ctx.stroke();
        }
        ctx.restore();

        // СЕРЬГИ ЗОЛОТЫЕ (Golden Earrings)
        const drawEarring = (side: 'L' | 'R') => {
            ctx.save();
            const earX = hX + (side === 'L' ? -hRadius : hRadius);
            const earY = hY + 8 * dancerScale;
            const swing = Math.sin(time * 8) * 0.25 * (isPlaying ? 1.0 : 0.2) * act;
            
            ctx.translate(earX, earY);
            ctx.rotate(swing);
            
            // Золотой градиент для серьги
            const goldGrd = ctx.createLinearGradient(-3, -3, 3, 3);
            goldGrd.addColorStop(0, '#FFD700'); // Gold
            goldGrd.addColorStop(0.5, '#FFFACD'); // Lemon Chiffon
            goldGrd.addColorStop(1, '#DAA520'); // Goldenrod
            
            ctx.strokeStyle = goldGrd;
            ctx.lineWidth = 3 * dancerScale;
            ctx.beginPath();
            // Рисуем кольцо
            ctx.arc(0, 4 * dancerScale, 4 * dancerScale, 0, Math.PI * 2);
            ctx.stroke();
            
            // Маленький блик
            if (trebleVal > 0.3) {
                ctx.fillStyle = '#FFF';
                ctx.beginPath();
                ctx.arc(Math.cos(time*5)*2*dancerScale, 4*dancerScale + Math.sin(time*5)*2*dancerScale, 1*dancerScale, 0, Math.PI*2);
                ctx.fill();
            }
            ctx.restore();
        };
        drawEarring('L');
        drawEarring('R');

        // ГОЛОВА
        ctx.beginPath();
        ctx.arc(hX, hY, hRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(hX - 8*dancerScale, hY - 4*dancerScale, 3*dancerScale, 0, Math.PI*2);
        ctx.arc(hX + 8*dancerScale, hY - 4*dancerScale, 3*dancerScale, 0, Math.PI*2);
        ctx.fill();

        const browLift = midVal * 6 * dancerScale * act;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1 * dancerScale;
        ctx.beginPath();
        ctx.moveTo(hX - 13 * dancerScale, hY - 12 * dancerScale - browLift);
        ctx.quadraticCurveTo(hX - 8 * dancerScale, hY - 15 * dancerScale - browLift, hX - 3 * dancerScale, hY - 12 * dancerScale - browLift);
        ctx.moveTo(hX + 3 * dancerScale, hY - 12 * dancerScale - browLift);
        ctx.quadraticCurveTo(hX + 8 * dancerScale, hY - 15 * dancerScale - browLift, hX + 13 * dancerScale, hY - 12 * dancerScale - browLift);
        ctx.stroke();
        
        // Рот открывается только если активность есть
        const mouthOpen = (sLow / 255) * 4 * dancerScale * act; 
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(hX, hY + 12 * dancerScale, 1.5 * dancerScale, Math.max(0.3, mouthOpen), 0, 0, Math.PI * 2);
        ctx.fill();
      };

      const styleCycle = Math.floor(Date.now() / 5000) % 18 + 1;

      if (variant === 'stage-dancer') {
        drawStars(120, true);
        drawStageLights(); 
        const grd = ctx.createLinearGradient(0, height, 0, height * 0.7);
        grd.addColorStop(0, 'rgba(30, 41, 59, 0.4)');
        grd.addColorStop(1, 'transparent');
        ctx.fillStyle = grd;
        ctx.fillRect(0, height * 0.7, width, height * 0.3);
        drawDancer(width/2, height*0.9, Math.min(width, height)/450, styleCycle, settings);
      } else if (variant === 'trio-dancers') {
        drawStars(160, true);
        drawStageLights(); 
        const floorY = height * 0.9;
        const grd = ctx.createLinearGradient(0, height, 0, height * 0.7);
        grd.addColorStop(0, 'rgba(15, 23, 42, 0.6)');
        grd.addColorStop(1, 'transparent');
        ctx.fillStyle = grd;
        ctx.fillRect(0, height * 0.7, width, height * 0.3);
        const dScale = Math.min(width, height) / 550;
        const spacing = width * 0.25;
        if (visualMode !== 'low') {
            drawDancer(width/2 - spacing, floorY, dScale, (styleCycle % 18) + 1, settings);
            drawDancer(width/2 + spacing, floorY, dScale, ((styleCycle + 1) % 18) + 1, settings);
        }
        drawDancer(width/2, floorY, dScale * 1.1, styleCycle, settings);
      } else if (variant === 'galaxy') {
        const centerX = width / 2;
        const centerY = height / 2;
        const bass = (dataArray[10] || 0) / 255;
        const treble = (dataArray[200] || 0) / 255;
        let starCount = 150;
        let particleCount = 100;
        if (visualMode === 'low') {
            starCount = 50;
            particleCount = 30;
        } else if (visualMode === 'medium') {
            starCount = 80;
            particleCount = 60;
        }
        if (starsRef.current.length === 0) {
          starsRef.current = Array.from({ length: starCount }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 1.5 + 0.5,
          }));
        }
        starsRef.current.forEach(s => {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.random() * 0.4})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        });
        if (particlesRef.current.length === 0) {
            particlesRef.current = Array.from({ length: particleCount }, () => ({
              angle: Math.random() * Math.PI * 2,
              distance: Math.random() * 500,
              speed: 0.5 + Math.random() * 2,
              size: 2 + Math.random() * 4,
              hue: Math.random() * 360
            }));
        }
        particlesRef.current.forEach(p => {
          if (isPlaying) {
             p.distance += p.speed * (1 + bass * 2) * settings.speed;
             if (p.distance > 800) p.distance = 0;
          }
          const px = centerX + Math.cos(p.angle) * p.distance * settings.scaleX;
          const py = centerY + Math.sin(p.angle) * p.distance * settings.scaleY;
          ctx.fillStyle = `hsla(${p.hue}, 80%, 60%, ${1 - p.distance/800})`;
          ctx.beginPath();
          ctx.arc(px, py, p.size * (1 + treble), 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (variant === 'viz-journey') {
        const centerX = width / 2;
        const centerY = height / 2;
        drawStars(120, true);
        if (journeyObjectsRef.current.length === 0) {
          const objCount = visualMode === 'low' ? 10 : (visualMode === 'medium' ? 20 : 35);
          const createObj = (index: number): CelestialObject => {
            const types: ('planet' | 'star' | 'nebula' | 'galaxy')[] = ['planet', 'star', 'nebula', 'galaxy'];
            const type = index < 10 ? 'planet' : types[Math.floor(Math.random() * types.length)];
            return {
              id: index, type,
              x: (Math.random() - 0.5) * 120, y: (Math.random() - 0.5) * 120, z: 1 + Math.random() * 4,
              size: type === 'galaxy' || type === 'nebula' ? 50 + Math.random() * 50 : 15 + Math.random() * 25,
              hue: Math.random() * 360, saturation: 80 + Math.random() * 20, lightness: 50 + Math.random() * 20,
              angle: Math.random() * Math.PI * 2, rotationSpeed: (Math.random() - 0.5) * 0.03, hasRings: type === 'planet' && Math.random() > 0.6
            };
          };
          journeyObjectsRef.current = Array.from({ length: objCount }, (_, i) => createObj(i));
        }
        journeyObjectsRef.current.forEach(obj => {
          if (isPlaying) {
            obj.z -= 0.012 * settings.speed * (1 + beatVal * 2.5);
            if (obj.z < 0.05) {
              obj.z = 4.5;
              obj.x = (Math.random() - 0.5) * 120;
              obj.y = (Math.random() - 0.5) * 120;
              obj.hue = Math.random() * 360;
            }
          }
          const perspectiveScale = 1 / obj.z;
          const drawX = centerX + obj.x * perspectiveScale * settings.scaleX * 12;
          const drawY = centerY + obj.y * perspectiveScale * settings.scaleY * 12;
          const drawSize = obj.size * perspectiveScale;
          const opacity = Math.min(1, perspectiveScale * 0.8);
          if (drawX < -drawSize * 3 || drawX > width + drawSize * 3 || drawY < -drawSize * 3 || drawY > height + drawSize * 3) return;
          ctx.save();
          ctx.translate(drawX, drawY);
          ctx.rotate(time * obj.rotationSpeed);
          ctx.globalAlpha = opacity;
          if (obj.type === 'planet') {
            const grd = ctx.createRadialGradient(-drawSize*0.4, -drawSize*0.4, 0, 0, 0, drawSize);
            grd.addColorStop(0, `hsla(${obj.hue}, ${obj.saturation}%, ${obj.lightness + 30}%, 1)`);
            grd.addColorStop(0.5, `hsla(${obj.hue}, ${obj.saturation}%, ${obj.lightness}%, 1)`);
            grd.addColorStop(1, '#000'); 
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(0, 0, drawSize, 0, Math.PI * 2);
            ctx.fill();
          } else if (obj.type === 'star') {
            const flicker = Math.sin(time * 12 + obj.id) * 0.4 + 0.6;
            const flare = (beatVal * 3 + flicker) * drawSize;
            const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, drawSize + flare);
            grd.addColorStop(0, '#fff');
            grd.addColorStop(0.4, `hsla(${obj.hue}, 100%, 70%, 0.4)`);
            grd.addColorStop(1, 'transparent');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(0, 0, drawSize + flare, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      } else if (variant === 'mixed-rings') {
        const ringCount = visualMode === 'low' ? 4 : 8;
        for (let i = 0; i < ringCount; i++) {
          const val = (dataArray[i * 20] || 0) / 255;
          const radius = (40 + i * 30) * (1 + val * 0.5);
          ctx.strokeStyle = `hsla(${(i/ringCount)*360 + time * 20}, 70%, 50%, 0.6)`;
          ctx.lineWidth = 4 + val * 10;
          ctx.beginPath();
          ctx.ellipse(width/2, height/2, radius * settings.scaleX, radius * settings.scaleY, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        const barCount = visualMode === 'low' ? 40 : 100;
        const barWidth = width / barCount;
        for (let i = 0; i < barCount; i++) {
          const intensityVal = (dataArray[Math.floor((i/barCount)*bufferLength*0.8)] || 0) / 255;
          const barHeight = intensityVal * height;
          ctx.fillStyle = `hsla(${(i/barCount)*360 + time*10}, 80%, 60%, 1)`;
          ctx.fillRect(i*barWidth, height/2 - barHeight/2, barWidth - 1, barHeight);
        }
      }
      animationRef.current = requestAnimationFrame(renderFrame);
    };

    animationRef.current = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', resize);
      resizeObserver.disconnect();
    };
  }, [analyserNode, isPlaying, variant, settings, visualMode]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
};

export default AudioVisualizer;
