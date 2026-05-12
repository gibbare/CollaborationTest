import React, { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

const VARIANTS = {
  primary: {
    background: '#5B6AF0',
    color: '#fff',
    border: 'none',
  },
  ghost: {
    background: 'transparent',
    color: '#9DA3B4',
    border: '1px solid #2E3038',
  },
  danger: {
    background: 'transparent',
    color: '#E05C6F',
    border: '1px solid #E05C6F44',
  },
};

export function Button({ variant = 'ghost', size = 'md', style, children, ...rest }: ButtonProps) {
  const v = VARIANTS[variant];
  return (
    <button
      {...rest}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: size === 'sm' ? '4px 10px' : '7px 14px',
        borderRadius: 6,
        fontSize: size === 'sm' ? 12 : 13,
        fontWeight: 500,
        cursor: 'pointer',
        transition: 'opacity 0.15s',
        ...v,
        ...style,
      }}
      onMouseOver={(e) => { (e.currentTarget.style.opacity = '0.8'); }}
      onMouseOut={(e) => { (e.currentTarget.style.opacity = '1'); }}
    >
      {children}
    </button>
  );
}
