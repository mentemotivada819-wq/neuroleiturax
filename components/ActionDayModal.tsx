
import React from 'react';
import { DayDeepDive } from '../types';
import { X, Calendar, ClipboardList, Mic2, Download, Table, Image as ImageIcon, ChevronRight } from 'lucide-react';
import { TextAudioButton } from './TextAudioButton';
import { jsPDF } from "jspdf";

interface ActionDayModalProps {
    data: DayDeepDive | null;
    isOpen: boolean;
    onClose: () => void;
    isLoading: boolean;
}

export const ActionDayModal: React.FC<ActionDayModalProps> = ({ data, isOpen, onClose, isLoading }) => {
    if (!isOpen) return null;

    const handleDownloadDayPDF = () => {
        if (!data) return;
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        let cursor = 20;

        // Header
        doc.setFillColor(0, 0, 0);
        doc.rect(0, 0, pageWidth, 30, "F");
        doc.setTextColor(255, 215, 0); // Gold
        doc.setFontSize(22);
        doc.setFont("times", "bold");
        doc.text(`DIA ${data.day}: GUIA DE EXECUÇÃO`, 15, 20);
        
        cursor += 25;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(`FOCO: ${data.focus.toUpperCase()}`, 15, cursor);
        cursor += 15;

        // Steps
        doc.setFontSize(16);
        doc.text("Roteiro Passo a Passo", 15, cursor);
        doc.setDrawColor(200, 200, 200);
        doc.line(15, cursor + 2, pageWidth - 15, cursor + 2);
        cursor += 10;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);

        data.visualSteps.forEach(step => {
            doc.setFont("helvetica", "bold");
            doc.text(`[${step.time}]`, 15, cursor);
            doc.setFont("helvetica", "normal");
            
            const instruction = doc.splitTextToSize(step.instruction, pageWidth - 50);
            doc.text(instruction, 40, cursor);
            cursor += (instruction.length * 5) + 5;
            
            // Visual Cue Hint
            doc.setTextColor(100, 100, 100);
            doc.setFontSize(9);
            const cue = doc.splitTextToSize(`Visual: ${step.visualCue}`, pageWidth - 50);
            doc.text(cue, 40, cursor);
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(11);
            
            cursor += (cue.length * 5) + 10;
            if (cursor > 270) { doc.addPage(); cursor = 20; }
        });

        // Resources / Tables
        cursor += 10;
        if (cursor > 250) { doc.addPage(); cursor = 20; }
        
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("Recursos & Planilhas", 15, cursor);
        doc.line(15, cursor + 2, pageWidth - 15, cursor + 2);
        cursor += 15;

        data.resources.forEach(res => {
            doc.setFontSize(12);
            doc.text(res.title, 15, cursor);
            cursor += 8;
            
            // Draw Headers
            doc.setFontSize(10);
            doc.setFillColor(230, 230, 230);
            doc.rect(15, cursor - 5, pageWidth - 30, 8, "F");
            
            let colX = 20;
            const colWidth = (pageWidth - 40) / res.headers.length;
            
            res.headers.forEach(h => {
                doc.text(h, colX, cursor);
                colX += colWidth;
            });
            cursor += 8;
            
            // Draw Rows
            doc.setFont("helvetica", "normal");
            res.rows.forEach(row => {
                colX = 20;
                row.forEach(cell => {
                    const cellText = doc.splitTextToSize(cell, colWidth - 5);
                    doc.text(cellText, colX, cursor);
                    colX += colWidth;
                });
                cursor += 10;
            });
            cursor += 15;
            if (cursor > 270) { doc.addPage(); cursor = 20; }
        });

        doc.save(`NeuroLeitura_Dia${data.day}_${data.focus.replace(/\s+/g, '_')}.pdf`);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={onClose}></div>
            
            <div className="relative bg-neuro-900 border-2 border-neuro-cyan rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-[0_0_60px_rgba(255,215,0,0.15)] flex flex-col animate-fadeIn">
                
                {/* Header */}
                <div className="p-8 border-b border-neuro-700 bg-gradient-to-r from-neuro-900 via-neuro-800 to-neuro-900 flex items-center justify-between sticky top-0 z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-neuro-cyan rounded-xl flex items-center justify-center shadow-lg transform rotate-3 border-2 border-white/20">
                            <span className="text-3xl font-bold text-neuro-900 font-serif">{data?.day || '#'}</span>
                        </div>
                        <div>
                            <span className="text-neuro-purple font-bold text-xs uppercase tracking-widest block mb-1">Guia de Execução Diária</span>
                            <h2 className="text-2xl font-bold text-white font-serif leading-tight">
                                {data?.focus || 'Carregando...'}
                            </h2>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {data && (
                            <button onClick={handleDownloadDayPDF} className="bg-neuro-800 hover:bg-neuro-700 text-white px-4 py-2 rounded-lg border border-neuro-700 flex items-center gap-2 text-xs font-bold transition-all hover:border-neuro-cyan">
                                <Download size={16} /> <span className="hidden sm:inline">BAIXAR PDF DO DIA</span>
                            </button>
                        )}
                        <button onClick={onClose} className="p-2 hover:bg-neuro-700 rounded-full transition-colors bg-neuro-900 border border-neuro-700">
                            <X className="text-gray-400" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto bg-neuro-900 p-8 custom-scrollbar">
                    {isLoading ? (
                         <div className="h-64 flex flex-col items-center justify-center gap-4">
                            <div className="w-20 h-20 border-4 border-neuro-cyan border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-neuro-cyan animate-pulse font-mono uppercase text-sm">Decodificando Tarefas...</p>
                        </div>
                    ) : data ? (
                        <div className="space-y-10">
                            
                            {/* Narrative Script / Intro */}
                            <div className="bg-neuro-800 border-l-4 border-neuro-cyan p-6 rounded-r-xl shadow-lg">
                                <div className="flex items-center gap-2 mb-4">
                                    <Mic2 className="text-neuro-cyan" size={20} />
                                    <h3 className="text-lg font-bold text-white uppercase tracking-wider">Briefing do Dia</h3>
                                </div>
                                <p className="text-gray-300 italic mb-4 leading-relaxed font-serif text-lg">
                                    "{data.narrativeScript}"
                                </p>
                                <div className="flex justify-end">
                                    <TextAudioButton text={data.narrativeScript} label="Ouvir Briefing" className="!bg-neuro-cyan !text-neuro-900 !font-bold hover:!bg-yellow-400" />
                                </div>
                            </div>

                            {/* Step by Step Visual Guide */}
                            <div>
                                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                                    <ImageIcon className="text-neuro-purple" />
                                    Passo a Passo Visual
                                </h3>
                                <div className="space-y-6 relative">
                                    {/* Vertical Line */}
                                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-neuro-700/50"></div>

                                    {data.visualSteps.map((step, idx) => (
                                        <div key={idx} className="relative pl-20 group">
                                            {/* Time Bubble */}
                                            <div className="absolute left-0 top-0 w-16 h-16 bg-neuro-900 border-2 border-neuro-700 rounded-full flex items-center justify-center text-xs font-bold text-neuro-cyan z-10 group-hover:border-neuro-cyan transition-colors shadow-lg">
                                                {step.time}
                                            </div>

                                            <div className="bg-neuro-800 p-6 rounded-xl border border-neuro-700 group-hover:border-neuro-purple transition-all">
                                                <h4 className="text-white font-bold mb-2">{step.instruction}</h4>
                                                
                                                <div className="mt-4 bg-black/40 p-4 rounded-lg border border-neuro-700/50 flex gap-4 items-start">
                                                    <div className="bg-neuro-900 p-2 rounded shrink-0">
                                                        <ImageIcon size={20} className="text-gray-500" />
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] text-neuro-purple uppercase font-bold tracking-wider block mb-1">Guia Visual</span>
                                                        <p className="text-gray-400 text-sm italic">{step.visualCue}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Spreadsheets / Resources */}
                            <div>
                                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                                    <Table className="text-neuro-accent" />
                                    Planilhas & Recursos Profissionais
                                </h3>
                                <div className="grid gap-6">
                                    {data.resources.map((res, i) => (
                                        <div key={i} className="bg-neuro-800 rounded-xl border border-neuro-700 overflow-hidden shadow-xl">
                                            <div className="bg-neuro-700/30 p-4 flex justify-between items-center border-b border-neuro-700">
                                                <h4 className="font-bold text-neuro-cyan flex items-center gap-2">
                                                    <ClipboardList size={16} /> {res.title}
                                                </h4>
                                                <button 
                                                    className="text-xs text-gray-400 hover:text-white flex items-center gap-1"
                                                    onClick={() => {
                                                        const csv = [res.headers.join(','), ...res.rows.map(r => r.join(','))].join('\n');
                                                        navigator.clipboard.writeText(csv);
                                                        alert("Estrutura CSV copiada!");
                                                    }}
                                                >
                                                    <Download size={12} /> Copiar CSV
                                                </button>
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="bg-neuro-900 text-gray-400 uppercase font-mono text-xs">
                                                        <tr>
                                                            {res.headers.map((h, idx) => (
                                                                <th key={idx} className="px-6 py-3 border-r border-neuro-700 last:border-0">{h}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody className="text-gray-300">
                                                        {res.rows.map((row, rIdx) => (
                                                            <tr key={rIdx} className="border-b border-neuro-700 hover:bg-neuro-700/50 transition-colors">
                                                                {row.map((cell, cIdx) => (
                                                                    <td key={cIdx} className="px-6 py-4 border-r border-neuro-700/50 last:border-0">{cell}</td>
                                                                ))}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                        </div>
                    ) : (
                        <div className="text-center text-red-400">Falha ao carregar detalhes.</div>
                    )}
                </div>
            </div>
        </div>
    );
};
