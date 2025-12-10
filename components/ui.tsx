import React from 'react';

export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: string }> = ({ children, className = "", title }) => (
  <div className={`bg-neuro-800 border border-neuro-700 rounded-xl p-6 shadow-lg hover:shadow-neuro-cyan/10 transition-shadow duration-300 ${className}`}>
    {title && <h3 className="text-neuro-cyan text-lg font-bold mb-4 uppercase tracking-wider">{title}</h3>}
    {children}
  </div>
);

export const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-2xl font-bold text-white mb-6 border-l-4 border-neuro-purple pl-4 flex items-center gap-2">
    {children}
  </h2>
);

export const Badge: React.FC<{ children: React.ReactNode; color?: 'cyan' | 'purple' | 'emerald' }> = ({ children, color = 'cyan' }) => {
  const colors = {
    cyan: 'bg-neuro-cyan/10 text-neuro-cyan border-neuro-cyan/30',
    purple: 'bg-neuro-purple/10 text-neuro-purple border-neuro-purple/30',
    emerald: 'bg-neuro-accent/10 text-neuro-accent border-neuro-accent/30',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-mono border ${colors[color]}`}>
      {children}
    </span>
  );
};

export const ListItem: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex items-start gap-3 mb-3 text-gray-300">
    <span className="mt-1.5 min-w-[6px] min-h-[6px] rounded-full bg-neuro-cyan" />
    <span>{children}</span>
  </li>
);