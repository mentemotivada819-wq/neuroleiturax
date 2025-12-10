

import React, { useState, useEffect, useRef } from 'react';
import { analyzeBook, generateVisuals, generateDetailedRevenueStrategy, expandChecklistItem, expandActionPlanDay } from './services/geminiService';
import { generateFullReportPDF } from './services/pdfGenerator';
import { NeuroReadData, AppState, ActionPlanDay, BlogPost, DetailedStrategy, ChecklistExpansion, DayDeepDive } from './types';
import { MindMap } from './components/MindMap';
import { Card, SectionTitle, Badge, ListItem } from './components/ui';
import { VideoPodcast } from './components/VideoPodcast';
import { PresentationDeck } from './components/PresentationDeck';
import { BlogAudioPlayer } from './components/BlogAudioPlayer';
import { TextAudioButton } from './components/TextAudioButton';
import { StrategyModal } from './components/StrategyModal';
import { ChecklistExpander } from './components/ChecklistExpander';
import { ActionDayModal } from './components/ActionDayModal';
import { BrainCircuit, BookOpen, Layers, CheckSquare, Zap, Target, Activity, Search, Sparkles, Mic2, MonitorPlay, KeyRound, Briefcase, BookText, TrendingUp, DollarSign, RefreshCw, Youtube, Link, Copy, Globe, FileText, Download, FileCode, ChevronRight, FileDown, MousePointerClick } from 'lucide-react';

