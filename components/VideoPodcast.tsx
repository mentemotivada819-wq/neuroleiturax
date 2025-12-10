
import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Download, Video } from 'lucide-react';
import { generatePodcastAudio } from '../services/geminiService';
import { NeuroReadData } from '../types';

interface VideoPodcastProps {
    data: NeuroReadData;
}

// Helper: Convert AudioBuffer to WAV Blob
function bufferToWav(abuffer: AudioBuffer, len: number) {
    let numOfChan = abuffer.numberOfChannels,
        length = len * numOfChan * 2 + 44,
        buffer = new ArrayBuffer(length),
        view = new DataView(buffer),
        channels = [],
        i, sample, offset = 0, pos = 0;

    setUint32(0x46464952);                         // "RIFF"
    setUint32(length - 8);                         // file length - 8
    setUint32(0x45564157);                         // "WAVE"

    setUint32(0x20746d66);                         // "fmt " chunk
    setUint32(16);                                 // length = 16
    setUint16(1);                                  // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
    setUint16(numOfChan * 2);                      // block-align
    setUint16(16);                                 // 16-bit

    setUint32(0x61746164);                         // "data" - chunk
    setUint32(length - pos - 4);                   // chunk length

    for(i = 0; i < abuffer.numberOfChannels; i++)
        channels.push(abuffer.getChannelData(i));

    while(pos < len) {
        for(i = 0; i < numOfChan; i++) {
            sample = Math.max(-1, Math.min(1, channels[i][pos]));
            sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767)|0;
            view.setInt16(44 + offset, sample, true);
            offset += 2;
        }
        pos++;
    }

    return new Blob([buffer], {type: "audio/wav"});

    function setUint16(data: any) {
        view.setUint16(pos, data, true);
        pos += 2;
    }

    function setUint32(data: any) {
        view.setUint32(pos, data, true);
        pos += 4;
    }
}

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

