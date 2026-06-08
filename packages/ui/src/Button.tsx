import React from 'react';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
};

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', children, ...rest }) => {
  const base = 'px-4 py-2 rounded-lg font-medium';
  const styles = {
    primary: 'bg-[#F4A300] text-white',
    secondary: 'bg-[#1B2A57] text-white',
    ghost: 'bg-transparent text-[#1B2A57]'
  } as const;

  return (
    <button className={`${base} ${styles[variant]}`} {...rest}>
      {children}
    </button>
  );
};

export default Button;
