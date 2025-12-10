import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RefreshCw, Mic2, Users, Download } from 'lucide-react';
import { generatePodcastAudio } from '../services/geminiService';
import { NeuroReadData } from '../types';

interface AudioPlayerProps {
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

    // write WAVE header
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
    setUint16(16);                                 // 16-bit (hardcoded in this ex)

    setUint32(0x61746164);                         // "data" - chunk
    setUint32(length - pos - 4);                   // chunk length

    // write interleaved data
    for(i = 0; i < abuffer.numberOfChannels; i++)
        channels.push(abuffer.getChannelData(i));

    while(pos < len) {
        for(i = 0; i < numOfChan; i++) {             // interleave channels
            sample = Math.max(-1, Math.min(1, channels[i][pos])); // clamp
            sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767)|0; // scale to 16-bit signed int
            view.setInt16(44 + offset, sample, true);          // write 16-bit sample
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

// Helper to decode raw PCM data from Gemini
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

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ data }) => {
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
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
        };
    }, []);

    const handleGenerate = async () => {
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

        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }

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
        <div className="bg-neuro-900 border border-neuro-cyan/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(6,182,212,0.15)] relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-neuro-purple/10 rounded-full blur-3xl -z-0"></div>
            
             <div className="relative z-10">
                <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-neuro-cyan to-neuro-purple flex items-center justify-center shadow-lg">
                        <Mic2 className="text-white" size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white tracking-wide">NeuroCast</h3>
                        <p className="text-neuro-cyan text-xs font-mono uppercase">Discussão Didática: Alex & Sarah</p>
                    </div>
                </div>

                {audioState === 'idle' && (
                    <div className="text-center py-8">
                        <p className="text-gray-400 mb-6 text-sm max-w-md mx-auto">
                            Gere uma discussão em áudio entre dois especialistas virtuais debatendo os pontos cruciais de "{data.title}".
                        </p>
                        <button 
                            onClick={handleGenerate}
                            className="bg-neuro-800 hover:bg-neuro-700 text-white border border-neuro-cyan/50 px-6 py-3 rounded-lg font-bold flex items-center gap-2 mx-auto transition-all hover:shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                        >
                            <Users size={18} />
                            GERAR EPISÓDIO
                        </button>
                    </div>
                )}

                {audioState === 'loading' && (
                    <div className="text-center py-10">
                        <div className="flex justify-center gap-2 mb-4">
                            <span className="w-2 h-8 bg-neuro-cyan animate-[pulse_0.5s_ease-in-out_infinite]"></span>
                            <span className="w-2 h-8 bg-neuro-purple animate-[pulse_0.5s_ease-in-out_0.1s_infinite]"></span>
                            <span className="w-2 h-8 bg-neuro-accent animate-[pulse_0.5s_ease-in-out_0.2s_infinite]"></span>
                        </div>
                        <p className="text-xs font-mono text-gray-400 animate-pulse">SINTETIZANDO VOZES NEURAIS...</p>
                    </div>
                )}

                {(audioState === 'ready' || audioState === 'playing') && (
                    <div className="bg-neuro-800/50 rounded-xl p-6 border border-neuro-700/50">
                        <div className="flex items-center justify-center gap-8 mb-6">
                             <div className={`text-center transition-opacity duration-500 ${audioState === 'playing' ? 'opacity-100' : 'opacity-50'}`}>
                                 <div className="w-16 h-16 rounded-full bg-neuro-700 border-2 border-neuro-cyan flex items-center justify-center mb-2 mx-auto">
                                    <span className="text-2xl">👨‍💻</span>
                                 </div>
                                 <span className="text-xs font-bold text-neuro-cyan">Alex</span>
                             </div>

                             <button 
                                onClick={audioState === 'playing' ? pauseAudio : playAudio}
                                className="w-16 h-16 rounded-full bg-white text-neuro-900 flex items-center justify-center hover:scale-105 transition-transform shadow-xl"
                             >
                                 {audioState === 'playing' ? <Pause fill="currentColor" /> : <Play fill="currentColor" className="ml-1" />}
                             </button>

                             <div className={`text-center transition-opacity duration-500 ${audioState === 'playing' ? 'opacity-100' : 'opacity-50'}`}>
                                 <div className="w-16 h-16 rounded-full bg-neuro-700 border-2 border-neuro-purple flex items-center justify-center mb-2 mx-auto">
                                    <span className="text-2xl">👩‍🔬</span>
                                 </div>
                                 <span className="text-xs font-bold text-neuro-purple">Sarah</span>
                             </div>
                        </div>

                        <div className="flex justify-center">
                            <button 
                                onClick={handleDownload}
                                className="flex items-center gap-2 px-4 py-2 bg-neuro-900 hover:bg-neuro-950 border border-neuro-700 rounded-lg text-sm text-neuro-cyan transition-colors"
                            >
                                <Download size={16} />
                                Baixar Podcast (WAV)
                            </button>
                        </div>
                        
                        {audioState === 'playing' && (
                            <div className="mt-6 flex justify-center gap-1 h-4 items-center">
                                {[...Array(20)].map((_, i) => (
                                    <div 
                                        key={i} 
                                        className="w-1 bg-neuro-cyan rounded-full animate-pulse"
                                        style={{ 
                                            height: `${Math.random() * 100}%`,
                                            animationDuration: `${0.5 + Math.random() * 0.5}s`
                                        }}
                                    ></div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                
                {audioState === 'error' && (
                     <div className="text-center py-6">
                        <p className="text-red-400 mb-2">Erro ao gerar áudio.</p>
                        <button onClick={() => setAudioState('idle')} className="text-sm underline text-gray-400">Tentar novamente</button>
                     </div>
                )}
             </div>
        </div>
    );
};