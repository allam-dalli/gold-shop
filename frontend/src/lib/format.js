export const formatPrice = (num) => {
  if (num === null || num === undefined || num === '') return '۰';
  return Number(num).toLocaleString('fa-IR');
};

export const formatNumber = (num) => {
  if (num === null || num === undefined) return '۰';
  return String(num).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
};