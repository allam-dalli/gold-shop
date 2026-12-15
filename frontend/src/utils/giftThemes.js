import {
  Cake, Heart, Gift, Sparkles, GraduationCap,
  Flower2, PartyPopper, Gem, Crown, Snowflake, Sun, Moon,
} from 'lucide-react';

export const GIFT_THEMES = [
  {
    id: 'birthday',
    name: 'تولد',
    icon: Cake,
    gradient: 'from-pink-500 via-fuchsia-500 to-amber-300',
    accent: 'text-white',
    darkText: false,
    balloons: ['#ec4899', '#f59e0b', '#8b5cf6', '#22c55e'],
  },
  {
    id: 'wedding',
    name: 'عروسی',
    icon: Gem,
    gradient: 'from-amber-200 via-yellow-100 to-rose-200',
    accent: 'text-[#7A5B2A]',
    darkText: true,
    balloons: ['#fbbf24', '#f472b6', '#fde68a', '#ffffff'],
  },
  {
    id: 'valentine',
    name: 'ولنتاین',
    icon: Heart,
    gradient: 'from-rose-600 via-red-500 to-pink-400',
    accent: 'text-white',
    darkText: false,
    balloons: ['#e11d48', '#fb7185', '#fecdd3', '#ffffff'],
  },
  {
    id: 'newyear',
    name: 'سال نو',
    icon: Flower2,
    gradient: 'from-emerald-600 via-teal-500 to-lime-300',
    accent: 'text-white',
    darkText: false,
    balloons: ['#10b981', '#34d399', '#fde047', '#ffffff'],
  },
  {
    id: 'graduation',
    name: 'فارغ‌التحصیلی',
    icon: GraduationCap,
    gradient: 'from-indigo-900 via-blue-800 to-amber-500',
    accent: 'text-white',
    darkText: false,
    balloons: ['#6366f1', '#f59e0b', '#ffffff', '#0ea5e9'],
  },
  {
    id: 'thanks',
    name: 'تشکر',
    icon: Flower2,
    gradient: 'from-purple-500 via-fuchsia-400 to-pink-300',
    accent: 'text-white',
    darkText: false,
    balloons: ['#a855f7', '#e879f9', '#fbcfe8', '#ffffff'],
  },
  {
    id: 'congrats',
    name: 'تبریک',
    icon: PartyPopper,
    gradient: 'from-orange-500 via-amber-400 to-yellow-300',
    accent: 'text-white',
    darkText: false,
    balloons: ['#f97316', '#fbbf24', '#ef4444', '#ffffff'],
  },
  {
    id: 'general',
    name: 'عمومی',
    icon: Gift,
    gradient: 'from-[#1E3A5F] via-[#2A4D7A] to-[#C9A961]',
    accent: 'text-white',
    darkText: false,
    balloons: ['#C9A961', '#1E3A5F', '#ffffff', '#60a5fa'],
  },
];

export const getTheme = (id) =>
  GIFT_THEMES.find((t) => t.id === id) || GIFT_THEMES[GIFT_THEMES.length - 1];