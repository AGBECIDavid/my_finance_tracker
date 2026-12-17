import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

export default function ThemeToggle({ className = 'icon-btn' }) {
  const { isDark, toggle } = useTheme();
  const label = isDark ? 'Passer au thème clair' : 'Passer au thème sombre';
  return (
    <button onClick={toggle} className={className} aria-label={label} title={label}>
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
