import React from 'react';

type CardProps = {
  readonly children: React.ReactNode;
  readonly className?: string;
  readonly onClick?: () => void;
};

export function Card({ children, className = '', onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`glass-card p-5 border border-card-border hover:border-card-border-active transition-all duration-300 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

type CalloutProps = {
  readonly title: string;
  readonly message: string;
  readonly type?: 'info' | 'success' | 'warning' | 'error';
  readonly className?: string;
};

export function Callout({ title, message, type = 'info', className = '' }: CalloutProps) {
  const getColors = () => {
    switch (type) {
      case 'success':
        return 'bg-success/10 border-success/20 text-success';
      case 'warning':
        return 'bg-warning/10 border-warning/20 text-warning';
      case 'error':
        return 'bg-destructive/10 border-destructive/20 text-destructive';
      case 'info':
      default:
        return 'bg-info/10 border-info/20 text-info';
    }
  };

  return (
    <div className={`p-4 rounded-xl border ${getColors()} ${className}`}>
      <h4 className="text-sm font-semibold mb-1">{title}</h4>
      <p className="text-xs opacity-90 leading-relaxed">{message}</p>
    </div>
  );
}
