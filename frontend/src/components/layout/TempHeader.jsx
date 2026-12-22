import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, User } from 'lucide-react';

export default function TempHeader() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E5C158] to-[#C9A961] flex items-center justify-center text-white font-bold text-xl">
            ط
          </div>
          <span className="font-bold text-xl text-[#1E3A5F]">گالری طلا</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
          <Link to="/licenses" className="hover:text-[#1E3A5F]">مجوزها</Link>
          <Link to="/about" className="hover:text-[#1E3A5F]">درباره ما</Link>
          <Link to="/policies" className="hover:text-[#1E3A5F]">قوانین</Link>
        </nav>

        <div className="flex items-center gap-4">
          {loading ? (
            <div className="h-9 w-28" aria-hidden="true" />
          ) : user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <User size={18} className="text-[#C9A961]" />
                <span className="font-medium text-gray-700">{user.full_name || user.phone}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-sm font-medium"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#152A45] transition-colors"
            >
              ورود / ثبت‌نام
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
