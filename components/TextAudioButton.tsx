
import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Loader2, Volume2, StopCircle, User } from 'lucide-react';
import { generateSpeech } from '../services/geminiService';

interface TextAudioButtonProps {
    text: string;
    className?: string;
    label?: string;
}

// Reuse decode helper locally to avoid circular deps or complex utils
async function decodeAudioData(base64String: string, ctx: AudioContext): Promise<AudioBuffer> {
    const binaryString = atob(base64String);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const int16Data = new Int16Array(bytes.buffer);
    const float32Data = new Float32Array(int16Data.length);
    for (let i = 0; i < int16Data.length; i++) {
        float32Data[i] = int16Data[i] / 32768.0;
    }
    const buffer = ctx.createBuffer(1, float32Data.length, 24000);
    buffer.getChannelData(0).set(float32Data);
    return buffer;
}

export const TextAudioButton: React.FC<TextAudioButtonProps> = ({ text, className = "", label }) => {
    const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
    const [currentVoice, setCurrentVoice] = useState<'male' | 'female' | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    
    const audioCtxRef = useRef<AudioContext | null>(null);
    const sourceRef = useRef<AudioBufferSourceNode | null>(null);
    const bufferRef = useRef<AudioBuffer | null>(null);
    const startTimeRef = useRef(0);
    const pausedAtRef = useRef(0);

    useEffect(() => {
        return () => {
             if (sourceRef.current) try { sourceRef.current.stop(); } catch(e){}
             if (audioCtxRef.current) audioCtxRef.current.close();
        };
    }, []);

    const initAudio = () => {
        if (!audioCtxRef.current) {
             const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
             audioCtxRef.current = new AudioContextClass({ sampleRate: 24000 });
        }
    };

    const play = async (voice: 'male' | 'female') => {
        initAudio();
        
        // If we already have the buffer for this voice, just resume/restart
        if (voice === currentVoice && bufferRef.current && (status === 'paused' || status === 'idle')) {
             resume();
             return;
        }

        // Generate new
        setCurrentVoice(voice);
        setStatus('loading');
        setIsOpen(false);
        setIsHovered(false);

        try {
            const base64 = await generateSpeech(text, voice, false);
            if (!audioCtxRef.current) return;
            const buffer = await decodeAudioData(base64, audioCtxRef.current);
            bufferRef.current = buffer;
            startSource(buffer, 0);
        } catch (e) {
            console.error(e);
            setStatus('idle');
        }
    };

    const startSource = (buffer: AudioBuffer, offset: number) => {
        if (!audioCtxRef.current) return;
        if (sourceRef.current) try { sourceRef.current.stop(); } catch(e){}

        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        source.start(0, offset);
        
        sourceRef.current = source;
        startTimeRef.current = audioCtxRef.current.currentTime - offset;
        setStatus('playing');

        source.onended = () => {
             if (audioCtxRef.current && (audioCtxRef.current.currentTime - startTimeRef.current >= buffer.duration - 0.2)) {
                 setStatus('idle');
                 pausedAtRef.current = 0;
             }
        };
    };

    const resume = () => {
        if (bufferRef.current) {
            startSource(bufferRef.current, pausedAtRef.current);
        }
    };

    const pause = () => {
        if (sourceRef.current && audioCtxRef.current) {
            sourceRef.current.stop();
            pausedAtRef.current = audioCtxRef.current.currentTime - startTimeRef.current;
            setStatus('paused');
        }
    };

    const stop = () => {
        if (sourceRef.current) try { sourceRef.current.stop(); } catch(e){}
        setStatus('idle');
        pausedAtRef.current = 0;
    };

    if (status === 'loading') {
        return (
            <button className={`inline-flex items-center gap-2 px-2 py-1 bg-neuro-900 rounded border border-neuro-cyan/30 text-neuro-cyan text-xs ${className}`} disabled>
                <Loader2 size={14} className="animate-spin" />
                <span>Carregando...</span>
            </button>
        );
    }

    if (status === 'playing') {
        return (
            <div className={`inline-flex items-center gap-1 bg-neuro-900 rounded border border-neuro-cyan text-neuro-cyan p-1 ${className}`}>
                <button onClick={pause} className="p-1 hover:bg-neuro-800 rounded">
                    <Pause size={14} fill="currentColor" />
                </button>
                <button onClick={stop} className="p-1 hover:bg-neuro-800 rounded text-red-400">
                    <StopCircle size={14} />
                </button>
                <span className="text-[10px] font-bold px-1 animate-pulse">{currentVoice === 'male' ? 'M' : 'F'}</span>
            </div>
        );
    }

    return (
        <div className={`relative inline-block ${className}`} onMouseLeave={() => { setIsOpen(false); setIsHovered(false); }}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className="inline-flex items-center gap-1.5 px-2 py-1 bg-neuro-800 hover:bg-neuro-700 border border-neuro-700 rounded text-gray-400 hover:text-white transition-colors text-xs"
            >
                {label && <span>{label}</span>}
                <Volume2 size={14} />
                {status === 'paused' && <span className="w-2 h-2 rounded-full bg-yellow-500"></span>}
            </button>
            
            {/* Custom Tooltip */}
            {isHovered && !isOpen && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-neuro-900 text-neuro-cyan text-[10px] font-bold uppercase tracking-wider rounded border border-neuro-cyan/50 shadow-[0_0_10px_rgba(255,215,0,0.2)] whitespace-nowrap z-50 pointer-events-none">
                    Ouvir este trecho
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neuro-cyan/50"></div>
                </div>
            )}

            {isOpen && (
                <div className="absolute top-full left-0 mt-1 flex flex-col bg-neuro-900 border border-neuro-700 rounded-lg shadow-xl z-50 overflow-hidden min-w-[120px]">
                    <button 
                        onClick={() => play('male')}
                        className="flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-neuro-800 hover:text-white text-left"
                    >
                        <User size={12} /> Voz Masculina
                    </button>
                    <button 
                        onClick={() => play('female')}
                        className="flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-neuro-800 hover:text-white text-left"
                    >
                        <User size={12} /> Voz Feminina
                    </button>
                </div>
            )}
        </div>
    );
};
