import { GraduationCap } from 'lucide-react';

export default function BrandLogo({ size = 'md', dark = false }) {
  const boxSize = size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-8 w-8 rounded-lg';
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  const textSize = size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex items-center justify-center bg-indigo-600 text-white shadow-sm ${boxSize}`}
      >
        <GraduationCap className={iconSize} aria-hidden="true" />
      </span>
      <span
        className={`font-bold tracking-tight ${textSize} ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        EXAMLY
      </span>
    </span>
  );
}
