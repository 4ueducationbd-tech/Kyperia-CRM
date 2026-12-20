import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  BookmarkCheck,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { DISTRICT_LABELS, TITLE_DEEDS_LABELS, formatEur, t } from '../i18n/translations';
import { clampNum, clampStr, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DEMO_CYPRUS_IMAGES } from '../lib/demoSeed';
import { makeLocalId } from '../lib/localStore';
import type {
  CameraMotion,
  Language,
  PropertyRecord,
  ReelAspectRatio,
  ReelGrade,
  ReelLanguage,
  ReelPlan,
  ReelProjectRecord,
  ReelScene,
} from '../types/crm';

interface ReelImageItem {
  id: string;
  src: string;
  label: string;
  imgEl: HTMLImageElement;
}

interface ReelStudioViewProps {
  lang: Language;
  uid: string;
  isCloudMode: boolean;
  properties: PropertyRecord[];
  savedReels: ReelProjectRecord[];
  preselectedProperty: PropertyRecord | null;
  onLocalAddReel?: (reel: ReelProjectRecord) => void;
  onLocalDeleteReel?: (id: string) => void;
}

const MOTIONS: CameraMotion[] = [
  'zoom_in',
  'pan_right',
  'dolly_up',
  'zoom_out',
  'pan_left',
  'diagonal_drift',
];

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function imageToResizedBase64(img: HTMLImageElement, maxDim = 960): { dataBase64: string; mimeType: string } {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0, w, h);
  }
  const dataUrl = off.toDataURL('image/jpeg', 0.82);
  const [, dataBase64 = ''] = dataUrl.split(',');
  return { dataBase64, mimeType: 'image/jpeg' };
}

function buildDefaultPlan(
  images: ReelImageItem[],
  prop: PropertyRecord | null
): ReelPlan {
  const titleEn = prop?.title || 'Mediterranean Seafront Residence';
  const titleEl = prop?.titleEl || 'Παραθαλάσσια Μεσογειακή Κατοικία';
  const districtEn = prop ? `${prop.district}, ${prop.area}` : 'Limassol Coast, Cyprus';
  const districtEl = prop
    ? `${DISTRICT_LABELS[prop.district].el}, ${prop.area}`
    : 'Ακτή Λεμεσού, Κύπρος';

  return {
    headlineEn: titleEn,
    headlineEl: titleEl,
    captionEn: `${titleEn} in ${districtEn}. ${prop ? formatEur(prop.priceEur) : 'Exclusive Listing'} · ${prop ? TITLE_DEEDS_LABELS[prop.titleDeedsStatus].en : 'Title Deeds Ready'}. #CyprusRealEstate #Limassol #theitmechanics`,
    captionEl: `${titleEl} · ${districtEl}. ${prop ? formatEur(prop.priceEur) : 'Αποκλειστική Παρουσίαση'}. #ΑκίνηταΚύπρου #Κύπρος #theitmechanics`,
    voiceoverEn: `Discover ${titleEn} in ${districtEn}, Cyprus. Thoughtful architectural proportions, Mediterranean sunlight, and coastal elegance.`,
    voiceoverEl: `Ανακαλύψτε το ${titleEl} στην περιοχή ${districtEl}. Σύγχρονη αρχιτεκτονική και μεσογειακό φως.`,
    scenes: images.map((item, idx) => ({
      index: idx,
      cameraMotion: MOTIONS[idx % MOTIONS.length],
      focusX: 0.5,
      focusY: 0.48,
      zoomStart: idx % 2 === 0 ? 1.03 : 1.15,
      zoomEnd: idx % 2 === 0 ? 1.16 : 1.04,
      durationSec: 3.8,
      subtitleEn: item.label || districtEn,
      subtitleEl: districtEl,
      architecturalNote: item.label,
    })),
  };
}

