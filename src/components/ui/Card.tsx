'use client';

import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glass?: boolean;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingClasses = {
  none: '',
  sm: 'p-3 sm:p-4',
  md: 'p-4 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export default function Card({
  children,
  className = '',
  glass = false,
  hover = false,
  padding = 'md',
}: CardProps) {
  return (
    <div
      className={`
        rounded-2xl border border-gray-700/50
        ${glass
          ? 'bg-gray-900/50 backdrop-blur-md'
          : 'bg-gray-900/80'}
        ${hover ? 'transition-all duration-200 hover:border-gray-600/50 hover:shadow-lg hover:shadow-black/20 hover:-translate-y-0.5' : ''}
        ${paddingClasses[padding]}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function CardHeader({ title, subtitle, action, icon }: CardHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        {icon && (
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            {icon}
          </div>
        )}
        <div>
          <h3 className="font-semibold text-white text-lg leading-tight">{title}</h3>
          {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: string;
  color?: string;
}

export function StatCard({ label, value, icon, trend, color = 'emerald' }: StatCardProps) {
  const colorMap: Record<string, string> = {
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  };

  return (
    <div className="bg-gray-900/80 border border-gray-700/50 rounded-2xl p-5 flex items-center gap-4 hover:border-gray-600/50 transition-all duration-200">
      {icon && (
        <div className={`p-3 rounded-xl border ${colorMap[color] || colorMap.emerald}`}>
          {icon}
        </div>
      )}
      <div>
        <p className="text-sm text-gray-400">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
        {trend && <p className="text-xs text-emerald-400 mt-0.5">{trend}</p>}
      </div>
    </div>
  );
}
