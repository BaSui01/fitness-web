interface SealMarkProps {
  char?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8 text-base rounded-[7px]',
  md: 'h-9 w-9 text-lg rounded-[8px]',
  lg: 'h-14 w-14 text-[28px] rounded-[11px]',
};

export function SealMark({ char = '健', size = 'md', className = '' }: SealMarkProps) {
  return (
    <span
      className={`seal-carved font-serif-cn inline-flex shrink-0 items-center justify-center leading-none font-bold select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {char}
    </span>
  );
}
