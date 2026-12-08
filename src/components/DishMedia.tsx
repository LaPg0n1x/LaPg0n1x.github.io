import {useState} from 'react';
import {UtensilsCrossed} from 'lucide-react';
import type {DrinkIllustrationKind} from '../types/food';

interface DishMediaProps {
  name: string;
  image?: string;
  illustration?: DrinkIllustrationKind;
  className?: string;
}

function DrinkSvgArt({kind}: {kind: DrinkIllustrationKind}) {
  if (kind === 'maksym') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#F3ECE1] p-6">
        <svg viewBox="0 0 240 180" className="h-full w-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="152" rx="48" ry="8" fill="#DFD1BC" />
          {/* Traditional ceramic pitcher / piala */}
          <path
            d="M84 58 L156 58 L148 134 C146 142, 138 146, 120 146 C102 146, 94 142, 92 134 Z"
            fill="#FFFFFF"
            stroke="#C7B299"
            strokeWidth="2.5"
          />
          <path
            d="M88 76 C104 71, 136 81, 152 75 L146 132 C144 139, 136 142, 120 142 C104 142, 96 139, 94 132 Z"
            fill="#B7834B"
          />
          <path
            d="M88 76 C104 71, 136 81, 152 75 C140 84, 102 84, 88 76 Z"
            fill="#D8B384"
          />
          {/* Kyrgyz ornamental rim line */}
          <path d="M90 65 Q105 60 120 65 T150 65" fill="none" stroke="#9A6B3B" strokeWidth="1.5" />
          {/* Barley grain accent */}
          <ellipse cx="174" cy="138" rx="7" ry="3.5" transform="rotate(-25 174 138)" fill="#C99B5E" />
          <ellipse cx="182" cy="144" rx="7" ry="3.5" transform="rotate(15 182 144)" fill="#B88749" />
        </svg>
      </div>
    );
  }

  if (kind === 'chalap') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#EEF3EE] p-6">
        <svg viewBox="0 0 240 180" className="h-full w-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="152" rx="48" ry="8" fill="#D5E0D5" />
          <rect x="86" y="46" width="68" height="102" rx="14" fill="#FFFFFF" stroke="#C8D6C8" strokeWidth="2" />
          <rect x="90" y="64" width="60" height="80" rx="10" fill="#F8F6F0" />
          {/* Ice cubes */}
          <rect x="102" y="74" width="16" height="16" rx="4" fill="#E3ECE8" transform="rotate(-10 110 82)" />
          <rect x="122" y="80" width="15" height="15" rx="4" fill="#E3ECE8" transform="rotate(15 129 87)" />
          {/* Fresh dill & cucumber */}
          <circle cx="108" cy="112" r="11" fill="#8CC084" opacity="0.85" />
          <circle cx="108" cy="112" r="6" fill="#C6E4BE" />
          <path d="M126 104 Q134 94 140 106" fill="none" stroke="#3E7B48" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M120 124 Q130 118 136 128" fill="none" stroke="#3E7B48" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (kind === 'seabuckthorn') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#FCF2E3] p-6">
        <svg viewBox="0 0 240 180" className="h-full w-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="152" rx="52" ry="8" fill="#EAD7BD" />
          {/* Glass teapot / cup */}
          <path
            d="M78 66 L162 66 L152 132 C150 140, 140 144, 120 144 C100 144, 90 140, 88 132 Z"
            fill="#FFFFFF"
            stroke="#DFC5A4"
            strokeWidth="2"
          />
          <path
            d="M82 82 L158 82 L150 130 C148 137, 138 140, 120 140 C102 140, 92 137, 90 130 Z"
            fill="#F59E0B"
            opacity="0.85"
          />
          {/* Sea-buckthorn berries */}
          <circle cx="106" cy="116" r="6" fill="#EA580C" />
          <circle cx="120" cy="124" r="6" fill="#EA580C" />
          <circle cx="132" cy="112" r="5.5" fill="#EA580C" />
          {/* Mint sprig */}
          <path d="M118 82 C122 66, 138 62, 140 76 C134 82, 124 84, 118 82 Z" fill="#3E7B48" />
          {/* Steam wisps */}
          <path d="M104 48 Q100 38 106 30" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <path d="M126 44 Q122 34 128 26" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        </svg>
      </div>
    );
  }

  if (kind === 'matcha') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#EEF3EC] p-6">
        <svg viewBox="0 0 240 180" className="h-full w-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="152" rx="46" ry="8" fill="#D5E0D1" />
          <rect x="86" y="42" width="68" height="106" rx="14" fill="#FFFFFF" stroke="#C5D5BF" strokeWidth="2" />
          <path d="M90 92 C104 86, 136 96, 150 90 L150 134 C150 140, 145 144, 139 144 L101 144 C95 144, 90 140, 90 134 Z" fill="#5D8C5A" />
          <path d="M90 66 L150 66 L150 92 C136 96, 104 86, 90 92 Z" fill="#F4F1EA" />
          <rect x="102" y="70" width="16" height="16" rx="4" fill="#FFFFFF" opacity="0.85" transform="rotate(-12 110 78)" />
          <rect x="122" y="75" width="15" height="15" rx="4" fill="#FFFFFF" opacity="0.75" transform="rotate(14 129 82)" />
          <line x1="132" y1="20" x2="118" y2="112" stroke="#2D4B2B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (kind === 'yuzu') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#FAF3E0] p-6">
        <svg viewBox="0 0 240 180" className="h-full w-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="152" rx="48" ry="8" fill="#E8DAB8" />
          <rect x="88" y="44" width="64" height="104" rx="12" fill="#FFFFFF" stroke="#E5D1A0" strokeWidth="2" />
          <rect x="92" y="64" width="56" height="80" rx="8" fill="#F6C84C" opacity="0.88" />
          <circle cx="110" cy="108" r="14" fill="#FFE89E" stroke="#E2A81D" strokeWidth="2" />
          <path d="M132 76 C140 64, 152 68, 144 82 C138 88, 130 84, 132 76 Z" fill="#3E7B48" />
          <circle cx="106" cy="84" r="3" fill="#FFFDF5" />
          <circle cx="128" cy="96" r="2.5" fill="#FFFDF5" />
          <circle cx="118" cy="126" r="3.5" fill="#FFFDF5" />
          <line x1="128" y1="22" x2="116" y2="118" stroke="#EA580C" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#F6ECE6] p-6">
      <svg viewBox="0 0 240 180" className="h-full w-full max-h-44" aria-hidden="true">
        <ellipse cx="120" cy="152" rx="46" ry="8" fill="#E3CFC3" />
        <rect x="88" y="46" width="64" height="102" rx="12" fill="#FFFFFF" stroke="#DBC4B6" strokeWidth="2" />
        <rect x="92" y="88" width="56" height="56" rx="8" fill="#F4A27E" opacity="0.65" />
        <path d="M92 64 L148 64 L148 90 C132 95, 108 86, 92 92 Z" fill="#4B2E1E" />
        <circle cx="128" cy="116" r="16" fill="#E85D44" opacity="0.85" />
        <path d="M128 100 L128 132 M112 116 L144 116" stroke="#FADAD3" strokeWidth="1.5" />
        <rect x="102" y="70" width="14" height="14" rx="3" fill="#FFFFFF" opacity="0.7" transform="rotate(10 109 77)" />
      </svg>
    </div>
  );
}

export function DishMedia({name, image, illustration, className = ''}: DishMediaProps) {
  const [hasError, setHasError] = useState(false);

  if (illustration) {
    return (
      <div className={`overflow-hidden ${className}`}>
        <DrinkSvgArt kind={illustration} />
      </div>
    );
  }

  if (!image || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#F2EFEA] p-4 text-center ${className}`}
      >
        <UtensilsCrossed className="h-7 w-7 text-[#78716C]" aria-hidden="true" />
        <span className="text-xs font-medium text-[#57534E] line-clamp-2">{name}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F2EFEA] ${className}`}>
      <img
        src={image}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        loading="lazy"
      />
    </div>
  );
}
