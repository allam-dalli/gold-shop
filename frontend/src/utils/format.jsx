export const formatWithCommas = (num) => {
  if (!num) return '';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

export const numberToWords = (num) => {
  if (num === 0) return 'صفر';
  if (!num) return '';
  const str = num.toString();
  const yekan = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
  const dahgan = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
  const dahyek = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
  const sadgan = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
  const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];

  let words = '';
  let scaleIndex = 0;
  let n = parseInt(num, 10);

  while (n > 0) {
    let chunk = n % 1000;
    n = Math.floor(n / 1000);
    let chunkStr = '';

    if (chunk > 0) {
      let s = Math.floor(chunk / 100);
      let d = Math.floor((chunk % 100) / 10);
      let y = chunk % 10;

      if (s > 0) chunkStr += sadgan[s] + ' و ';
      if (d > 1) {
        chunkStr += dahgan[d];
        if (y > 0) chunkStr += ' و ' + yekan[y];
      } else if (d === 1) {
        chunkStr += dahyek[y];
      } else if (d === 0 && y > 0) {
        chunkStr += yekan[y];
      }
      
      chunkStr = chunkStr.replace(/ و $/, '');
      words = chunkStr + ' ' + scales[scaleIndex] + (words ? ' و ' + words : '');
    }
    scaleIndex++;
  }
  return words.trim();
};