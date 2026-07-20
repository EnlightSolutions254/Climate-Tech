import React from 'react';

interface ClimateTechLogoProps {
  theme?: 'light' | 'dark';
  className?: string;
  iconSize?: 'sm' | 'md' | 'lg' | 'xl';
}

export default function ClimateTechLogo({ 
  theme = 'light', 
  className = '', 
  iconSize = 'md' 
}: ClimateTechLogoProps) {
  
  // Icon sizing classes
  const sizeClasses = {
    sm: 'w-7 h-7 md:w-8 md:h-8',
    md: 'w-10 h-10 md:w-11 md:h-11',
    lg: 'w-12 h-12 md:w-14 md:h-14',
    xl: 'w-16 h-16 md:w-20 md:h-20',
  };

  const textClasses = {
    light: {
      title: 'text-gray-900',
      subtitle: 'text-gray-700',
    },
    dark: {
      title: 'text-white',
      subtitle: 'text-brand-200/90',
    }
  };

  const currentText = textClasses[theme];

  return (
    <div className={`flex items-center gap-3 font-sans select-none ${className}`} id="climate-tech-logo-container">
      {/* Premium Generated Logo Image */}
      <div className={`relative flex-shrink-0 overflow-hidden rounded-xl border ${theme === 'dark' ? 'border-brand-900' : 'border-gray-100'} shadow-sm ${sizeClasses[iconSize]}`} id="climate-tech-symbol">
        <img
          src="/images/logo.jpg"
          alt="Climate Tech Logo"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Brand Text ("Climate Tech" and "Limited") */}
      <div className="flex flex-col leading-none">
        <span className={`font-display font-extrabold text-lg md:text-xl tracking-tight ${currentText.title}`}>
          Climate Tech
        </span>
        <span className={`font-sans font-medium text-xs md:text-sm tracking-wide mt-0.5 ${currentText.subtitle}`}>
          Limited
        </span>
      </div>
    </div>
  );
}
