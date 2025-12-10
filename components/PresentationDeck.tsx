
import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Projector, Book, Layers, Zap, Target, Lightbulb, PenTool, LayoutTemplate, Play, Pause, Loader2, Volume2, SkipForward } from 'lucide-react';
import { NeuroReadData } from '../types';
import { generateSpeech } from '../services/geminiService';

interface PresentationDeckProps {
  data: NeuroReadData;
}

// Helper to handle audio context safely
const getAudioContext = () => {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    return new AudioContextClass({ sampleRate: 24000 });
};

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

export const PresentationDeck: React.FC<PresentationDeckProps> = ({ data }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // Audio State
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  
  // Cache audio buffers per slide to avoid re-generating
  const audioCache = useRef<{ [key: number]: AudioBuffer }>({});

  // Reset slide on data change
  useEffect(() => {
      setCurrentSlide(0);
      stopAudio();
      audioCache.current = {};
  }, [data.title]);

  // Stop audio when slide changes
  useEffect(() => {
      stopAudio();
  }, [currentSlide]);

  const stopAudio = () => {
      if (sourceRef.current) {
          try { sourceRef.current.stop(); } catch (e) {}
      }
      setIsPlaying(false);
  };

  const handlePlaySlideAudio = async () => {
      if (isPlaying) {
          stopAudio();
          return;
      }

      // If cached, play immediately
      if (audioCache.current[currentSlide]) {
          playBuffer(audioCache.current[currentSlide]);
          return;
      }

      // Generate Script based on Slide Type
      const slides = generateSlides();
      const currentSlideData = slides[currentSlide];
      const script = currentSlideData.script;

      if (!script) return;

      setIsAudioLoading(true);
      try {
          const base64 = await generateSpeech(script, 'male', false); // Default to male narrator for presentation
          
          if (!audioCtxRef.current) audioCtxRef.current = getAudioContext();
          const buffer = await decodeAudioData(base64, audioCtxRef.current);
          
          audioCache.current[currentSlide] = buffer; // Cache it
          playBuffer(buffer);

      } catch (e) {
          console.error("Slide narration failed", e);
      } finally {
          setIsAudioLoading(false);
      }
  };

  const playBuffer = (buffer: AudioBuffer) => {
      if (!audioCtxRef.current) audioCtxRef.current = getAudioContext();
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();

      const source = audioCtxRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtxRef.current.destination);
      source.start(0);
      
      sourceRef.current = source;
      setIsPlaying(true);

      source.onended = () => {
          setIsPlaying(false);
      };
  };

  // Dynamic Slide Generation
  const generateSlides = () => {
    const baseSlides = [
        // Slide 1: Cover
        {
          id: 'title',
          script: `Bem-vindo à apresentação executiva de ${data.title}, escrito por ${data.author}. Nesta masterclass, vamos decodificar a tese central e os pilares deste conteúdo.`,
          render: () => (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-gradient-to-br from-neuro-900 via-neuro-800 to-neuro-900 relative">
              {data.visuals?.conceptArt?.[0] && (
                   <div className="absolute inset-0 opacity-20 pointer-events-none">
                       <img src={`data:image/png;base64,${data.visuals.conceptArt[0]}`} className="w-full h-full object-cover grayscale blur-sm" />
                   </div>
              )}
              <Book className="w-20 h-20 text-neuro-cyan mb-8 animate-pulse relative z-10" />
              <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 leading-tight relative z-10 drop-shadow-lg font-serif">
                {data.title}
              </h1>
              <p className="text-xl md:text-2xl text-neuro-purple font-light uppercase tracking-widest relative z-10">
                {data.author}
              </p>
              <div className="mt-12 text-sm text-gray-500 font-mono relative z-10 bg-neuro-900/80 px-4 py-2 rounded-full border border-neuro-700 backdrop-blur-md">
                MASTERCLASS NEUROREAD X
              </div>
            </div>
          )
        },
        // Slide 2: Context / Thesis
        {
          id: 'core',
          script: `A tese central desta obra é: ${data.core.thesis}. O conteúdo está estruturado da seguinte forma: ${data.core.structure}.`,
          render: () => (
            <div className="h-full p-8 md:p-12 bg-neuro-900 flex flex-col justify-center relative overflow-hidden">
              <div className="flex items-center gap-3 mb-8 border-b border-neuro-700 pb-4 relative z-10">
                 <Layers className="text-neuro-cyan" size={32} />
                 <h2 className="text-3xl font-bold text-white font-serif">A Grande Tese</h2>
              </div>
              <div className="flex flex-col md:flex-row gap-8 relative z-10 h-full">
                <div className="flex-1 flex flex-col justify-center">
                    <div className="bg-neuro-800/90 backdrop-blur p-8 rounded-xl border-l-4 border-neuro-cyan shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                        <h3 className="text-neuro-cyan font-bold uppercase mb-4 text-sm tracking-wider flex items-center gap-2">
                            <Target size={16} /> O Conceito Central
                        </h3>
                        <p className="text-xl md:text-3xl text-white leading-relaxed font-serif italic">"{data.core.thesis}"</p>
                    </div>
                </div>
                <div className="md:w-1/3 bg-white/5 rounded-xl p-6 border border-white/10 flex flex-col gap-4">
                     <h4 className="text-neuro-purple font-bold uppercase text-xs flex items-center gap-2">
                        <LayoutTemplate size={14} /> Estrutura Lógica
                     </h4>
                     <p className="text-gray-300 text-sm leading-relaxed">{data.core.structure}</p>
                     
                     <div className="mt-auto p-4 bg-neuro-900 rounded border border-neuro-700/50">
                        <div className="text-neuro-cyan text-xs font-bold uppercase mb-2">Pilar Chave</div>
                        <div className="w-full h-1 bg-neuro-700 rounded mb-2 overflow-hidden">
                            <div className="w-3/4 h-full bg-neuro-cyan"></div>
                        </div>
                        <div className="w-full h-1 bg-neuro-700 rounded mb-2 overflow-hidden">
                            <div className="w-1/2 h-full bg-neuro-purple"></div>
                        </div>
                     </div>
                </div>
              </div>
            </div>
          )
        }
    ];

    // Slide Loop: Concepts (Create a slide for the top 3 concepts)
    const conceptSlides = data.core.concepts.slice(0, 3).map((concept, idx) => ({
        id: `concept-${idx}`,
        script: `Conceito fundamental número ${idx + 1}: ${concept}. Entender este princípio é crucial para aplicar o método do autor.`,
        render: () => (
            <div className="h-full p-12 bg-neuro-800 flex flex-col justify-center relative overflow-hidden">
                 {/* Decorative background element */}
                 <div className="absolute -right-20 -top-20 text-neuro-900 opacity-50 rotate-12">
                     <Lightbulb size={400} />
                 </div>
                 
                 <div className="relative z-10">
                     <div className="inline-flex items-center gap-2 bg-neuro-accent/10 text-neuro-accent px-4 py-1 rounded-full text-sm font-bold mb-6 border border-neuro-accent/20">
                         <span className="w-2 h-2 rounded-full bg-neuro-accent animate-pulse"></span>
                         CONCEITO FUNDAMENTAL #{idx + 1}
                     </div>
                     
                     <h2 className="text-4xl md:text-5xl font-bold text-white mb-10 leading-tight font-serif max-w-4xl">
                         {concept}
                     </h2>
                     
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="bg-neuro-900/80 backdrop-blur p-6 rounded-xl border border-neuro-700 shadow-xl">
                             <div className="flex gap-4">
                                 <div className="p-3 bg-neuro-800 rounded-lg h-fit">
                                    <PenTool className="text-neuro-cyan" size={24} />
                                 </div>
                                 <div>
                                     <h4 className="text-white font-bold mb-2">Análise</h4>
                                     <p className="text-gray-400 text-sm leading-relaxed">
                                         Este pilar sustenta a argumentação lógica da obra. Sem dominá-lo, a execução prática torna-se frágil.
                                     </p>
                                 </div>
                             </div>
                         </div>
                         
                         {/* Visual Diagram Placeholder */}
                         <div className="flex items-center gap-4 opacity-70">
                             <div className="w-16 h-16 rounded-full border-2 border-dashed border-gray-500 flex items-center justify-center text-gray-500 font-bold">A</div>
                             <div className="flex-1 h-0.5 bg-gray-600"></div>
                             <div className="w-16 h-16 rounded-full border-2 border-neuro-cyan bg-neuro-cyan/10 flex items-center justify-center text-neuro-cyan font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)]">B</div>
                             <div className="flex-1 h-0.5 bg-gray-600"></div>
                             <div className="w-16 h-16 rounded-full border-2 border-dashed border-gray-500 flex items-center justify-center text-gray-500 font-bold">C</div>
                         </div>
                     </div>
                 </div>
            </div>
        )
    }));

    // Slide Loop: Mega Mini Book Chapters (Deep Dive)
    const chapterSlides = data.output.megaMiniBook.chapters.map((chapter, idx) => ({
        id: `chapter-${idx}`,
        script: `Capítulo ${idx + 1}: ${chapter.title}. ${chapter.content.substring(0, 300)}... O insight principal aqui é: ${chapter.keyTakeaway}`,
        render: () => (
            <div className="h-full p-8 md:p-12 bg-neuro-900 flex flex-col relative">
                <div className="flex items-center gap-4 mb-6 relative z-10">
                    <span className="text-6xl font-bold text-neuro-800 select-none font-serif">0{idx + 1}</span>
                    <h2 className="text-2xl md:text-3xl font-bold text-white border-l-4 border-neuro-purple pl-4">
                        {chapter.title}
                    </h2>
                </div>
                
                <div className="flex-1 bg-neuro-800 rounded-xl p-8 border border-neuro-700 shadow-2xl relative overflow-hidden flex flex-col">
                    {/* Visual Decoration */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-neuro-purple/5 rounded-full blur-3xl"></div>
                    
                    <div className="prose prose-invert max-w-none flex-1 overflow-y-auto pr-4 custom-scrollbar relative z-10">
                        <p className="text-lg text-gray-300 leading-relaxed whitespace-pre-line text-justify">
                            {chapter.content}
                        </p>
                    </div>

                    <div className="mt-6 pt-6 border-t border-neuro-700 flex items-center gap-4 bg-neuro-900/50 p-4 rounded-lg relative z-10">
                        <div className="p-2 bg-yellow-400/10 rounded-full">
                            <Zap className="text-yellow-400 shrink-0" size={24} />
                        </div>
                        <div>
                            <span className="text-xs text-yellow-400 font-bold uppercase tracking-wider block mb-1">Insight Chave</span>
                            <span className="text-white font-medium italic">"{chapter.keyTakeaway}"</span>
                        </div>
                    </div>
                </div>
            </div>
        )
    }));

    const finalSlides = [
        // Slide: Action Plan
        {
          id: 'action',
          script: `Vamos para a execução. Aqui está o seu plano de ação de 7 dias para implementar o conhecimento.`,
          render: () => (
            <div className="h-full p-12 bg-neuro-900 flex flex-col">
              <div className="flex items-center gap-3 mb-8 border-b border-neuro-700 pb-4">
                 <Target className="text-neuro-accent" size={32} />
                 <h2 className="text-3xl font-bold text-white font-serif">Plano de Execução</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 h-full overflow-hidden content-start">
                 {data.output.actionPlan.slice(0, 4).map((day, idx) => (
                    <div key={idx} className="bg-neuro-800 p-5 rounded-xl border border-neuro-700 hover:border-neuro-accent transition-colors flex flex-col shadow-lg">
                       <div className="text-4xl font-bold text-neuro-700 mb-2 font-serif">DIA {day.day}</div>
                       <h3 className="text-white font-bold text-md mb-3 line-clamp-2 h-12 text-neuro-cyan">{day.focus}</h3>
                       <div className="flex-1">
                           <ul className="space-y-3">
                              {day.actions.slice(0,3).map((act, i) => (
                                <li key={i} className="text-gray-400 text-xs flex gap-2 items-start leading-snug">
                                    <span className="w-1.5 h-1.5 bg-neuro-accent rounded-full mt-1 shrink-0"/>
                                    {act}
                                </li>
                              ))}
                           </ul>
                       </div>
                    </div>
                 ))}
              </div>
            </div>
          )
        },
        // Slide: Conclusion
        {
            id: 'end',
            script: `Para finalizar, lembre-se desta frase: ${data.output.quotes[0]}. Obrigado por assistir à apresentação NeuroLeitura X.`,
            render: () => (
                <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-neuro-900 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-t from-neuro-900 to-transparent z-10"></div>
                    
                    {/* Background Quote Text repeated nicely */}
                    <div className="absolute inset-0 opacity-5 select-none overflow-hidden leading-none pointer-events-none">
                        <span className="text-[200px] font-serif font-bold text-white whitespace-nowrap">MASTERY</span>
                    </div>

                    <div className="z-20 max-w-4xl bg-neuro-800/80 p-12 rounded-2xl backdrop-blur-md border border-neuro-700 shadow-[0_0_50px_rgba(255,215,0,0.1)] transform hover:scale-105 transition-transform duration-500">
                        <p className="text-3xl md:text-4xl text-gray-200 italic font-serif mb-10 leading-relaxed text-neuro-cyan">
                            "{data.output.quotes[0]}"
                        </p>
                        <div className="w-24 h-1 bg-neuro-cyan mx-auto mb-10"></div>
                        <h2 className="text-2xl font-bold text-white mb-2 tracking-widest uppercase">Módulo Concluído</h2>
                        <p className="text-neuro-purple text-sm font-mono">Pronto para aplicar?</p>
                    </div>
                </div>
            )
        }
    ];

    return [...baseSlides, ...conceptSlides, ...chapterSlides, ...finalSlides];
  };

  const slides = generateSlides();

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <div className="bg-neuro-900 border border-neuro-700 rounded-xl overflow-hidden shadow-2xl flex flex-col h-[600px] md:h-[750px] transition-all relative group select-none">
        
        {/* Slide Viewport */}
        <div className="flex-1 overflow-hidden relative bg-black">
            <div className="h-full animate-fadeIn w-full">
                 {slides[currentSlide].render()}
            </div>
            
            {/* Audio Control Overlay - Always Visible on Hover or Playing */}
            <div className="absolute top-6 right-6 z-40 transition-opacity duration-300">
                 <button 
                    onClick={handlePlaySlideAudio}
                    disabled={isAudioLoading}
                    className={`flex items-center gap-3 px-4 py-2 rounded-full border shadow-lg backdrop-blur-md transition-all ${
                        isPlaying 
                        ? 'bg-neuro-cyan/90 border-neuro-cyan text-neuro-900' 
                        : 'bg-neuro-900/80 border-neuro-700 text-white hover:bg-neuro-800'
                    }`}
                 >
                     {isAudioLoading ? (
                         <Loader2 size={20} className="animate-spin" />
                     ) : isPlaying ? (
                         <Pause size={20} fill="currentColor" />
                     ) : (
                         <Play size={20} fill="currentColor" />
                     )}
                     <span className="text-xs font-bold uppercase tracking-wider">
                         {isAudioLoading ? 'Gerando Voz...' : isPlaying ? 'Pausar Narração' : 'Narrar Slide'}
                     </span>
                     {isPlaying && (
                         <div className="flex gap-0.5 items-end h-4 ml-2">
                             {[...Array(5)].map((_, i) => (
                                 <div key={i} className="w-1 bg-neuro-900 animate-pulse" style={{ height: `${Math.random() * 100}%`, animationDuration: '0.4s' }}></div>
                             ))}
                         </div>
                     )}
                 </button>
            </div>

            {/* Slide Navigation Overlay */}
            <div className="absolute inset-0 pointer-events-none flex justify-between items-center px-4 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <button 
                    onClick={prevSlide}
                    className="pointer-events-auto p-3 bg-neuro-900/80 hover:bg-neuro-cyan text-white hover:text-neuro-900 rounded-full backdrop-blur-md transition-all border border-neuro-700 shadow-lg transform hover:scale-110"
                >
                    <ChevronLeft size={32} />
                </button>
                <button 
                    onClick={nextSlide}
                    className="pointer-events-auto p-3 bg-neuro-900/80 hover:bg-neuro-cyan text-white hover:text-neuro-900 rounded-full backdrop-blur-md transition-all border border-neuro-700 shadow-lg transform hover:scale-110"
                >
                    <ChevronRight size={32} />
                </button>
            </div>
        </div>

        {/* Toolbar */}
        <div className="bg-neuro-800 border-t border-neuro-700 p-4 flex items-center justify-between z-30">
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-neuro-cyan px-3 py-1 bg-neuro-900 rounded-lg border border-neuro-700">
                    <Projector size={18} />
                    <span className="font-bold text-xs tracking-wider">MODO APRESENTAÇÃO</span>
                </div>
                <div className="hidden md:flex text-gray-500 text-xs items-center gap-2">
                    <LayoutTemplate size={14} />
                    <span>{slides.length} SLIDES</span>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="flex-1 mx-8 h-1.5 bg-neuro-900 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-gradient-to-r from-neuro-cyan to-neuro-purple transition-all duration-500"
                    style={{ width: `${((currentSlide + 1) / slides.length) * 100}%` }}
                />
            </div>

            <div className="text-sm font-mono text-white font-bold">
                {currentSlide + 1} <span className="text-gray-600">/</span> {slides.length}
            </div>
        </div>
    </div>
  );
};
