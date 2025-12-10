import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Mic2, Loader2, StopCircle } from 'lucide-react';
import { generateSpeech } from '../services/geminiService';

interface BlogAudioPlayerProps {
    contentHtml: string;
}

// Helper for decoding
async function decodeAudioData(
    base64String: string,
    ctx: AudioContext
): Promise<AudioBuffer> {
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

export const BlogAudioPlayer: React.FC<BlogAudioPlayerProps> = ({ contentHtml }) => {
    const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
    const [voice, setVoice] = useState<'male' | 'female' | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const bufferRef = useRef<AudioBuffer | null>(null);
    const sourceRef = useRef<AudioBufferSourceNode | null>(null);
    const startTimeRef = useRef(0);
    const pausedAtRef = useRef(0);

    useEffect(() => {
        return () => {
            if (sourceRef.current) try { sourceRef.current.stop(); } catch(e){}
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, []);

    const initAudio = () => {
        if (!audioContextRef.current) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
        }
    };

    const handlePlay = async (selectedGender: 'male' | 'female') => {
        initAudio();
        
        // If switching voices or first time
        if (selectedGender !== voice || !bufferRef.current) {
            setVoice(selectedGender);
            setState('loading');
            try {
                // Use isHtml=true
                const base64 = await generateSpeech(contentHtml, selectedGender, true);
                if (audioContextRef.current) {
                    const buffer = await decodeAudioData(base64, audioContextRef.current);
                    bufferRef.current = buffer;
                    playBuffer(buffer, 0);
                }
            } catch (e) {
                console.error(e);
                setState('idle');
                alert("Erro ao gerar áudio. Verifique sua chave API.");
            }
        } else {
            // Resume or Replay same voice
             if (audioContextRef.current && bufferRef.current) {
                playBuffer(bufferRef.current, pausedAtRef.current);
             }
        }
    };

    const playBuffer = (buffer: AudioBuffer, offset: number) => {
        if (!audioContextRef.current) return;
        
        if (sourceRef.current) try { sourceRef.current.stop(); } catch(e){}
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContextRef.current.destination);
        source.start(0, offset);
        
        sourceRef.current = source;
        startTimeRef.current = audioContextRef.current.currentTime - offset;
        setState('playing');

        source.onended = () => {
            if (audioContextRef.current && (audioContextRef.current.currentTime - startTimeRef.current >= buffer.duration - 0.5)) {
                setState('idle');
                pausedAtRef.current = 0;
            }
        };
    };

    const handlePause = () => {
        if (sourceRef.current && audioContextRef.current) {
            sourceRef.current.stop();
            pausedAtRef.current = audioContextRef.current.currentTime - startTimeRef.current;
            setState('paused');
        }
    };

    const handleStop = () => {
        if (sourceRef.current) {
            sourceRef.current.stop();
        }
        pausedAtRef.current = 0;
        setState('idle');
    };

    return (
        <div className="flex items-center gap-3 bg-neuro-900/80 p-3 rounded-lg border border-neuro-700 mt-4">
             <div className="flex items-center gap-2">
                 <Mic2 size={16} className="text-neuro-cyan" />
                 <span className="text-xs font-bold text-gray-300 uppercase tracking-wide">Narrar Artigo:</span>
             </div>

             {state === 'loading' ? (
                 <div className="flex items-center gap-2 text-neuro-cyan text-sm animate-pulse">
                     <Loader2 size={16} className="animate-spin" />
                     Gerando Áudio...
                 </div>
             ) : state === 'playing' ? (
                 <div className="flex items-center gap-2">
                     <button onClick={handlePause} className="p-2 bg-neuro-cyan text-neuro-900 rounded-full hover:bg-cyan-400">
                         <Pause size={14} fill="currentColor" />
                     </button>
                     <button onClick={handleStop} className="p-2 bg-neuro-800 text-red-400 rounded-full hover:bg-neuro-700">
                         <StopCircle size={14} />
                     </button>
                     <span className="text-xs text-neuro-cyan animate-pulse">Reproduzindo ({voice === 'male' ? 'M' : 'F'})</span>
                 </div>
             ) : state === 'paused' ? (
                  <div className="flex items-center gap-2">
                     <button onClick={() => handlePlay(voice!)} className="p-2 bg-neuro-cyan text-neuro-900 rounded-full hover:bg-cyan-400">
                         <Play size={14} fill="currentColor" />
                     </button>
                     <button onClick={handleStop} className="p-2 bg-neuro-800 text-red-400 rounded-full hover:bg-neuro-700">
                         <StopCircle size={14} />
                     </button>
                     <span className="text-xs text-gray-400">Pausado</span>
                  </div>
             ) : (
                 <div className="flex gap-2">
                     <button 
                        onClick={() => handlePlay('male')}
                        className="px-3 py-1.5 bg-neuro-800 hover:bg-neuro-700 border border-neuro-700 rounded-md text-xs text-white transition-colors flex items-center gap-1"
                     >
                        <Play size={10} /> Voz Masculina
                     </button>
                     <button 
                        onClick={() => handlePlay('female')}
                        className="px-3 py-1.5 bg-neuro-800 hover:bg-neuro-700 border border-neuro-700 rounded-md text-xs text-white transition-colors flex items-center gap-1"
                     >
                        <Play size={10} /> Voz Feminina
                     </button>
                 </div>
             )}
        </div>
    );
};