export function ReelStudioView({
  lang,
  uid,
  isCloudMode,
  properties,
  savedReels,
  preselectedProperty,
  onLocalAddReel,
  onLocalDeleteReel,
}: ReelStudioViewProps) {
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    preselectedProperty?.id || properties[0]?.id || ''
  );
  const [aspectRatio, setAspectRatio] = useState<ReelAspectRatio>('9:16');
  const [grade, setGrade] = useState<ReelGrade>('mediterranean_gold');
  const [reelLang, setReelLang] = useState<ReelLanguage>('bilingual');

  const [images, setImages] = useState<ReelImageItem[]>([]);
  const [plan, setPlan] = useState<ReelPlan | null>(null);
  const [directing, setDirecting] = useState(false);
  const [directorError, setDirectorError] = useState<string | null>(null);

  const [voiceoverUrl, setVoiceoverUrl] = useState<string | null>(null);
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [savingReel, setSavingReel] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartPerfRef = useRef<number>(0);
  const playOffsetRef = useRef<number>(0);

  const linkedProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || null,
    [properties, selectedPropertyId]
  );

  // Initialize with preselected property photo or demo gallery photos
  useEffect(() => {
    if (preselectedProperty) {
      setSelectedPropertyId(preselectedProperty.id);
    }
  }, [preselectedProperty]);

  const loadSampleGallery = useCallback(async (prop: PropertyRecord | null) => {
    const candidates = [...DEMO_CYPRUS_IMAGES];
    if (prop?.imageUrl && !candidates.some((c) => c.url === prop.imageUrl)) {
      candidates.unshift({ url: prop.imageUrl, label: prop.title });
    }
    const loaded: ReelImageItem[] = [];
    for (const item of candidates.slice(0, 4)) {
      try {
        const imgEl = await loadImageElement(item.url);
        loaded.push({
          id: `${item.url}_${loaded.length}`,
          src: item.url,
          label: item.label,
          imgEl,
        });
      } catch {
        // skip unavailable image
      }
    }
    setImages(loaded);
    if (loaded.length > 0) {
      setPlan(buildDefaultPlan(loaded, prop));
    }
    setCurrentTimeSec(0);
  }, []);

  useEffect(() => {
    if (images.length === 0) {
      loadSampleGallery(linkedProperty);
    }
  }, [images.length, linkedProperty, loadSampleGallery]);

  useEffect(() => {
    if (images.length > 0) {
      setPlan((prev) => prev || buildDefaultPlan(images, linkedProperty));
    }
  }, [images, linkedProperty]);

  const activePlan = useMemo(
    () => plan || (images.length > 0 ? buildDefaultPlan(images, linkedProperty) : null),
    [plan, images, linkedProperty]
  );

  const totalDurationSec = useMemo(() => {
    if (!activePlan) return 0;
    return activePlan.scenes.reduce((sum, s) => sum + (s.durationSec || 3.8), 0);
  }, [activePlan]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (files.length === 0) return;

    const loaded: ReelImageItem[] = [];
    for (const file of files) {
      const objectUrl = URL.createObjectURL(file);
      try {
        const imgEl = await loadImageElement(objectUrl);
        loaded.push({
          id: `${file.name}_${Date.now()}_${loaded.length}`,
          src: objectUrl,
          label: file.name.replace(/\.[^.]+$/, ''),
          imgEl,
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
      }
    }

    if (loaded.length > 0) {
      setPlaying(false);
      setCurrentTimeSec(0);
      setExportedVideoUrl(null);
      setImages(loaded);
      setPlan(buildDefaultPlan(loaded, linkedProperty));
    }
    e.target.value = '';
  }

  async function handleDirectWithAi() {
    if (images.length === 0) return;
    setDirecting(true);
    setDirectorError(null);
    try {
      const payloadImages = images.slice(0, 6).map((item) => ({
        ...imageToResizedBase64(item.imgEl),
        label: item.label,
      }));

      const resp = await fetch('/api/reel/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyTitle: linkedProperty?.title || images[0]?.label || 'Cyprus Luxury Residence',
          district: linkedProperty?.district || 'Limassol',
          area: linkedProperty?.area || 'Coastal',
          priceEur: linkedProperty?.priceEur || 850000,
          bedrooms: linkedProperty?.bedrooms || 3,
          coveredSqm: linkedProperty?.coveredSqm || 220,
          titleDeedsStatus: linkedProperty?.titleDeedsStatus || 'ready',
          language: reelLang,
          grade,
          aspectRatio,
          images: payloadImages,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI Reel Director request failed.');
      }

      if (Array.isArray(data.scenes) && data.scenes.length > 0) {
        setPlan(data as ReelPlan);
        setCurrentTimeSec(0);
      }
    } catch (err) {
      setDirectorError(err instanceof Error ? err.message : 'Failed to analyze images.');
    } finally {
      setDirecting(false);
    }
  }

  async function handleGenerateVoiceover() {
    if (!activePlan) return;
    setGeneratingVoice(true);
    setVoiceError(null);
    const targetVoiceLang: 'en' | 'el' = reelLang === 'el' ? 'el' : 'en';
    const text = targetVoiceLang === 'el' ? activePlan.voiceoverEl : activePlan.voiceoverEn;

    try {
      const resp = await fetch('/api/reel/voiceover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: targetVoiceLang }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Voiceover synthesis failed.');
      }
      const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setVoiceoverUrl(dataUrl);
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Voiceover synthesis failed.');
    } finally {
      setGeneratingVoice(false);
    }
  }

  const drawFrameAtTime = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !activePlan || images.length === 0) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = '#0B1320';
      ctx.fillRect(0, 0, cw, ch);

      // Locate active scene & progress
      let elapsed = 0;
      let sceneIdx = 0;
      let sceneTime = 0;
      for (let i = 0; i < activePlan.scenes.length; i++) {
        const dur = activePlan.scenes[i].durationSec || 3.8;
        if (timeSec <= elapsed + dur || i === activePlan.scenes.length - 1) {
          sceneIdx = i;
          sceneTime = Math.max(0, timeSec - elapsed);
          break;
        }
        elapsed += dur;
      }

      const scene: ReelScene = activePlan.scenes[sceneIdx];
      const sceneDur = Math.max(1, scene.durationSec || 3.8);
      const progress = Math.min(1, sceneTime / sceneDur);
      const eased = easeInOutSine(progress);

      const renderSceneImage = (idx: number, p: number, alpha: number) => {
        const sc = activePlan.scenes[idx];
        const imgItem = images[sc.index % images.length] || images[idx % images.length];
        if (!imgItem) return;
        const img = imgItem.imgEl;
        const iw = img.naturalWidth || cw;
        const ih = img.naturalHeight || ch;

        const baseScale = Math.max(cw / iw, ch / ih);
        const zoom = (sc.zoomStart || 1.04) + ((sc.zoomEnd || 1.15) - (sc.zoomStart || 1.04)) * p;
        const scale = baseScale * zoom;
        const drawW = iw * scale;
        const drawH = ih * scale;

        const excessX = Math.max(0, drawW - cw);
        const excessY = Math.max(0, drawH - ch);

        let offsetX = -excessX * (sc.focusX ?? 0.5);
        let offsetY = -excessY * (sc.focusY ?? 0.5);

        const panShift = (p - 0.5) * 0.65;
        if (sc.cameraMotion === 'pan_right') {
          offsetX = -excessX * Math.min(1, Math.max(0, 0.5 - panShift));
        } else if (sc.cameraMotion === 'pan_left') {
          offsetX = -excessX * Math.min(1, Math.max(0, 0.5 + panShift));
        } else if (sc.cameraMotion === 'dolly_up') {
          offsetY = -excessY * Math.min(1, Math.max(0, 0.5 + panShift));
        } else if (sc.cameraMotion === 'diagonal_drift') {
          offsetX = -excessX * Math.min(1, Math.max(0, 0.5 - panShift * 0.7));
          offsetY = -excessY * Math.min(1, Math.max(0, 0.5 + panShift * 0.5));
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        if (grade === 'mediterranean_gold') {
          ctx.filter = 'contrast(1.06) saturate(1.12) sepia(0.08)';
        } else if (grade === 'aegean_crisp') {
          ctx.filter = 'contrast(1.08) saturate(1.08) brightness(1.03)';
        } else {
          ctx.filter = 'contrast(1.12) saturate(0.96) brightness(0.94)';
        }
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        ctx.restore();
      };

      // Cross-dissolve with next scene during final 0.55s
      const fadeWindow = 0.55;
      const remaining = sceneDur - sceneTime;
      if (remaining < fadeWindow && sceneIdx < activePlan.scenes.length - 1) {
        const nextAlpha = 1 - remaining / fadeWindow;
        renderSceneImage(sceneIdx, eased, 1);
        renderSceneImage(sceneIdx + 1, 0, nextAlpha);
      } else {
        renderSceneImage(sceneIdx, eased, 1);
      }

      // Subtle architectural sunlight flare & scrim for typography legibility
      const topGrad = ctx.createLinearGradient(0, 0, 0, ch * 0.22);
      topGrad.addColorStop(0, 'rgba(11, 19, 32, 0.62)');
      topGrad.addColorStop(1, 'rgba(11, 19, 32, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, cw, ch * 0.22);

      const botGrad = ctx.createLinearGradient(0, ch * 0.58, 0, ch);
      botGrad.addColorStop(0, 'rgba(11, 19, 32, 0)');
      botGrad.addColorStop(0.55, 'rgba(11, 19, 32, 0.65)');
      botGrad.addColorStop(1, 'rgba(11, 19, 32, 0.90)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, ch * 0.58, cw, ch * 0.42);

      // Top brand & district header
      const pad = Math.round(cw * 0.065);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.font = `600 ${Math.round(cw * 0.028)}px Manrope, sans-serif`;
      const districtText = linkedProperty
        ? `${
            reelLang === 'el'
              ? DISTRICT_LABELS[linkedProperty.district].el
              : DISTRICT_LABELS[linkedProperty.district].en
          } · ${linkedProperty.area}`.toUpperCase()
        : 'CYPRUS COASTAL PORTFOLIO';
      ctx.fillText(districtText, pad, pad + Math.round(cw * 0.02));

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.font = `500 ${Math.round(cw * 0.024)}px Manrope, sans-serif`;
      ctx.fillText('theitmechanics.com', cw - pad, pad + Math.round(cw * 0.02));
      ctx.textAlign = 'left';

      // Bottom architectural overlay
      const headline =
        reelLang === 'el'
          ? activePlan.headlineEl
          : reelLang === 'en'
            ? activePlan.headlineEn
            : activePlan.headlineEn;
      const secondaryHeadline = reelLang === 'bilingual' ? activePlan.headlineEl : '';
      const subtitle =
        reelLang === 'el'
          ? scene.subtitleEl
          : reelLang === 'en'
            ? scene.subtitleEn
            : `${scene.subtitleEn} · ${scene.subtitleEl}`;

      let cursorY = ch - pad;

      // Specs line
      const priceLine = linkedProperty
        ? `${formatEur(linkedProperty.priceEur)}  ·  ${linkedProperty.bedrooms} BD  ·  ${linkedProperty.coveredSqm} m²  ·  ${
            reelLang === 'el'
              ? TITLE_DEEDS_LABELS[linkedProperty.titleDeedsStatus].el
              : TITLE_DEEDS_LABELS[linkedProperty.titleDeedsStatus].en
          }`
        : 'Cyprus Exclusive Portfolio · Title Deeds Ready';

      ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
      ctx.font = `500 ${Math.round(cw * 0.028)}px "JetBrains Mono", monospace`;
      ctx.fillText(priceLine, pad, cursorY);
      cursorY -= Math.round(cw * 0.052);

      // Scene subtitle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.font = `500 ${Math.round(cw * 0.031)}px Manrope, sans-serif`;
      ctx.fillText(subtitle.slice(0, 56), pad, cursorY);
      cursorY -= Math.round(cw * 0.052);

      if (secondaryHeadline) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.92)';
        ctx.font = `500 ${Math.round(cw * 0.036)}px Manrope, sans-serif`;
        ctx.fillText(secondaryHeadline.slice(0, 44), pad, cursorY);
        cursorY -= Math.round(cw * 0.054);
      }

      // Primary headline
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${Math.round(cw * 0.048)}px "Source Serif 4", Georgia, serif`;
      ctx.fillText(headline.slice(0, 40), pad, cursorY);
    },
    [activePlan, images, grade, linkedProperty, reelLang]
  );

  // Redraw when static controls or scrub time change
  useEffect(() => {
    if (!playing) {
      drawFrameAtTime(currentTimeSec);
    }
  }, [playing, currentTimeSec, drawFrameAtTime]);

  // Playback animation loop
  useEffect(() => {
    if (!playing || totalDurationSec <= 0) return;

    playStartPerfRef.current = performance.now();
    playOffsetRef.current = currentTimeSec >= totalDurationSec ? 0 : currentTimeSec;

    if (audioRef.current && voiceoverUrl) {
      audioRef.current.currentTime = playOffsetRef.current;
      audioRef.current.play().catch(() => {});
    }

    const tick = (now: number) => {
      const dt = (now - playStartPerfRef.current) / 1000;
      const nextTime = playOffsetRef.current + dt;
      if (nextTime >= totalDurationSec) {
        drawFrameAtTime(totalDurationSec);
        setCurrentTimeSec(totalDurationSec);
        setPlaying(false);
        if (audioRef.current) {
          audioRef.current.pause();
        }
        return;
      }
      drawFrameAtTime(nextTime);
      setCurrentTimeSec(nextTime);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (audioRef.current) audioRef.current.pause();
    };
  }, [playing, totalDurationSec, drawFrameAtTime, voiceoverUrl]);

  async function handleExportVideo() {
    const canvas = canvasRef.current;
    if (!canvas || !activePlan || totalDurationSec <= 0) return;

    setExporting(true);
    setPlaying(false);
    setExportedVideoUrl(null);

    try {
      const stream = canvas.captureStream(30);
      let audioCtx: AudioContext | null = null;
      let audioSource: AudioBufferSourceNode | null = null;

      if (voiceoverUrl) {
        try {
          const resp = await fetch(voiceoverUrl);
          const buf = await resp.arrayBuffer();
          audioCtx = new AudioContext();
          const decoded = await audioCtx.decodeAudioData(buf);
          const dest = audioCtx.createMediaStreamDestination();
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = decoded;
          audioSource.connect(dest);
          const audioTrack = dest.stream.getAudioTracks()[0];
          if (audioTrack) stream.addTrack(audioTrack);
        } catch {
          // continue video-only export if audio decoding fails
        }
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_500_000 });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start(100);
      if (audioSource) audioSource.start(0);

      const startPerf = performance.now();
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const tSec = (now - startPerf) / 1000;
          if (tSec >= totalDurationSec) {
            drawFrameAtTime(totalDurationSec);
            resolve();
            return;
          }
          drawFrameAtTime(tSec);
          setCurrentTimeSec(tSec);
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      if (audioSource) {
        try {
          audioSource.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtx) {
        await audioCtx.close().catch(() => {});
      }

      const blob = await donePromise;
      const url = URL.createObjectURL(blob);
      setExportedVideoUrl(url);
    } finally {
      setExporting(false);
    }
  }

  async function handleSaveReelProject() {
    if (!activePlan) return;
    setSavingReel(true);

    if (!isCloudMode) {
      const record: ReelProjectRecord = {
        id: makeLocalId('reel'),
        ownerId: 'local_guest',
        propertyTitle: clampStr(
          linkedProperty?.title || activePlan.headlineEn || 'Cyprus Property Reel',
          160
        ),
        aspectRatio,
        grade,
        language: reelLang,
        headlineEn: clampStr(activePlan.headlineEn, 180),
        headlineEl: clampStr(activePlan.headlineEl, 180),
        captionEn: clampStr(activePlan.captionEn, 1000),
        captionEl: clampStr(activePlan.captionEl, 1000),
        voiceoverEn: clampStr(activePlan.voiceoverEn, 1200),
        voiceoverEl: clampStr(activePlan.voiceoverEl, 1200),
        scenesCount: Math.max(1, Math.min(20, activePlan.scenes.length)),
        durationSec: clampNum(Math.round(totalDurationSec * 10) / 10, 1, 180),
        createdAt: new Date().toISOString(),
      };
      if (linkedProperty?.id) {
        record.propertyId = linkedProperty.id;
      }
      onLocalAddReel?.(record);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
      setSavingReel(false);
      return;
    }

    try {
      const ref = doc(collection(db, 'reels'));
      const payload: Record<string, unknown> = {
        ownerId: uid,
        propertyTitle: clampStr(
          linkedProperty?.title || activePlan.headlineEn || 'Cyprus Property Reel',
          160
        ),
        aspectRatio,
        grade,
        language: reelLang,
        headlineEn: clampStr(activePlan.headlineEn, 180),
        headlineEl: clampStr(activePlan.headlineEl, 180),
        captionEn: clampStr(activePlan.captionEn, 1000),
        captionEl: clampStr(activePlan.captionEl, 1000),
        voiceoverEn: clampStr(activePlan.voiceoverEn, 1200),
        voiceoverEl: clampStr(activePlan.voiceoverEl, 1200),
        scenesCount: Math.max(1, Math.min(20, activePlan.scenes.length)),
        durationSec: clampNum(Math.round(totalDurationSec * 10) / 10, 1, 180),
        createdAt: serverTimestamp(),
      };
      if (linkedProperty?.id) {
        payload.propertyId = linkedProperty.id;
      }
      await setDoc(ref, payload);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reels');
    } finally {
      setSavingReel(false);
    }
  }

  async function handleDeleteReel(reel: ReelProjectRecord) {
    if (!isCloudMode) {
      onLocalDeleteReel?.(reel.id);
      return;
    }
    try {
      await deleteDoc(doc(db, 'reels', reel.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reels/${reel.id}`);
    }
  }

  const canvasW = aspectRatio === '9:16' ? 720 : 1280;
  const canvasH = aspectRatio === '9:16' ? 1280 : 720;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t(lang, 'reelStudioTitle')}</h2>
            <p className="text-sm text-slate-600 mt-1">{t(lang, 'reelStudioSubtitle')}</p>
          </div>

          {/* Image Source Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t(lang, 'selectPropertyForReel')}
              </label>
              <select
                value={selectedPropertyId}
                onChange={(e) => {
                  const nextProp = properties.find((p) => p.id === e.target.value) || null;
                  setSelectedPropertyId(e.target.value);
                  setPlan(images.length > 0 ? buildDefaultPlan(images, nextProp) : null);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="">{lang === 'el' ? 'Ελεύθερο Πρότζεκτ' : 'Standalone Reel'}</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === 'el' && p.titleEl ? p.titleEl : p.title} ({formatEur(p.priceEur)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t(lang, 'uploadImagesBtn')}
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{lang === 'el' ? 'Επιλογή Αρχείων' : 'Choose Photos'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => loadSampleGallery(linkedProperty)}
                  className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  {lang === 'el' ? 'Δείγμα' : 'Demo'}
                </button>
              </div>
            </div>
          </div>

          {/* Thumbnail Strip */}
          {images.length > 0 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
              {images.map((item, idx) => (
                <div
                  key={item.id}
                  className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
                >
                  <img
                    src={item.src}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[10px] font-mono-num bg-slate-950/75 text-white rounded">
                    {idx + 1}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Style, Format & Language */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t(lang, 'aspectRatioLabel')}
              </label>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                {(['9:16', '16:9'] as ReelAspectRatio[]).map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => setAspectRatio(ar)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      aspectRatio === ar ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {ar === '9:16' ? '9:16 Reel' : '16:9 Tour'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t(lang, 'gradeLabel')}
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as ReelGrade)}
                className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
              >
                <option value="mediterranean_gold">Mediterranean Gold</option>
                <option value="aegean_crisp">Aegean Daylight</option>
                <option value="limassol_twilight">Limassol Twilight</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t(lang, 'reelLangLabel')}
              </label>
              <select
                value={reelLang}
                onChange={(e) => setReelLang(e.target.value as ReelLanguage)}
                className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
              >
                <option value="bilingual">EN + ΕΛ Bilingual</option>
                <option value="en">English Only</option>
                <option value="el">Μόνο Ελληνικά</option>
              </select>
            </div>
          </div>

          {/* AI Director & Voiceover Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={directing || images.length === 0}
              onClick={handleDirectWithAi}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{directing ? t(lang, 'directingWithAi') : t(lang, 'directWithAi')}</span>
            </button>

            <button
              type="button"
              disabled={generatingVoice || !activePlan}
              onClick={handleGenerateVoiceover}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>
                {generatingVoice ? t(lang, 'generatingVoiceover') : t(lang, 'generateVoiceover')}
              </span>
            </button>

            <button
              type="button"
              disabled={savingReel || !activePlan}
              onClick={handleSaveReelProject}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>{savedFeedback ? 'Saved' : t(lang, 'saveReelCrm')}</span>
            </button>
          </div>

          {directorError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {directorError}
            </div>
          )}
          {voiceError && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {voiceError}
            </div>
          )}

          {voiceoverUrl && (
            <div className="pt-2">
              <audio ref={audioRef} src={voiceoverUrl} controls className="w-full h-9" />
            </div>
          )}

          {/* Bilingual Script & Social Captions */}
          {activePlan && (
            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-800 block">
                  English Caption &amp; Narration
                </span>
                <p className="text-slate-600 leading-relaxed">{activePlan.captionEn}</p>
              </div>
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-800 block">
                  Ελληνικό Κείμενο &amp; Εκφώνηση
                </span>
                <p className="text-slate-600 leading-relaxed">{activePlan.captionEl}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Preview & Video Export */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center">
          <div
            className={`w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center ${
              aspectRatio === '9:16' ? 'max-w-[320px] aspect-[9/16]' : 'aspect-[16/9]'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Scrubber & Playback */}
          <div className="w-full mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 font-mono-num">
              <span>{currentTimeSec.toFixed(1)}s</span>
              <span>{totalDurationSec.toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(1, totalDurationSec)}
              step={0.1}
              value={Math.min(currentTimeSec, Math.max(1, totalDurationSec))}
              onChange={(e) => {
                setPlaying(false);
                setCurrentTimeSec(Number(e.target.value));
              }}
              className="w-full accent-[#0B4F6C]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={exporting || images.length === 0}
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? t(lang, 'pausePreview') : t(lang, 'playPreview')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentTimeSec(0);
                  }}
                  aria-label="Reset"
                  className="p-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={exporting || images.length === 0}
                onClick={handleExportVideo}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B4F6C] text-white text-xs font-medium rounded-lg hover:bg-[#093D54] disabled:opacity-60 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                <span>{exporting ? t(lang, 'exportingVideo') : t(lang, 'exportVideoBtn')}</span>
              </button>
            </div>

            {exportedVideoUrl && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-emerald-900">
                  {lang === 'el' ? 'Το βίντεο reel είναι έτοιμο!' : 'Video reel rendered cleanly!'}
                </span>
                <a
                  href={exportedVideoUrl}
                  download={`cyprus-property-reel-${Date.now()}.webm`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#16A34A] text-white text-xs font-medium rounded-md hover:bg-emerald-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'el' ? 'Λήψη .webm' : 'Download .webm'}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved Reels Library */}
      {savedReels.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">{t(lang, 'savedReelsTitle')}</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {savedReels.map((reel) => (
              <div key={reel.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {lang === 'el' ? reel.headlineEl || reel.propertyTitle : reel.headlineEn || reel.propertyTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {reel.aspectRatio} · {reel.scenesCount} scenes · {reel.durationSec}s · {reel.language.toUpperCase()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteReel(reel)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