export const VideoPodcast: React.FC<VideoPodcastProps> = ({ data }) => {
    const [audioState, setAudioState] = useState<'idle' | 'loading' | 'ready' | 'playing' | 'error'>('idle');
    const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
    const startTimeRef = useRef<number>(0);
    const pausedAtRef = useRef<number>(0);

    // Initialize AudioContext
    useEffect(() => {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
        return () => {
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, []);

    // Reset audio state if data changes (e.g. restart or new book)
    useEffect(() => {
        if (sourceNodeRef.current) {
            try { sourceNodeRef.current.stop(); } catch (e) {}
        }
        setAudioState('idle');
        setAudioBuffer(null);
        pausedAtRef.current = 0;
        startTimeRef.current = 0;
    }, [data.title]);

    const handleGenerateAudio = async () => {
        setAudioState('loading');
        try {
            const base64Audio = await generatePodcastAudio(data);
            if (audioContextRef.current) {
                const buffer = await decodeAudioData(base64Audio, audioContextRef.current);
                setAudioBuffer(buffer);
                setAudioState('ready');
            }
        } catch (e) {
            console.error(e);
            setAudioState('error');
        }
    };

    const handleDownload = () => {
        if (!audioBuffer) return;
        const blob = bufferToWav(audioBuffer, audioBuffer.length);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `NeuroCast_${data.title.replace(/\s+/g, '_')}.wav`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const playAudio = () => {
        if (!audioContextRef.current || !audioBuffer) return;
        if (audioContextRef.current.state === 'suspended') audioContextRef.current.resume();

        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        
        const offset = pausedAtRef.current % audioBuffer.duration;
        source.start(0, offset);
        startTimeRef.current = audioContextRef.current.currentTime - offset;

        sourceNodeRef.current = source;
        setAudioState('playing');

        source.onended = () => {
             if (audioContextRef.current && (audioContextRef.current.currentTime - startTimeRef.current) >= audioBuffer.duration - 0.1) {
                setAudioState('ready');
                pausedAtRef.current = 0;
             }
        };
    };

    const pauseAudio = () => {
        if (sourceNodeRef.current && audioContextRef.current) {
            sourceNodeRef.current.stop();
            pausedAtRef.current = audioContextRef.current.currentTime - startTimeRef.current;
            setAudioState('ready');
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <div className="bg-neuro-900 border border-neuro-cyan/30 rounded-2xl p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[400px]">
                <div className="absolute top-0 right-0 w-64 h-64 bg-neuro-cyan/5 rounded-full blur-3xl -z-0"></div>
                
                <div className="relative z-10 flex flex-col items-center">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded animate-pulse">AO VIVO</div>
                        <h3 className="text-white font-bold tracking-wider text-xl">NeuroCast Studio</h3>
                    </div>

                    <div className="flex justify-center gap-12 items-center h-48 mb-8 w-full">
                         {/* Alex Avatar */}
                         <div className="flex flex-col items-center gap-3">
                             <div className={`relative w-32 h-32 rounded-full border-4 ${audioState === 'playing' ? 'border-neuro-cyan scale-110 shadow-[0_0_20px_rgba(6,182,212,0.6)]' : 'border-neuro-700'} transition-all duration-300 overflow-hidden bg-neuro-800`}>
                                 {data.visuals?.alexAvatar ? (
                                     <img src={`data:image/png;base64,${data.visuals.alexAvatar}`} alt="Alex" className="w-full h-full object-cover" />
                                 ) : (
                                     <div className="w-full h-full flex items-center justify-center text-3xl">👨‍💻</div>
                                 )}
                             </div>
                             <span className="text-neuro-cyan font-bold text-lg">Alex</span>
                         </div>

                         {/* Sarah Avatar */}
                         <div className="flex flex-col items-center gap-3">
                             <div className={`relative w-32 h-32 rounded-full border-4 ${audioState === 'playing' ? 'border-neuro-purple scale-110 shadow-[0_0_20px_rgba(139,92,246,0.6)]' : 'border-neuro-700'} transition-all duration-300 overflow-hidden bg-neuro-800`}>
                                {data.visuals?.sarahAvatar ? (
                                     <img src={`data:image/png;base64,${data.visuals.sarahAvatar}`} alt="Sarah" className="w-full h-full object-cover" />
                                 ) : (
                                     <div className="w-full h-full flex items-center justify-center text-3xl">👩‍🔬</div>
                                 )}
                             </div>
                             <span className="text-neuro-purple font-bold text-lg">Sarah</span>
                         </div>
                    </div>

                    <div className="bg-neuro-800/80 rounded-xl p-6 backdrop-blur-sm border border-neuro-700 w-full max-w-xl">
                        {audioState === 'idle' && (
                             <button 
                                onClick={handleGenerateAudio}
                                className="w-full py-4 bg-neuro-cyan hover:bg-cyan-400 text-neuro-900 font-bold rounded-lg flex items-center justify-center gap-2 transition-colors text-lg"
                            >
                                <Video size={24} /> INICIAR TRANSMISSÃO
                            </button>
                        )}
                         {audioState === 'loading' && (
                             <div className="text-center text-neuro-cyan text-sm animate-pulse font-mono py-2">
                                 CONECTANDO AO ESTÚDIO NEURAL...
                             </div>
                         )}
                         {(audioState === 'ready' || audioState === 'playing') && (
                             <div className="flex items-center justify-between gap-4">
                                 <button onClick={audioState === 'playing' ? pauseAudio : playAudio} className="p-4 bg-white rounded-full text-neuro-900 hover:scale-110 transition-transform">
                                    {audioState === 'playing' ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
                                 </button>
                                 <div className="flex-1 h-3 bg-neuro-700 rounded-full overflow-hidden">
                                     {audioState === 'playing' && <div className="h-full bg-gradient-to-r from-neuro-cyan to-neuro-purple animate-[loading_2s_ease-in-out_infinite] w-full origin-left"></div>}
                                 </div>
                                 <button onClick={handleDownload} className="text-gray-400 hover:text-white transition-colors p-2" title="Baixar Audio">
                                     <Download size={24} />
                                 </button>
                             </div>
                         )}
                         {audioState === 'error' && <p className="text-red-400 text-center text-xs">Erro na conexão.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};
