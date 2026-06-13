import { useState, useEffect } from 'react';
import { soundManager } from '../lib/soundManager';

export type ThemeId = 'ink' | 'bamboo' | 'palace' | 'porcelain';

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  description: string;
  preview: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
  };
}

export const THEMES: ThemeInfo[] = [
  {
    id: 'ink',
    name: '水墨风',
    description: '古朴典雅的宣纸水墨韵味',
    preview: {
      primary: '#3c342b',
      secondary: '#7d6f56',
      accent: '#d13a33',
      background: '#fdfbf7',
    },
  },
  {
    id: 'bamboo',
    name: '竹林雅韵',
    description: '翠竹清新的自然雅致格调',
    preview: {
      primary: '#2a3a2e',
      secondary: '#5a7a5e',
      accent: '#4a8b5e',
      background: '#f5f9f2',
    },
  },
  {
    id: 'palace',
    name: '宫廷朱红',
    description: '富丽堂皇的宫廷华贵风范',
    preview: {
      primary: '#3a1414',
      secondary: '#8a4a4a',
      accent: '#c1272d',
      background: '#faf3e9',
    },
  },
  {
    id: 'porcelain',
    name: '青花瓷',
    description: '淡雅素净的青花瓷器意境',
    preview: {
      primary: '#1a3a5c',
      secondary: '#5078a0',
      accent: '#1e5a99',
      background: '#f4f8fb',
    },
  },
];

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    try {
      const savedTheme = localStorage.getItem('app_theme') as ThemeId;
      if (savedTheme && THEMES.some((t) => t.id === savedTheme)) {
        return savedTheme;
      }
    } catch {
      /* ignore */
    }
    return 'ink';
  });

  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sound_enabled');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const [soundVolume, setSoundVolumeState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('sound_volume');
      return saved !== null ? parseFloat(saved) : 0.7;
    } catch {
      return 0.7;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('app_theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    soundManager.loadSettings();
    soundManager.setEnabled(soundEnabled);
    soundManager.setVolume(soundVolume);
  }, [soundEnabled, soundVolume]);

  const setTheme = (newTheme: ThemeId) => {
    setThemeState(newTheme);
  };

  const cycleTheme = () => {
    const currentIdx = THEMES.findIndex((t) => t.id === theme);
    const nextIdx = (currentIdx + 1) % THEMES.length;
    setThemeState(THEMES[nextIdx].id);
    soundManager.play('button_click');
  };

  const setSoundEnabled = (enabled: boolean) => {
    setSoundEnabledState(enabled);
    soundManager.setEnabled(enabled);
  };

  const toggleSoundEnabled = () => {
    const newEnabled = !soundEnabled;
    setSoundEnabledState(newEnabled);
    soundManager.setEnabled(newEnabled);
  };

  const setSoundVolume = (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setSoundVolumeState(clamped);
    soundManager.setVolume(clamped);
  };

  const currentThemeInfo = THEMES.find((t) => t.id === theme) || THEMES[0];

  return {
    theme,
    themeInfo: currentThemeInfo,
    themes: THEMES,
    setTheme,
    cycleTheme,
    soundEnabled,
    setSoundEnabled,
    toggleSoundEnabled,
    soundVolume,
    setSoundVolume,
  };
}
