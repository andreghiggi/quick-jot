import { Flower2, ShoppingBasket, UtensilsCrossed } from 'lucide-react';
import { COMPANY_SEGMENTS, type CompanySegment } from '@/lib/companySegment';
import { cn } from '@/lib/utils';

const ICONS = { food: UtensilsCrossed, floricultura: Flower2, varejo: ShoppingBasket };

interface Props {
  value: CompanySegment;
  onChange: (segment: CompanySegment) => void;
  disabled?: boolean;
}

/** Escolha do tipo de negócio da empresa (Food, Floricultura ou Varejo). */
export function CompanySegmentPicker({ value, onChange, disabled }: Props) {
  return (
    <div role="radiogroup" aria-label="Tipo de negócio" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {COMPANY_SEGMENTS.map((segment) => {
        const Icon = ICONS[segment.value];
        const selected = value === segment.value;
        return (
          <button
            key={segment.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => { if (!selected) onChange(segment.value); }}
            className={cn(
              'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
              selected ? 'border-primary bg-primary/5' : 'hover:bg-muted',
            )}
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <Icon className={cn('h-4 w-4', selected ? 'text-primary' : 'text-muted-foreground')} />
              {segment.label}
            </span>
            <span className="text-xs text-muted-foreground">{segment.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
