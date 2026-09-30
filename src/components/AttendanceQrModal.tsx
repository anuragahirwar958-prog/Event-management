import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Copy, Loader2, QrCode, X } from 'lucide-react';
import { api } from '../services/api.ts';
import { Booking } from '../types/index.ts';

type Mode = 'checkin' | 'checkout';
interface Props { booking: Booking; isOpen: boolean; onClose: () => void; role: 'worker' | 'organizer'; mode: Mode; onSuccess?: () => void; }

export const AttendanceQrModal: React.FC<Props> = ({ booking, isOpen, onClose, role, mode, onSuccess }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [payload, setPayload] = useState('');
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const otp = booking.checkin?.otpCodeDisplay || '';
  const workerPayload = `ESP|${mode.toUpperCase()}|${booking.id}|${otp}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(workerPayload)}`;

  const stopCamera = () => { streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; setScanning(false); };
  useEffect(() => () => stopCamera(), []);
  useEffect(() => { if (!isOpen) stopCamera(); setPayload(''); setMessage(''); }, [isOpen, mode, booking.id]);
  if (!isOpen) return null;

  const verify = async (raw = payload) => {
    setLoading(true); setMessage('');
    try {
      const res = await api.verifyAttendanceQr({ bookingId: booking.id, action: mode, qrPayload: raw.trim() });
      setMessage(res.message || 'Attendance updated successfully'); stopCamera(); onSuccess?.();
    } catch (e: any) { setMessage(e.message || 'QR verification failed'); }
    finally { setLoading(false); }
  };

  const startCamera = async () => {
    setMessage('');
    const Detector = (window as any).BarcodeDetector;
    if (!Detector) { setMessage('Camera QR scanning is not supported in this browser. Scan with your phone camera and paste the QR text below.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream; setScanning(true);
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      const detector = new Detector({ formats: ['qr_code'] });
      const loop = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try { const codes = await detector.detect(videoRef.current); if (codes?.[0]?.rawValue) { setPayload(codes[0].rawValue); await verify(codes[0].rawValue); return; } } catch {}
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    } catch { setMessage('Camera permission nahi mili. QR text paste karke verify karein.'); }
  };

  return <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-5 py-4 bg-indigo-600 text-white flex justify-between items-center"><div className="flex gap-2 items-center"><QrCode className="w-5 h-5"/><div><h3 className="font-bold">QR {mode === 'checkin' ? 'Check-In' : 'Check-Out'}</h3><p className="text-[11px] text-indigo-100">{booking.worker?.name || 'Worker'} • Booking #{booking.id}</p></div></div><button onClick={onClose}><X className="w-5 h-5"/></button></div>
      <div className="p-5 space-y-4">
        {role === 'worker' ? <>
          <p className="text-sm text-slate-600 dark:text-slate-300 text-center">Organizer ko yeh QR scan karayein to {mode === 'checkin' ? 'shift start' : 'shift complete'} attendance verify ho jayegi.</p>
          <div className="bg-white p-4 rounded-2xl border flex justify-center"><img src={qrUrl} alt={`Worker ${mode} QR code`} className="w-64 h-64" /></div>
          <button onClick={() => navigator.clipboard?.writeText(workerPayload)} className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold flex justify-center gap-2"><Copy className="w-4 h-4"/>Copy QR text</button>
        </> : <>
          <p className="text-sm text-slate-600 dark:text-slate-300">Worker ka <b>{mode === 'checkin' ? 'Check-In' : 'Check-Out'} QR</b> scan karein.</p>
          <video ref={videoRef} className={`w-full aspect-video rounded-2xl bg-black object-cover ${scanning ? '' : 'hidden'}`} muted playsInline />
          {!scanning && <button onClick={startCamera} className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex justify-center gap-2"><Camera className="w-5 h-5"/>Open Camera Scanner</button>}
          <div className="text-center text-xs text-slate-400">or paste scanned QR text</div>
          <textarea value={payload} onChange={e => setPayload(e.target.value)} rows={3} placeholder="ESP|CHECKIN|bookingId|secure-code" className="w-full p-3 rounded-xl border bg-white dark:bg-slate-800 dark:border-slate-700 text-sm" />
          <button disabled={loading || !payload.trim()} onClick={() => verify()} className="w-full py-3 rounded-xl bg-emerald-600 disabled:opacity-50 text-white font-bold flex justify-center gap-2">{loading ? <Loader2 className="w-5 h-5 animate-spin"/> : <CheckCircle2 className="w-5 h-5"/>}Verify QR</button>
        </>}
        {message && <div className={`p-3 rounded-xl text-sm ${message.toLowerCase().includes('success') || message.toLowerCase().includes('verified') ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{message}</div>}
      </div>
    </div>
  </div>;
};
