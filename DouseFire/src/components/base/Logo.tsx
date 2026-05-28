interface LogoProps {
  variant?: 'full' | 'icon';
  className?: string;
  light?: boolean;
}

export default function Logo({ variant = 'full', className = '', light = false }: LogoProps) {
  const navyColor = light ? '#FFFFFF' : '#11264D';
  const grayColor = light ? 'rgba(255,255,255,0.55)' : '#7A7A7A';
  const lightBlue = light ? 'rgba(255,255,255,0.75)' : '#69C5E8';
  const gold = light ? '#F0DA6E' : '#E5C642';

  if (variant === 'icon') {
    return (
      <svg
        width="36"
        height="36"
        viewBox="0 0 200 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <path
          d="M100 10 C55 45 35 80 35 120 C35 165 65 195 100 215 C125 190 140 165 143 130 C146 95 130 60 100 10Z"
          fill="none"
          stroke={lightBlue}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M93 70 C73 90 65 110 67 130 C69 155 88 175 108 190 C123 170 133 150 134 130 C135 108 123 88 103 65 C106 88 100 100 88 112 C84 95 80 84 93 70Z"
          fill="none"
          stroke={gold}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg
        width="44"
        height="44"
        viewBox="0 0 200 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
      >
        <path
          d="M100 10 C55 45 35 80 35 120 C35 165 65 195 100 215 C125 190 140 165 143 130 C146 95 130 60 100 10Z"
          fill="none"
          stroke={lightBlue}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M93 70 C73 90 65 110 67 130 C69 155 88 175 108 190 C123 170 133 150 134 130 C135 108 123 88 103 65 C106 88 100 100 88 112 C84 95 80 84 93 70Z"
          fill="none"
          stroke={gold}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="leading-tight">
        <span className={`font-bold text-lg block ${light ? 'text-white' : 'text-brand-navy'}`} style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
          DouseFire
        </span>
        <span className="text-[10px] tracking-[0.3em] font-semibold uppercase" style={{ color: grayColor, fontFamily: "Arial, Helvetica, sans-serif" }}>
          Sprinklers
        </span>
      </div>
    </div>
  );
}