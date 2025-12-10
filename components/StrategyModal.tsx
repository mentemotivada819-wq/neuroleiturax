
import React from 'react';
import { DetailedStrategy } from '../types';
import { X, Target, DollarSign, Users, Briefcase, Megaphone, CheckCircle2, ChevronRight, Zap } from 'lucide-react';
import { TextAudioButton } from './TextAudioButton';

interface StrategyModalProps {
    strategy: DetailedStrategy | null;
    isOpen: boolean;
    onClose: () => void;
    isLoading: boolean;
    typeLabel: string;
}

export const StrategyModal: React.FC<StrategyModalProps> = ({ strategy, isOpen, onClose, isLoading, typeLabel }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" onClick={onClose}></div>
            
            <div className="relative bg-neuro-900 border border-neuro-cyan rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-[0_0_50px_rgba(255,215,0,0.2)] flex flex-col animate-fadeIn">
                
                {/* Header */}
                <div className="p-6 border-b border-neuro-700 bg-neuro-800 flex items-center justify-between sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                        <Briefcase className="text-neuro-cyan" size={24} />
                        <div>
                            <h2 className="text-xl font-bold text-white font-serif tracking-wide uppercase">
                                Plano Mestre: {typeLabel}
                            </h2>
                            <p className="text-xs text-neuro-cyan">Estratégia Consolidada de Execução</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-neuro-700 rounded-full transition-colors">
                        <X className="text-gray-400" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar bg-neuro-900">
                    {isLoading ? (
                        <div className="h-64 flex flex-col items-center justify-center gap-4">
                            <div className="w-16 h-16 border-4 border-neuro-cyan border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-neuro-cyan animate-pulse font-mono uppercase text-sm">Arquitetando Estratégia de Vendas...</p>
                        </div>
                    ) : strategy ? (
                        <div className="space-y-8">
                            {/* Hero Section */}
                            <div className="bg-gradient-to-br from-neuro-800 to-neuro-900 border border-neuro-700 rounded-xl p-8 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-neuro-cyan/10 rounded-full blur-3xl"></div>
                                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 font-serif">{strategy.strategyTitle}</h1>
                                <div className="flex items-center gap-2 mb-6">
                                    <Target className="text-neuro-purple" size={16}/>
                                    <span className="text-gray-300 text-sm">{strategy.objective}</span>
                                    <TextAudioButton text={`Estratégia: ${strategy.strategyTitle}. Objetivo: ${strategy.objective}. Proposta de Valor: ${strategy.uniqueValueProposition}`} />
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                                    <div className="bg-neuro-900/50 p-4 rounded-lg border border-neuro-700/50">
                                        <div className="flex items-center gap-2 text-neuro-cyan mb-1">
                                            <DollarSign size={16} />
                                            <span className="text-xs font-bold uppercase">Preço Sugerido</span>
                                        </div>
                                        <p className="font-mono text-white">{strategy.pricingModel}</p>
                                    </div>
                                    <div className="bg-neuro-900/50 p-4 rounded-lg border border-neuro-700/50 md:col-span-2">
                                        <div className="flex items-center gap-2 text-neuro-purple mb-1">
                                            <Users size={16} />
                                            <span className="text-xs font-bold uppercase">Avatar (Público-Alvo)</span>
                                        </div>
                                        <p className="text-sm text-gray-300 leading-snug">{strategy.targetAvatar}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Funnel & Hooks */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-neuro-800 rounded-xl p-6 border border-neuro-700">
                                    <h3 className="text-white font-bold mb-4 flex items-center gap-2 border-b border-neuro-700 pb-2">
                                        <CheckCircle2 className="text-neuro-cyan" size={18} /> Funil de Vendas
                                        <TextAudioButton text={`Etapas do Funil de Vendas: ${strategy.salesFunnel.join('. ')}`} />
                                    </h3>
                                    <ul className="space-y-3">
                                        {strategy.salesFunnel.map((step, i) => (
                                            <li key={i} className="flex items-center gap-3 text-sm text-gray-300">
                                                <span className="w-6 h-6 rounded-full bg-neuro-900 border border-neuro-cyan text-neuro-cyan flex items-center justify-center text-xs font-bold shrink-0">{i+1}</span>
                                                {step}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="bg-neuro-800 rounded-xl p-6 border border-neuro-700">
                                    <h3 className="text-white font-bold mb-4 flex items-center gap-2 border-b border-neuro-700 pb-2">
                                        <Megaphone className="text-neuro-accent" size={18} /> Ganchos de Marketing
                                        <TextAudioButton text={`Ganchos de Marketing: ${strategy.marketingHooks.join('. ')}`} />
                                    </h3>
                                    <ul className="space-y-3">
                                        {strategy.marketingHooks.map((hook, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm text-gray-300 italic bg-neuro-900 p-2 rounded border border-neuro-700/30">
                                                <Zap size={14} className="text-yellow-500 mt-1 shrink-0" />
                                                "{hook}"
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {/* Execution Plan (Passo a Passo) */}
                            <div>
                                <h3 className="text-2xl font-bold text-white mb-6 font-serif flex items-center gap-3">
                                    Plano de Execução Consolidado
                                </h3>
                                <div className="space-y-6">
                                    {strategy.executionPlan.map((phase, i) => (
                                        <div key={i} className="bg-neuro-800 border-l-4 border-neuro-cyan p-6 rounded-r-xl shadow-lg relative">
                                            <div className="flex items-center justify-between mb-4">
                                                <h4 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
                                                    <span className="text-neuro-cyan">Fase {i+1}:</span> {phase.phase}
                                                </h4>
                                                <TextAudioButton text={`Fase ${i+1}: ${phase.phase}. Passos: ${phase.steps.join('. ')}`} />
                                            </div>
                                            <div className="grid grid-cols-1 gap-3">
                                                {phase.steps.map((step, j) => (
                                                    <div key={j} className="flex items-start gap-3 p-3 bg-neuro-900 rounded border border-neuro-700/50 hover:border-neuro-cyan/30 transition-colors">
                                                        <ChevronRight className="text-neuro-cyan mt-0.5 shrink-0" size={16} />
                                                        <span className="text-gray-300 text-sm leading-relaxed">{step}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                        </div>
                    ) : (
                        <div className="text-center text-red-400">Não foi possível carregar a estratégia. Tente novamente.</div>
                    )}
                </div>
                
                {/* Footer */}
                <div className="p-4 bg-neuro-800 border-t border-neuro-700 text-center text-xs text-gray-500 font-mono">
                    NEUROLEITURA X BUSINESS INTELLIGENCE
                </div>
            </div>
        </div>
    );
};
