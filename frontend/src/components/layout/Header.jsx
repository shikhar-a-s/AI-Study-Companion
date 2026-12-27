import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ChevronRight, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const routeTitles = {
  '/': { title: 'Ask Questions' },
  '/summary': { title: 'Quick Summary' },
};

export const Header = () => {
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const current = routeTitles[location.pathname] || { title: 'AI Study Companion' };

  return (
    <header className="sticky top-0 z-20 h-14 border-b border-gray-100 dark:border-gray-800 bg-white/95 dark:bg-gray-900/95 backdrop-blur px-6 flex items-center justify-between shadow-sm transition-colors">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
        <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-700 dark:text-gray-200 font-medium">{current.title}</span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {isDark
            ? <Sun className="w-4 h-4 text-amber-400" />
            : <Moon className="w-4 h-4 text-gray-500" />
          }
        </button>
      </div>
    </header>
  );
};

export default Header;
