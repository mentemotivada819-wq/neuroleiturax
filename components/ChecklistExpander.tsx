
import React, { useState } from 'react';
import { ChecklistExpansion } from '../types';
import { X, CheckSquare, Zap, Video, Download, FileText, ChevronRight, Copy, Check } from 'lucide-react';
import { TextAudioButton } from './TextAudioButton';
import { jsPDF } from "jspdf";

interface ChecklistExpanderProps {
    data: ChecklistExpansion | null;
    isOpen: boolean;
    onClose: () => void;
    isLoading: boolean;
}

export const ChecklistExpander: React.FC<ChecklistExpanderProps> = ({ data, isOpen, onClose, isLoading }) => {
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

    if (!isOpen) return null;

    const handleDownloadPDF = () => {
        if (!data) return;
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        let cursor = 20;

        doc.setFillColor(0,0,0);
        doc.rect(0,0,pageWidth, 20, "F");
        doc.setTextColor(255, 215, 0);
        doc.setFontSize(14);
        doc.text("NeuroLeitura X - Expansão Prática", 15, 13);

        cursor += 20;
        doc.setTextColor(0,0,0);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("Ponto Central:", 15, cursor);
        cursor += 8;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);
        
        const pointLines = doc.splitTextToSize(data.originalPoint, pageWidth - 30);
        doc.text(pointLines, 15, cursor);
        cursor += (pointLines.length * 6) + 10;

        doc.setFont("helvetica", "bold");
        doc.text("Variações de Aplicação:", 15, cursor);
        cursor += 8;
        doc.setFont("helvetica", "normal");
        
        data.practicalVariations.forEach((variation) => {
             doc.setFont("helvetica", "bold");
             doc.text(`• ${variation.scenario}:`, 15, cursor);
             cursor += 6;
             doc.setFont("helvetica", "normal");
             const lines = doc.splitTextToSize(variation.application, pageWidth - 30);
             doc.text(lines, 20, cursor);
             cursor += (lines.length * 6) + 4;
             
             if(cursor > 270) { doc.addPage(); cursor = 20; }
        });

        cursor += 10;
        doc.setDrawColor(200, 200, 200);
        doc.line(15, cursor, pageWidth-15, cursor);
        cursor += 15;

        if(cursor > 250) { doc.addPage(); cursor = 20; }
        
        doc.setFont("helvetica", "bold");
        doc.text("Roteiro de Vídeo Curto (Shorts/Reels):", 15, cursor);
        cursor += 8;
        
        doc.setFontSize(10);
        const script = `
        GANCHO: ${data.shortVideoScript.hook}
        
        CORPO: ${data.shortVideoScript.body}
        
        CTA: ${data.shortVideoScript.cta}
        
        VISUAL: ${data.shortVideoScript.visualSuggestion}
        `;
        const scriptLines = doc.splitTextToSize(script, pageWidth - 30);
        doc.text(scriptLines, 15, cursor);

        doc.save("NeuroLeitura_Checklist_Expansao.pdf");
    };

    const handleCopyVariation = (text: string, index: number) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" onClick={onClose}></div>
            
            <div className="relative bg-neuro-900 border border-neuro-cyan rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-[0_0_50px_rgba(255,215,0,0.2)] flex flex-col animate-fadeIn">
                
                {/* Header */}
                <div className="p-6 border-b border-neuro-700 bg-neuro-800 flex items-center justify-between sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                        <CheckSquare className="text-neuro-cyan" size={24} />
                        <div>
                            <h2 className="text-lg font-bold text-white font-serif tracking-wide uppercase">
                                Expansão Prática Infinita
                            </h2>
                            <p className="text-xs text-neuro-cyan">Aprofundamento & Criação de Conteúdo</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-neuro-700 rounded-full transition-colors">
                        <X className="text-gray-400" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-neuro-900">
                    {isLoading ? (
                        <div className="h-64 flex flex-col items-center justify-center gap-4">
                            <div className="w-12 h-12 border-4 border-neuro-cyan border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-neuro-cyan animate-pulse font-mono uppercase text-sm">Gerando Variações e Roteiros...</p>
                        </div>
                    ) : data ? (
                        <div className="space-y-8">
                             {/* Original Point */}
                             <div className="bg-neuro-800 p-6 rounded-xl border border-neuro-700/50">
                                 <span className="text-neuro-purple font-bold text-xs uppercase mb-2 block">Ponto Central</span>
                                 <h3 className="text-xl text-white font-serif leading-relaxed mb-4">"{data.originalPoint}"</h3>
                                 <div className="flex gap-2">
                                     <TextAudioButton text={data.originalPoint} label="Ouvir" />
                                     <button onClick={handleDownloadPDF} className="flex items-center gap-2 px-3 py-1 bg-neuro-cyan hover:bg-yellow-400 text-neuro-900 rounded text-xs font-bold transition-colors">
                                         <Download size={12} /> Baixar PDF
                                     </button>
                                 </div>
                             </div>

                             {/* Variations */}
                             <div>
                                 <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                                     <Zap size={18} className="text-neuro-cyan" />
                                     Variações de Aplicação
                                 </h4>
                                 <div className="grid gap-3">
                                     {data.practicalVariations.map((v, i) => (
                                         <div key={i} className="bg-neuro-900 border border-neuro-700 rounded-lg p-4 hover:border-neuro-cyan/50 transition-all group">
                                             <div className="flex justify-between items-start mb-2">
                                                 <span className="text-neuro-cyan font-bold text-sm uppercase">{v.scenario}</span>
                                                 <div className="flex items-center gap-2">
                                                     <button 
                                                        onClick={() => handleCopyVariation(v.application, i)}
                                                        className="p-1 text-gray-500 hover:text-neuro-cyan transition-colors"
                                                        title="Copiar Aplicação"
                                                     >
                                                         {copiedIndex === i ? (
                                                             <Check size={16} className="text-green-500" />
                                                         ) : (
                                                             <Copy size={16} />
                                                         )}
                                                     </button>
                                                     <TextAudioButton text={`${v.scenario}. ${v.application}`} />
                                                 </div>
                                             </div>
                                             <p className="text-gray-300 text-sm">{v.application}</p>
                                         </div>
                                     ))}
                                 </div>
                             </div>

                             {/* Short Video Script */}
                             <div className="bg-gradient-to-br from-neuro-800 to-neuro-900 border border-neuro-cyan/30 rounded-xl p-6 relative overflow-hidden">
                                 <div className="absolute top-0 right-0 w-32 h-32 bg-neuro-cyan/10 rounded-full blur-3xl"></div>
                                 <h4 className="text-white font-bold mb-6 flex items-center gap-2 relative z-10">
                                     <Video size={18} className="text-red-500" />
                                     Roteiro Viral (Shorts/Reels)
                                 </h4>
                                 
                                 <div className="space-y-4 relative z-10">
                                     <div className="grid grid-cols-[80px_1fr] gap-4">
                                         <div className="text-right text-xs font-bold text-neuro-cyan uppercase py-2">Gancho (3s)</div>
                                         <div className="bg-neuro-900 p-3 rounded border border-neuro-700 text-white text-sm font-medium">
                                             {data.shortVideoScript.hook}
                                         </div>
                                     </div>
                                     <div className="grid grid-cols-[80px_1fr] gap-4">
                                         <div className="text-right text-xs font-bold text-gray-400 uppercase py-2">Corpo</div>
                                         <div className="bg-neuro-900 p-3 rounded border border-neuro-700 text-gray-300 text-sm">
                                             {data.shortVideoScript.body}
                                         </div>
                                     </div>
                                     <div className="grid grid-cols-[80px_1fr] gap-4">
                                         <div className="text-right text-xs font-bold text-neuro-purple uppercase py-2">CTA</div>
                                         <div className="bg-neuro-900 p-3 rounded border border-neuro-700 text-white text-sm font-bold">
                                             {data.shortVideoScript.cta}
                                         </div>
                                     </div>
                                     <div className="grid grid-cols-[80px_1fr] gap-4">
                                         <div className="text-right text-xs font-bold text-gray-500 uppercase py-2">Visual</div>
                                         <div className="bg-neuro-900 p-3 rounded border border-neuro-700 text-gray-400 text-xs italic">
                                             Sugestão: {data.shortVideoScript.visualSuggestion}
                                         </div>
                                     </div>
                                     
                                     <div className="flex justify-end pt-2">
                                         <TextAudioButton text={`Roteiro de vídeo. Gancho: ${data.shortVideoScript.hook}. Corpo: ${data.shortVideoScript.body}. Chamada para ação: ${data.shortVideoScript.cta}`} label="Narrar Roteiro" />
                                     </div>
                                 </div>
                             </div>
                        </div>
                    ) : (
                        <div className="text-center text-red-400">Falha ao expandir o item.</div>
                    )}
                </div>
            </div>
        </div>
    );
};
