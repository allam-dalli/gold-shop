import { useState, useEffect } from 'react';

export default function useCompare() {
  const [compareList, setCompareList] = useState([]);

  useEffect(() => {
    const load = () => {
      const saved = JSON.parse(localStorage.getItem('compare') || '[]');
      setCompareList(saved);
    };
    load();
    window.addEventListener('compareUpdated', load);
    return () => window.removeEventListener('compareUpdated', load);
  }, []);

  const toggleCompare = (productId) => {
    const current = JSON.parse(localStorage.getItem('compare') || '[]');
    let newList;
    if (current.includes(productId)) {
      newList = current.filter((id) => id !== productId);
    } else {
      if (current.length >= 4) return false;
      newList = [...current, productId];
    }
    localStorage.setItem('compare', JSON.stringify(newList));
    window.dispatchEvent(new Event('compareUpdated'));
    return true;
  };

  const clearCompare = () => {
    localStorage.setItem('compare', '[]');
    window.dispatchEvent(new Event('compareUpdated'));
  };

  return { compareList, toggleCompare, clearCompare };
}