export default function App() {
  const [input, setInput] = useState('');
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [data, setData] = useState<NeuroReadData | null>(null);
  const [activeTab, setActiveTab] = useState<'analysis' | 'practice' | 'deep' | 'plan' | 'audio' | 'presentation' | 'business' | 'blog'>('analysis');
  const [hasKey, setHasKey] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  
  // Strategy Modal State
  const [isStrategyModalOpen, setStrategyModalOpen] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<DetailedStrategy | null>(null);
  const [isStrategyLoading, setStrategyLoading] = useState(false);
  const [strategyTypeLabel, setStrategyTypeLabel] = useState('');

  // Checklist Modal State
  const [isChecklistModalOpen, setChecklistModalOpen] = useState(false);
  const [checklistExpansion, setChecklistExpansion] = useState<ChecklistExpansion | null>(null);
  const [isChecklistLoading, setChecklistLoading] = useState(false);

  // Day Deep Dive Modal State
  const [isDayModalOpen, setDayModalOpen] = useState(false);
  const [dayDeepDive, setDayDeepDive] = useState<DayDeepDive | null>(null);
  const [isDayLoading, setDayLoading] = useState(false);

  const requestRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkKey = async () => {
        if ((window as any).aistudio && (window as any).aistudio.hasSelectedApiKey) {
            const has = await (window as any).aistudio.hasSelectedApiKey();
            setHasKey(has);
        } else {
            setHasKey(true);
        }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
        await (window as any).aistudio.openSelectKey();
        setHasKey(true);
    }
  };

  const handleReset = () => {
    requestRef.current += 1; // Invalidate any pending requests
    setInput('');
    setData(null);
    setState(AppState.IDLE);
    setActiveTab('analysis');
    setSelectedStrategy(null);
    setChecklistExpansion(null);
    setDayDeepDive(null);
    
    // Auto focus the input after a short delay to allow render
    setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
    }, 100);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    requestRef.current += 1;
    const currentRequestId = requestRef.current;

    setState(AppState.SCANNING);
    try {
      await new Promise(r => setTimeout(r, 1500)); // UX Wait
      
      if (requestRef.current !== currentRequestId) return;

      setState(AppState.ANALYZING);
      
      const result = await analyzeBook(input);
      
      if (requestRef.current !== currentRequestId) return;

      setData(result);
      setState(AppState.COMPLETE);

      generateVisuals(result).then(visuals => {
          if (requestRef.current !== currentRequestId) return;
          setData(prev => prev ? { ...prev, visuals: { ...prev.visuals, ...visuals } } : null);
      });

    } catch (error: any) {
      if (requestRef.current !== currentRequestId) return;

      console.error(error);
      if (error.message && error.message.includes('Requested entity was not found')) {
         setHasKey(false);
      }
      setState(AppState.ERROR);
    }
  };

  const handleOpenStrategy = async (type: string, title: string, idea: string) => {
      if (!data) return;
      setStrategyTypeLabel(title);
      setStrategyModalOpen(true);
      setStrategyLoading(true);
      setSelectedStrategy(null);

      try {
          const detailedPlan = await generateDetailedRevenueStrategy(
              type, 
              data.title, 
              data.core.theme, 
              idea
          );
          setSelectedStrategy(detailedPlan);
      } catch (error) {
          console.error("Failed to generate detailed strategy", error);
          // Handle error gracefully in UI if needed
      } finally {
          setStrategyLoading(false);
      }
  };

  const handleExpandChecklist = async (point: string) => {
      if (!data) return;
      setChecklistModalOpen(true);
      setChecklistLoading(true);
      setChecklistExpansion(null);

      try {
          const expanded = await expandChecklistItem(point, data.title);
          setChecklistExpansion(expanded);
      } catch (e) {
          console.error(e);
      } finally {
          setChecklistLoading(false);
      }
  };

  const handleExpandDay = async (day: number, focus: string) => {
      if (!data) return;
      setDayModalOpen(true);
      setDayLoading(true);
      setDayDeepDive(null);

      try {
          const detailedDay = await expandActionPlanDay(day, focus, data.title);
          setDayDeepDive(detailedDay);
      } catch (e) {
          console.error(e);
      } finally {
          setDayLoading(false);
      }
  };

  const copyToClipboard = (content: string, index: number) => {
      navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
  };

  const downloadWordPressXML = (post: BlogPost) => {
    const xmlContent = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0"
    xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/"
    xmlns:content="http://purl.org/rss/1.0/modules/content/"
    xmlns:wfw="http://wellformedweb.org/CommentAPI/"
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:wp="http://wordpress.org/export/1.2/"
>
<channel>
    <title>NeuroLeitura Content Export</title>
    <description>Generated by NeuroLeitura X</description>
    <language>pt-BR</language>
    <item>
        <title>${post.title.replace(/&/g, '&amp;')}</title>
        <dc:creator><![CDATA[NeuroLeitura X]]></dc:creator>
        <description></description>
        <content:encoded><![CDATA[${post.contentHtml}]]></content:encoded>
        <excerpt:encoded><![CDATA[${post.metaDescription}]]></excerpt:encoded>
        <wp:post_date>${new Date().toISOString().replace('T', ' ').slice(0, 19)}</wp:post_date>
        <wp:comment_status>open</wp:comment_status>
        <wp:ping_status>open</wp:ping_status>
        <wp:post_name>${post.slug}</wp:post_name>
        <wp:status>publish</wp:status>
        <wp:post_parent>0</wp:post_parent>
        <wp:menu_order>0</wp:menu_order>
        <wp:post_type>post</wp:post_type>
        <wp:post_password></wp:post_password>
        <wp:is_sticky>0</wp:is_sticky>
        ${post.keywords.map(k => `<category domain="post_tag" nicename="${k.toLowerCase().replace(/[^a-z0-9]/g, '-')}"><![CDATA[${k}]]></category>`).join('\n')}
    </item>
</channel>
</rss>`;

    const blob = new Blob([xmlContent], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wordpress-import-${post.slug}.xml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderContent = () => {
    if (!data) return null;

    switch (activeTab) {
      case 'analysis':
        return (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card title="Núcleo Central" className="h-full">
                <div className="space-y-4">
                  <div>
                    <span className="text-gray-400 text-sm">Tema Central</span>
                    <p className="text-lg font-semibold text-white">{data.core.theme}</p>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-gray-400 text-sm">Tese Principal</span>
                        <TextAudioButton text={data.core.thesis} />
                    </div>
                    <p className="text-white italic font-serif text-lg text-neuro-cyan">"{data.core.thesis}"</p>
                  </div>
                  <div className="mt-4">
                     <span className="text-gray-400 text-sm block mb-2">Estrutura Lógica</span>
                     <Badge color="purple">{data.core.structure}</Badge>
                  </div>
                </div>
              </Card>
              <Card title="Conceitos & Mitos" className="h-full">
                <div className="mb-6">
                  <h4 className="text-neuro-cyan text-sm font-bold mb-3 flex justify-between items-center border-b border-neuro-700 pb-2">
                      CONCEITOS FUNDAMENTAIS
                      <TextAudioButton text={data.core.concepts.slice(0, 3).join('. ')} />
                  </h4>
                  <ul className="space-y-2">
                    {data.core.concepts.slice(0, 3).map((c, i) => <ListItem key={i}>{c}</ListItem>)}
                  </ul>
                </div>
                <div>
                  <h4 className="text-neuro-purple text-sm font-bold mb-3 flex justify-between items-center border-b border-neuro-700 pb-2">
                      ERROS E MITOS COMUNS
                      <TextAudioButton text={data.core.myths.slice(0, 2).join('. ')} />
                  </h4>
                  <ul className="space-y-2">
                    {data.core.myths.slice(0, 2).map((m, i) => <ListItem key={i}>{m}</ListItem>)}
                  </ul>
                </div>
              </Card>
            </div>
            
            <Card title="Síntese Executiva Multinível">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-neuro-900/50 p-4 rounded-lg border border-neuro-700 hover:border-neuro-cyan transition-colors">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 text-neuro-cyan">
                                <Layers size={16} />
                                <span className="font-bold text-xs uppercase">Nível Básico</span>
                            </div>
                            <TextAudioButton text={data.synthesis.basic} />
                        </div>
                        <p className="text-sm text-gray-300">{data.synthesis.basic}</p>
                    </div>
                    <div className="bg-neuro-900/50 p-4 rounded-lg border border-neuro-700 hover:border-neuro-purple transition-colors">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 text-neuro-purple">
                                <Layers size={16} />
                                <span className="font-bold text-xs uppercase">Nível Intermediário</span>
                            </div>
                            <TextAudioButton text={data.synthesis.intermediate} />
                        </div>
                        <p className="text-sm text-gray-300">{data.synthesis.intermediate}</p>
                    </div>
                    <div className="bg-neuro-900/50 p-4 rounded-lg border border-neuro-700 hover:border-neuro-accent transition-colors">
                        <div className="flex items-center justify-between mb-2">
                             <div className="flex items-center gap-2 text-neuro-accent">
                                <Layers size={16} />
                                <span className="font-bold text-xs uppercase">Nível Avançado</span>
                            </div>
                            <TextAudioButton text={data.synthesis.advanced} />
                        </div>
                        <p className="text-sm text-gray-300">{data.synthesis.advanced}</p>
                    </div>
                </div>
            </Card>

            <MindMap data={data.mindMap} />
          </div>
        );

      case 'practice':
        return (
          <div className="space-y-6 animate-fadeIn">
            <Card title="Checklist Prático Interativo (Clique nos itens)">
               <p className="text-xs text-gray-500 mb-4 flex items-center gap-2">
                   <MousePointerClick size={14} className="text-neuro-cyan"/> Clique em um item para expandir estratégias, roteiros virais e downloads.
               </p>
               <ul className="space-y-3">
                 {data.output.checklist.map((item, idx) => (
                   <li 
                    key={idx} 
                    onClick={() => handleExpandChecklist(item)}
                    className="flex items-start gap-4 p-4 bg-neuro-900/30 rounded-lg border border-neuro-700/50 hover:bg-neuro-cyan/10 hover:border-neuro-cyan transition-all cursor-pointer group"
                   >
                     <CheckSquare className="text-neuro-cyan shrink-0 mt-1 group-hover:scale-110 transition-transform" size={20} />
                     <span className="text-gray-200 group-hover:text-white transition-colors">{item}</span>
                     <ChevronRight className="ml-auto text-gray-600 group-hover:text-neuro-cyan" size={18} />
                   </li>
                 ))}
               </ul>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <Card title="Método Feynman (ELI5)">
                    <div className="flex justify-end mb-2">
                         <TextAudioButton text={data.output.eli5} />
                    </div>
                    <p className="text-gray-300 leading-relaxed font-serif text-lg border-l-2 border-neuro-cyan pl-4">
                        {data.output.eli5}
                    </p>
                 </Card>
                 <Card title="Storytelling de Reforço">
                    <div className="flex justify-end mb-2">
                         <TextAudioButton text={data.output.storytelling} />
                    </div>
                    <p className="text-gray-300 leading-relaxed italic border-l-2 border-neuro-purple pl-4">
                        {data.output.storytelling}
                    </p>
                 </Card>
            </div>
          </div>
        );

      case 'deep':
        return (
           <div className="space-y-6 animate-fadeIn">
               <Card title="Resumo de Alta Performance (5%)">
                   <div className="flex justify-end mb-2">
                       <TextAudioButton text={data.output.summaryHighPerformance} />
                   </div>
                   <p className="text-gray-200 leading-relaxed whitespace-pre-line text-lg">
                       {data.output.summaryHighPerformance}
                   </p>
               </Card>
               
               <Card title="Domínio Técnico Premium">
                   <div className="flex justify-end mb-2">
                       <TextAudioButton text={data.output.technicalPremium} />
                   </div>
                   <div className="prose prose-invert max-w-none">
                       <p className="text-gray-300 text-sm font-mono bg-neuro-900 p-6 rounded-lg border border-neuro-700 shadow-inner">
                           {data.output.technicalPremium}
                       </p>
                   </div>
               </Card>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <Card title="10 Insights Principais">
                       <div className="flex justify-end mb-2">
                           <TextAudioButton text={data.output.insights.join('. ')} label="Ouvir Insights" />
                       </div>
                       <ul className="space-y-2">
                           {data.output.insights.map((insight, i) => (
                               <li key={i} className="text-sm text-gray-300 flex gap-2 items-start">
                                   <Zap size={14} className="text-neuro-cyan mt-1 shrink-0" />
                                   {insight}
                               </li>
                           ))}
                       </ul>
                   </Card>
                    <Card title="10 Frases-Chave">
                       <ul className="space-y-2">
                           {data.output.quotes.map((quote, i) => (
                               <li key={i} className="text-sm text-gray-400 italic flex gap-2">
                                   <span className="text-neuro-purple font-serif text-lg">"</span>
                                   {quote}
                               </li>
                           ))}
                       </ul>
                   </Card>
               </div>
           </div>
        );

      case 'plan':
        return (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center">
                 <SectionTitle>Plano de Ação de 7 Dias</SectionTitle>
                 <p className="text-xs text-neuro-cyan animate-pulse">CLIQUE NO DIA PARA O GUIA COMPLETO</p>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
                {data.output.actionPlan.map((day: ActionPlanDay) => (
                    <div 
                        key={day.day} 
                        onClick={() => handleExpandDay(day.day, day.focus)}
                        className="flex gap-4 p-6 bg-neuro-800 rounded-xl border border-neuro-700 hover:border-neuro-cyan hover:bg-neuro-900 transition-all cursor-pointer group shadow-lg hover:shadow-neuro-cyan/10"
                    >
                        <div className="flex flex-col items-center justify-center min-w-[80px] bg-neuro-900 rounded-lg p-2 border border-neuro-700 group-hover:border-neuro-cyan/50">
                            <span className="text-xs text-gray-500 uppercase">Dia</span>
                            <span className="text-3xl font-bold text-neuro-cyan font-serif">{day.day}</span>
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-start">
                                <h4 className="text-white font-bold text-xl mb-2 flex items-center gap-2 group-hover:text-neuro-cyan transition-colors">
                                    <Target size={20} className="text-neuro-purple" />
                                    {day.focus}
                                </h4>
                                <div className="text-xs bg-neuro-cyan/20 text-neuro-cyan px-2 py-1 rounded border border-neuro-cyan/30 flex items-center gap-1">
                                    <MonitorPlay size={10} /> ABRIR GUIA
                                </div>
                            </div>
                            <ul className="space-y-2 mt-2">
                                {day.actions.slice(0, 3).map((act, i) => (
                                    <li key={i} className="text-gray-300 text-sm flex items-start gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-neuro-cyan mt-1.5 shrink-0" />
                                        {act}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        );

       case 'audio':
         return (
             <div className="space-y-6 animate-fadeIn">
                 <div className="max-w-6xl mx-auto">
                    <VideoPodcast data={data} />
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                    <Card title="Personagens da Discussão">
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 bg-neuro-900 p-4 rounded-lg border border-neuro-700">
                                {data.visuals?.alexAvatar ? (
                                    <img src={`data:image/png;base64,${data.visuals.alexAvatar}`} className="w-16 h-16 rounded-full object-cover border-2 border-neuro-cyan shadow-lg"/>
                                ) : (
                                    <div className="w-16 h-16 rounded-full bg-neuro-cyan flex items-center justify-center text-neuro-900 font-bold text-xl">A</div>
                                )}
                                <div>
                                    <h4 className="font-bold text-white text-lg">Alex</h4>
                                    <p className="text-sm text-gray-400">Host, facilitador e curioso.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 bg-neuro-900 p-4 rounded-lg border border-neuro-700">
                                {data.visuals?.sarahAvatar ? (
                                    <img src={`data:image/png;base64,${data.visuals.sarahAvatar}`} className="w-16 h-16 rounded-full object-cover border-2 border-neuro-purple shadow-lg"/>
                                ) : (
                                    <div className="w-16 h-16 rounded-full bg-neuro-purple flex items-center justify-center text-neuro-900 font-bold text-xl">S</div>
                                )}
                                <div>
                                    <h4 className="font-bold text-white text-lg">Sarah</h4>
                                    <p className="text-sm text-gray-400">Especialista NeuroRead.</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                    <Card title="Sobre o NeuroCast">
                        <p className="text-gray-300 text-sm leading-relaxed">
                            O NeuroCast simula um estúdio virtual onde avatares gerados por IA discutem o conteúdo.
                            Utiliza <strong>Imagem Generativa</strong> e <strong>Áudio Neural</strong> (TTS) para criar uma experiência de aprendizado imersiva, focada na retenção auditiva e visual.
                        </p>
                    </Card>
                 </div>
             </div>
         );

        case 'presentation':
            return (
                <div className="animate-fadeIn max-w-5xl mx-auto">
                    {!data.visuals?.conceptArt && (
                         <div className="mb-4 text-center text-xs text-neuro-cyan animate-pulse">
                             GERANDO ARTE CONCEITUAL...
                         </div>
                    )}
                    <PresentationDeck data={data} />
                    <div className="mt-6 text-center text-sm text-gray-500 font-mono">
                        <p>Navegue com as setas. Visualização otimizada para projetores e telas de alta resolução.</p>
                    </div>
                </div>
            );
        
        case 'business':
            return (
                <div className="space-y-8 animate-fadeIn">
                    <SectionTitle>Método VencerLeitura: Mega Mini Book</SectionTitle>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                             {/* Mega Mini Book Content */}
                             <div className="bg-neuro-900 border border-neuro-700 rounded-xl p-8 shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-neuro-cyan/5 rounded-full blur-3xl"></div>
                                <div className="flex items-center gap-3 mb-6 relative z-10">
                                    <BookText className="text-neuro-cyan" size={32} />
                                    <div>
                                        <h2 className="text-2xl font-bold text-white font-serif">{data.output.megaMiniBook.title}</h2>
                                        <p className="text-sm text-gray-400 uppercase tracking-widest">Edição Condensada</p>
                                    </div>
                                    <div className="ml-auto">
                                        <TextAudioButton text={`${data.output.megaMiniBook.title}. ${data.output.megaMiniBook.intro}`} />
                                    </div>
                                </div>
                                <p className="text-gray-300 italic mb-10 border-l-2 border-neuro-cyan pl-6 text-lg">
                                    {data.output.megaMiniBook.intro}
                                </p>
                                
                                <div className="space-y-10 relative z-10">
                                    {data.output.megaMiniBook.chapters.map((chapter, idx) => (
                                        <div key={idx} className="relative group pl-4">
                                            <div className="absolute -left-0 top-1 text-5xl font-bold text-neuro-800 select-none group-hover:text-neuro-700 transition-colors font-serif">
                                                {idx+1}
                                            </div>
                                            <div className="relative pl-8">
                                                <h3 className="text-xl font-bold text-neuro-purple mb-3 flex items-center gap-2">
                                                    {chapter.title}
                                                    <TextAudioButton text={`${chapter.title}. ${chapter.content}`} />
                                                </h3>
                                                <p className="text-gray-300 leading-relaxed mb-4">
                                                    {chapter.content}
                                                </p>
                                                <div className="bg-neuro-800 p-4 rounded-lg border border-neuro-700/50 inline-block">
                                                    <span className="text-neuro-cyan text-xs font-bold uppercase block mb-1">Insight Chave</span>
                                                    <p className="text-sm text-white">{chapter.keyTakeaway}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                             </div>
                        </div>
                        
                        <div className="space-y-6">
                            {/* Monetization Strategy */}
                            <div className="bg-gradient-to-br from-neuro-900 to-neuro-800 border border-neuro-cyan/30 rounded-xl p-6 shadow-[0_0_30px_rgba(255,215,0,0.1)] sticky top-24">
                                <div className="flex items-center gap-2 mb-6 text-neuro-cyan border-b border-neuro-700 pb-4">
                                    <Briefcase size={20} />
                                    <h3 className="font-bold uppercase tracking-wider text-sm">Estratégia de Receita (Clique para ver o Plano)</h3>
                                </div>
                                
                                <div className="space-y-4">
                                    <div 
                                        onClick={() => handleOpenStrategy('Mini Curso', 'Mini Curso', data.output.monetization.miniCourse.title)}
                                        className="bg-neuro-900 p-5 rounded-lg border border-neuro-700 hover:border-neuro-cyan transition-all cursor-pointer group hover:shadow-lg hover:shadow-neuro-cyan/20"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h4 className="font-bold text-white text-sm uppercase group-hover:text-neuro-cyan transition-colors">Mini Curso</h4>
                                            <ChevronRight size={16} className="text-gray-600 group-hover:text-neuro-cyan" />
                                        </div>
                                        <p className="text-neuro-cyan text-lg font-bold mb-2 font-serif leading-tight">{data.output.monetization.miniCourse.title}</p>
                                        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Alvo: {data.output.monetization.miniCourse.targetAudience}</p>
                                        <div className="text-[10px] text-neuro-cyan font-bold border border-neuro-cyan/30 inline-block px-2 py-1 rounded">VER PLANO DE EXECUÇÃO</div>
                                    </div>

                                    <div 
                                        onClick={() => handleOpenStrategy('Ebook Premium', 'Ebook Premium', data.output.monetization.ebook.title)}
                                        className="bg-neuro-900 p-5 rounded-lg border border-neuro-700 hover:border-neuro-purple transition-all cursor-pointer group hover:shadow-lg hover:shadow-neuro-purple/20"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h4 className="font-bold text-white text-sm uppercase group-hover:text-neuro-purple transition-colors">Ebook Premium</h4>
                                            <ChevronRight size={16} className="text-gray-600 group-hover:text-neuro-purple" />
                                        </div>
                                        <p className="text-white text-lg font-bold mb-3 font-serif leading-tight">{data.output.monetization.ebook.title}</p>
                                        <div className="text-[10px] text-neuro-purple font-bold border border-neuro-purple/30 inline-block px-2 py-1 rounded">VER PLANO DE EXECUÇÃO</div>
                                    </div>
                                    
                                    <div 
                                        onClick={() => handleOpenStrategy('Produtos Digitais', 'Produtos Digitais', data.output.monetization.digitalProducts.join(', '))}
                                        className="bg-neuro-900 p-5 rounded-lg border border-neuro-700 hover:border-neuro-accent transition-all cursor-pointer group"
                                    >
                                         <div className="flex justify-between items-center mb-3">
                                            <h4 className="font-bold text-white text-sm uppercase flex items-center gap-2">
                                                <TrendingUp size={14} className="text-neuro-accent"/> Produtos Digitais
                                            </h4>
                                            <ChevronRight size={16} className="text-gray-600 group-hover:text-white" />
                                         </div>
                                         <ul className="text-xs text-gray-400 space-y-2 mb-3">
                                             {data.output.monetization.digitalProducts.slice(0,3).map((prod, i) => (
                                                 <li key={i} className="flex items-center gap-2">
                                                     <span className="w-1.5 h-1.5 bg-neuro-cyan rounded-full"/> {prod}
                                                 </li>
                                             ))}
                                         </ul>
                                         <div className="text-[10px] text-neuro-accent font-bold border border-neuro-accent/30 inline-block px-2 py-1 rounded">VER PLANO DE EXECUÇÃO</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );

        case 'blog':
            return (
                <div className="space-y-8 animate-fadeIn max-w-5xl mx-auto">
                    <SectionTitle>SEO & Conteúdo WordPress (1500+ Palavras)</SectionTitle>
                    <div className="grid grid-cols-1 gap-12">
                        {data.output.blogStrategy?.map((post, idx) => (
                            <div key={idx} className="bg-neuro-800 border border-neuro-700 rounded-xl overflow-hidden hover:shadow-[0_0_40px_rgba(255,215,0,0.1)] transition-all flex flex-col group">
                                <div className="bg-neuro-900 p-8 border-b border-neuro-700 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-neuro-cyan/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    <div className="flex justify-between items-start mb-4 relative z-10">
                                        <h3 className="text-3xl font-bold text-white leading-tight font-serif">{post.title}</h3>
                                        <Badge color="emerald">SEO PREMIUM</Badge>
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-2 mb-6 relative z-10">
                                        {post.keywords.slice(0, 5).map((k, i) => (
                                            <span key={i} className="text-xs bg-neuro-cyan/10 text-neuro-cyan px-2 py-1 rounded border border-neuro-cyan/20 font-bold tracking-wide">
                                                #{k}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="text-xs text-gray-500 font-mono truncate mb-6 relative z-10">
                                        URL Slug: <span className="text-neuro-cyan">/{post.slug}</span>
                                    </div>

                                    <button 
                                        onClick={() => downloadWordPressXML(post)}
                                        className="w-full bg-[#21759b] hover:bg-[#135e96] text-white py-4 rounded-lg font-bold text-sm flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-[#21759b]/30 mb-2"
                                    >
                                        <FileCode size={20} />
                                        BAIXAR ARQUIVO DE IMPORTAÇÃO WORDPRESS (.XML)
                                    </button>
                                </div>

                                <div className="p-8 flex-1 space-y-8 bg-neuro-800">
                                    <div className="p-6 bg-neuro-900 rounded-xl border border-neuro-700/50">
                                        <span className="font-bold text-neuro-purple block mb-2 text-xs uppercase tracking-widest">Meta Description</span>
                                        <p className="text-gray-300 text-sm leading-relaxed">{post.metaDescription}</p>
                                    </div>
                                    
                                    <BlogAudioPlayer contentHtml={post.contentHtml} />

                                    <div className="bg-neuro-900 p-6 rounded-xl border border-neuro-700/50">
                                        <span className="font-bold text-neuro-cyan text-xs uppercase block mb-3 tracking-widest">Prompt de Imagem (Midjourney/DALL-E)</span>
                                        <p className="text-xs text-gray-400 italic font-mono bg-black p-4 rounded border border-neuro-800">{post.imagePrompt}</p>
                                    </div>
                                </div>
                                
                                <div className="p-6 bg-neuro-900 border-t border-neuro-700">
                                    <button 
                                        onClick={() => copyToClipboard(`<h1>${post.title}</h1>\n${post.contentHtml}`, idx)}
                                        className={`w-full py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all hover:scale-[1.01] shadow-lg uppercase tracking-wider ${
                                            copiedIndex === idx 
                                            ? 'bg-green-500 text-white' 
                                            : 'bg-neuro-cyan hover:bg-yellow-400 text-neuro-900'
                                        }`}
                                    >
                                        {copiedIndex === idx ? (
                                            <>Copiado!</>
                                        ) : (
                                            <><Copy size={18} /> Copiar HTML (Gutenberg)</>
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );

      default: return null;
    }
  };

  if (!hasKey) {
      return (
        <div className="min-h-screen bg-[#000000] flex items-center justify-center p-4">
            <div className="bg-neuro-800 border border-neuro-700 rounded-2xl p-10 max-w-md text-center shadow-[0_0_50px_rgba(255,215,0,0.1)]">
                <KeyRound className="w-16 h-16 text-neuro-cyan mx-auto mb-6" />
                <h1 className="text-3xl font-bold text-white mb-4 font-serif">Acesso Premium</h1>
                <p className="text-gray-400 mb-8 leading-relaxed">
                    Para ativar a NeuroLeitura X e seus recursos de análise avançada, é necessário conectar uma Chave API válida.
                </p>
                <div className="space-y-4">
                    <button 
                        onClick={handleSelectKey}
                        className="w-full bg-neuro-cyan hover:bg-yellow-400 text-neuro-900 font-bold py-4 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(255,215,0,0.3)] hover:shadow-[0_0_30px_rgba(255,215,0,0.5)] uppercase tracking-wider"
                    >
                        Conectar Chave API
                    </button>
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="block text-xs text-neuro-purple hover:text-neuro-cyan underline transition-colors">
                        Informações sobre faturamento
                    </a>
                </div>
            </div>
        </div>
      )
  }

  return (
    <div className="min-h-screen bg-[#000000] text-gray-100 font-sans selection:bg-neuro-cyan selection:text-black">
      {/* Strategy Modal */}
      <StrategyModal 
         isOpen={isStrategyModalOpen} 
         onClose={() => setStrategyModalOpen(false)}
         strategy={selectedStrategy}
         isLoading={isStrategyLoading}
         typeLabel={strategyTypeLabel}
      />

      {/* Checklist Expander Modal */}
      <ChecklistExpander 
         isOpen={isChecklistModalOpen}
         onClose={() => setChecklistModalOpen(false)}
         data={checklistExpansion}
         isLoading={isChecklistLoading}
      />

      {/* Day Deep Dive Modal */}
      <ActionDayModal 
         isOpen={isDayModalOpen}
         onClose={() => setDayModalOpen(false)}
         data={dayDeepDive}
         isLoading={isDayLoading}
      />

      {/* Header */}
      <header className="border-b border-neuro-700 bg-neuro-900/90 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrainCircuit className="text-neuro-cyan w-8 h-8" />
            <h1 className="text-2xl font-bold tracking-tighter text-white font-serif">
              NEUROLEITURA <span className="text-neuro-cyan font-light">X</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
              {state === AppState.COMPLETE && data && (
                <button
                    onClick={() => generateFullReportPDF(data)}
                    className="bg-neuro-800 hover:bg-neuro-700 text-white px-4 py-2 rounded-lg text-xs font-bold border border-neuro-cyan/50 transition-all flex items-center gap-2"
                >
                    <FileDown size={14} className="text-neuro-cyan" />
                    BAIXAR RELATÓRIO PDF
                </button>
              )}
              {state !== AppState.IDLE && (
                <button 
                  onClick={handleReset}
                  className="bg-neuro-cyan hover:bg-yellow-400 text-neuro-900 px-4 py-2 rounded-lg text-xs font-bold border border-neuro-cyan transition-all shadow-[0_0_15px_rgba(255,215,0,0.3)] flex items-center gap-2"
                >
                  <RefreshCw size={14} />
                  NOVA ANÁLISE
                </button>
              )}
              <button onClick={handleSelectKey} className="text-xs text-gray-500 hover:text-neuro-cyan transition-colors flex items-center gap-1 font-mono uppercase">
                  <KeyRound size={12} />
                  API KEY
              </button>
          </div>
        </div>
      </header>

      {/* Hero / Input */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        {state === AppState.IDLE && (
          <div className="text-center py-24 animate-fade-in-up">
            <h2 className="text-5xl md:text-7xl font-bold mb-8 text-white font-serif tracking-tight">
              Decodifique o Conhecimento <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-neuro-cyan via-yellow-200 to-neuro-cyan animate-shine">
                Nível Ouro.
              </span>
            </h2>
            <div className="flex flex-wrap justify-center gap-4 text-gray-400 mb-12 max-w-3xl mx-auto text-sm font-mono uppercase tracking-widest">
                <span className="flex items-center gap-2 bg-neuro-800 px-4 py-2 rounded-full border border-neuro-700 hover:border-neuro-cyan transition-colors"><BookOpen size={14}/> LIVROS</span>
                <span className="flex items-center gap-2 bg-neuro-800 px-4 py-2 rounded-full border border-neuro-700 hover:border-neuro-cyan transition-colors"><Youtube size={14}/> YOUTUBE</span>
                <span className="flex items-center gap-2 bg-neuro-800 px-4 py-2 rounded-full border border-neuro-700 hover:border-neuro-cyan transition-colors"><Link size={14}/> BLOGS/ARTIGOS</span>
                <span className="flex items-center gap-2 bg-neuro-800 px-4 py-2 rounded-full border border-neuro-700 hover:border-neuro-cyan transition-colors"><FileText size={14}/> PDF (URL)</span>
            </div>
          </div>
        )}

        <div className={`transition-all duration-700 ease-in-out ${state === AppState.IDLE ? 'max-w-3xl mx-auto' : 'mb-12'}`}>
            <form onSubmit={handleAnalyze} className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-neuro-cyan via-white to-neuro-cyan rounded-2xl opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200 animate-tilt blur-md"></div>
                <div className="relative flex bg-neuro-900 rounded-xl overflow-hidden p-2 border border-neuro-700 shadow-2xl">
                    <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Cole um link ou digite o nome da obra..."
                        className="flex-1 bg-transparent text-white px-6 py-4 text-xl outline-none placeholder-gray-600 font-serif"
                        disabled={state === AppState.SCANNING || state === AppState.ANALYZING}
                        autoFocus
                    />
                    <button 
                        type="submit"
                        disabled={state === AppState.SCANNING || state === AppState.ANALYZING}
                        className="bg-neuro-cyan hover:bg-yellow-400 text-neuro-900 px-10 py-4 font-bold transition-all flex items-center gap-3 rounded-lg uppercase tracking-widest shadow-lg hover:shadow-[0_0_20px_rgba(255,215,0,0.5)]"
                    >
                        {state === AppState.SCANNING || state === AppState.ANALYZING ? (
                            <Activity className="animate-spin" />
                        ) : (
                            <Search size={20} />
                        )}
                        <span className="hidden sm:inline">PROCESSAR</span>
                    </button>
                </div>
            </form>
        </div>

        {/* Loading States */}
        {state === AppState.SCANNING && (
            <div className="text-center py-20 space-y-6">
                <div className="inline-block relative">
                    <div className="w-20 h-20 border-4 border-neuro-cyan border-t-transparent rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="text-neuro-purple animate-pulse" size={24} />
                    </div>
                </div>
                <p className="text-neuro-cyan font-mono animate-pulse uppercase tracking-widest text-sm">Rastreando Redes Neurais...</p>
            </div>
        )}

        {state === AppState.ANALYZING && (
             <div className="text-center py-20 space-y-6">
                <div className="w-full max-w-md mx-auto bg-neuro-800 rounded-full h-1 overflow-hidden border border-neuro-700">
                    <div className="h-full bg-neuro-cyan animate-[loading_2s_ease-in-out_infinite] w-1/3 shadow-[0_0_10px_rgba(255,215,0,0.8)]"></div>
                </div>
                <p className="text-neuro-purple font-mono animate-pulse uppercase tracking-widest text-sm">Decodificando Estruturas Lógicas...</p>
             </div>
        )}

        {state === AppState.ERROR && (
             <div className="text-center py-12 bg-red-900/10 border border-red-900 rounded-2xl max-w-2xl mx-auto">
                 <p className="text-red-500 font-bold mb-4 text-xl font-serif">Falha no Processamento Neural</p>
                 <div className="text-sm text-gray-400 mb-8 font-mono">
                     Verifique a validade do Link ou da Chave API. <br/>
                     Modelos avançados requerem conta com faturamento.
                 </div>
                 <button onClick={handleReset} className="bg-neuro-800 hover:bg-neuro-700 px-8 py-3 rounded-lg text-white border border-neuro-700 font-bold uppercase tracking-wider transition-all">Reiniciar Sistema</button>
             </div>
        )}

        {/* Results Dashboard */}
        {state === AppState.COMPLETE && data && (
            <div className="animate-fade-in-up">
                {/* Book Header */}
                <div className="mb-12 flex flex-col md:flex-row items-end gap-8 border-b border-neuro-700 pb-10">
                    <div className="flex-1">
                        <div className="flex items-center gap-3 text-neuro-cyan mb-4">
                             <Sparkles size={18} />
                             <span className="text-xs font-bold tracking-[0.2em] uppercase">Análise Premium</span>
                             {data.inputType && <Badge color="cyan">{data.inputType.toUpperCase()}</Badge>}
                        </div>
                        <h2 className="text-4xl md:text-6xl font-bold text-white mb-4 leading-none font-serif">{data.title}</h2>
                        <p className="text-2xl text-gray-400 font-light italic">por <span className="text-neuro-purple">{data.author}</span></p>
                    </div>
                    <div className="flex gap-3 flex-wrap justify-center md:justify-end">
                        {[
                            { id: 'analysis', label: 'Análise Neural', icon: BrainCircuit },
                            { id: 'business', label: 'Negócios & Vendas', icon: Briefcase },
                            { id: 'blog', label: 'SEO & Conteúdo', icon: Globe },
                            { id: 'deep', label: 'Mastery', icon: BookOpen },
                            { id: 'practice', label: 'Prática', icon: Zap },
                            { id: 'plan', label: 'Plano 7 Dias', icon: Target },
                            { id: 'audio', label: 'Podcast', icon: Mic2 },
                            { id: 'presentation', label: 'Slides', icon: MonitorPlay },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`px-5 py-3 rounded-lg flex items-center gap-2 text-xs font-bold transition-all uppercase tracking-wider ${
                                    activeTab === tab.id 
                                    ? 'bg-neuro-cyan text-neuro-900 shadow-[0_0_20px_rgba(255,215,0,0.4)] scale-105' 
                                    : 'bg-neuro-800 text-gray-400 hover:bg-neuro-700 hover:text-white border border-neuro-700'
                                }`}
                            >
                                <tab.icon size={16} />
                                <span className="hidden md:inline">{tab.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {renderContent()}
            </div>
        )}
      </main>

      <footer className="max-w-7xl mx-auto px-4 py-12 text-center text-gray-700 text-xs border-t border-neuro-800 mt-24 font-mono uppercase tracking-widest">
        <p>NeuroLeitura X &copy; {new Date().getFullYear()} - Sistema de Inteligência de Conteúdo Premium</p>
      </footer>
    </div>
  );
}