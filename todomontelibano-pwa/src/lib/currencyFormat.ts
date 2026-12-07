/** Formato visual COP (`$ 800.000`) y extracción de dígitos para la API. */

export const formatCurrencyCOP = (rawValue: string | number | null | undefined): string => {
  const digits = String(rawValue ?? '').replace(/\D/g, '');
  if (!digits) return '';
  const formatted = new Intl.NumberFormat('es-CO').format(Number(digits));
  return `$ ${formatted}`;
};

export const digitsOnly = (rawValue: string | number | null | undefined): string =>
  String(rawValue ?? '').replace(/\D/g, '');

export const parseCurrencyInput = (rawValue: string | number | null | undefined): number => {
  const digits = digitsOnly(rawValue);
  if (!digits) return 0;
  return Number(digits);
};
