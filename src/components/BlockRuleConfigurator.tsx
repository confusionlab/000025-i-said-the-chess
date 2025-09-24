'use client';

import { SelectWithVariable } from '@/components/SelectWithVariable';
import { Input } from '@/components/ui/input';

interface BlockRuleConfiguratorProps {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

const conditionOptions = [
  { value: 'hasCarriedObject', label: 'Has Object' },
  {
    value: 'hasMoreThanNumberOfCarriedObjects',
    label: 'Has More Than # Number Of Objects',
  },
  { value: 'hasAnyOfObjects', label: 'Has Any Of Objects' },
  { value: 'lacksCarriedObject', label: "Doesn't Have Object" },
  {
    value: 'doesntHaveMoreThanNumberOfObjects',
    label: "Doesn't Have More Than # Number Of Objects",
  },
  { value: 'doesntHaveAnyOfObjects', label: "Doesn't Have Any Of Objects" },
];

export function BlockRuleConfigurator({
  value,
  onValueChange,
  className = '',
}: BlockRuleConfiguratorProps) {
  return (
    <div
      className={`bg-paper flex flex-col gap-4 rounded-4xl p-9 ${className}`}
      style={{
        background: 'url("/assets/felt-paper-grey.jpg") repeat',
      }}
    >
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">If</p>
        <SelectWithVariable
          value={value}
          onValueChange={onValueChange}
          placeholder={conditionOptions[0].label}
          options={conditionOptions}
          variant="bright"
        >
          <Input type="text" variant="prop" />
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">Then block</p>
        <SelectWithVariable
          value={value}
          onValueChange={onValueChange}
          placeholder={conditionOptions[0].label}
          options={conditionOptions}
          variant="bright"
        >
          <Input type="text" variant="prop" />
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">Except</p>
        <SelectWithVariable
          value={value}
          onValueChange={onValueChange}
          placeholder={conditionOptions[0].label}
          options={conditionOptions}
          variant="bright"
        >
          <Input type="text" variant="prop" />
        </SelectWithVariable>
      </div>
    </div>
  );
}
