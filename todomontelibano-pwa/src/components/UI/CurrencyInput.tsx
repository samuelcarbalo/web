import React from 'react';
import { digitsOnly, formatCurrencyCOP } from '../../lib/currencyFormat';

interface CurrencyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  /** Dígitos puros o número (sin formato). */
  value: string | number;
  /** Recibe solo dígitos (ej. "800000"). */
  onValueChange: (digits: string) => void;
}

const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onValueChange,
  className = 'input-field',
  placeholder = '$ 0',
  ...rest
}) => {
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={className}
      placeholder={placeholder}
      value={formatCurrencyCOP(value)}
      onChange={(e) => onValueChange(digitsOnly(e.target.value))}
    />
  );
};

export default CurrencyInput;
