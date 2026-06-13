import { useState } from 'react';
import { useTheme, type ThemeId } from '../hooks/useTheme';
import { soundManager } from '../lib/soundManager';
import { Palette, Volume2, VolumeX, Volume1, X, Check, ChevronDown } from 'lucide-react';

export function ThemeSelector() {
  const {
    theme,
    themes,
    setTheme,
    soundEnabled,
    toggleSoundEnabled,
    soundVolume,
    setSoundVolume,
  } = useTheme();

  const [openPanel, setOpenPanel] = useState<'theme' | 'sound' | null>(null);

  const handleThemeSelect = (id: ThemeId) => {
    setTheme(id);
    soundManager.play('button_click');
  };

  const handleToggleSound = () => {
    if (!soundEnabled) {
      soundManager.unlock();
    }
    toggleSoundEnabled();
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setSoundVolume(newVolume);
    if (newVolume > 0 && !soundEnabled) {
      soundManager.setEnabled(true);
    }
  };

  const VolumeIcon = soundEnabled
    ? soundVolume > 0.5
      ? Volume2
      : Volume1
    : VolumeX;

  return (
    <div className="theme-selector">
      <div className="theme-controls">
        <button
          className={`theme-control-btn ${openPanel === 'theme' ? 'active' : ''}`}
          onClick={() => setOpenPanel(openPanel === 'theme' ? null : 'theme')}
          title="切换主题"
        >
          <Palette size={18} />
          <ChevronDown size={12} className={`chevron ${openPanel === 'theme' ? 'open' : ''}`} />
        </button>

        <button
          className={`theme-control-btn ${openPanel === 'sound' ? 'active' : ''}`}
          onClick={() => setOpenPanel(openPanel === 'sound' ? null : 'sound')}
          title={soundEnabled ? '音效开启' : '音效关闭'}
        >
          <VolumeIcon size={18} />
          <ChevronDown size={12} className={`chevron ${openPanel === 'sound' ? 'open' : ''}`} />
        </button>
      </div>

      {openPanel === 'theme' && (
        <>
          <div className="theme-panel-overlay" onClick={() => setOpenPanel(null)} />
          <div className="theme-dropdown-panel theme-panel">
            <div className="theme-panel-header">
              <span className="theme-panel-title">选择主题</span>
              <button className="theme-panel-close" onClick={() => setOpenPanel(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="theme-list">
              {themes.map((t) => (
                <button
                  key={t.id}
                  className={`theme-item ${theme === t.id ? 'selected' : ''}`}
                  onClick={() => handleThemeSelect(t.id)}
                >
                  <div className="theme-preview">
                    <span
                      className="theme-preview-color"
                      style={{ background: t.preview.background }}
                    />
                    <span
                      className="theme-preview-color accent"
                      style={{ background: t.preview.accent }}
                    />
                    <span
                      className="theme-preview-color"
                      style={{ background: t.preview.primary }}
                    />
                  </div>
                  <div className="theme-item-info">
                    <span className="theme-item-name">{t.name}</span>
                    <span className="theme-item-desc">{t.description}</span>
                  </div>
                  {theme === t.id && (
                    <Check size={18} className="theme-check-icon" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {openPanel === 'sound' && (
        <>
          <div className="theme-panel-overlay" onClick={() => setOpenPanel(null)} />
          <div className="theme-dropdown-panel sound-panel">
            <div className="theme-panel-header">
              <span className="theme-panel-title">音效设置</span>
              <button className="theme-panel-close" onClick={() => setOpenPanel(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="sound-settings">
              <div className="sound-toggle-row">
                <span className="sound-toggle-label">音效开关</span>
                <button
                  className={`sound-toggle ${soundEnabled ? 'on' : 'off'}`}
                  onClick={handleToggleSound}
                >
                  <span className="sound-toggle-knob" />
                </button>
              </div>
              <div className="sound-volume-row">
                <span className="sound-volume-label">音量</span>
                <div className="sound-volume-control">
                  <VolumeX size={14} className="volume-icon-min" />
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={soundVolume}
                    onChange={handleVolumeChange}
                    className="volume-slider"
                  />
                  <Volume2 size={14} className="volume-icon-max" />
                </div>
              </div>
              <div className="sound-preview-row">
                <span className="sound-preview-label">试听效果</span>
                <div className="sound-preview-buttons">
                  <button
                    className="sound-preview-btn"
                    onClick={() => soundManager.play('answer_success')}
                  >
                    答对
                  </button>
                  <button
                    className="sound-preview-btn"
                    onClick={() => soundManager.play('answer_fail')}
                  >
                    答错
                  </button>
                  <button
                    className="sound-preview-btn"
                    onClick={() => soundManager.play('countdown_warning')}
                  >
                    警告
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        .theme-selector {
          position: relative;
          display: flex;
          align-items: center;
        }

        .theme-controls {
          display: flex;
          gap: 6px;
        }

        .theme-control-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 8px 10px;
          background: linear-gradient(135deg, var(--color-bg-input), var(--color-bg-surface));
          border: 1px solid var(--color-border-primary);
          border-radius: 8px;
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: var(--font-family-base);
          font-size: 0.85rem;
        }

        .theme-control-btn:hover {
          border-color: var(--color-border-accent);
          color: var(--color-accent-primary);
          transform: translateY(-1px);
          box-shadow: 0 2px 8px var(--color-shadow);
        }

        .theme-control-btn.active {
          border-color: var(--color-accent-primary);
          color: var(--color-accent-primary);
          background: linear-gradient(135deg, var(--color-bg-card));
        }

        .chevron {
          transition: transform 0.2s ease;
        }

        .chevron.open {
          transform: rotate(180deg);
        }

        .theme-panel-overlay {
          position: fixed;
          inset: 0;
          z-index: 999;
        }

        .theme-dropdown-panel {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 260px;
          background: var(--color-bg-card);
          border-radius: 12px;
          border: 1px solid var(--color-border-primary);
          box-shadow: 0 12px 32px var(--color-shadow-lg);
          z-index: 1000;
          overflow: hidden;
          animation: panelFadeIn 0.2s ease;
        }

        @keyframes panelFadeIn {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .theme-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid var(--color-border-secondary);
          background: var(--color-bg-header);
        }

        .theme-panel-title {
          font-family: var(--font-family-calligraphy);
          font-size: 1rem;
          color: var(--color-accent-secondary);
          font-weight: 500;
        }

        .theme-panel-close {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          background: none;
          border: none;
          border-radius: 4px;
          color: var(--color-text-faint);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .theme-panel-close:hover {
          background: var(--color-border-primary);
          color: var(--color-accent-primary);
        }

        .theme-list {
          padding: 8px;
          max-height: 320px;
          overflow-y: auto;
        }

        .theme-item {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 10px 12px;
          background: none;
          border: 1px solid transparent;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }

        .theme-item:hover {
          background: var(--color-border-secondary);
        }

        .theme-item.selected {
          border-color: var(--color-accent-primary);
          background: var(--color-border-primary);
        }

        .theme-preview {
          display: flex;
          width: 44px;
          height: 32px;
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid var(--color-border-primary);
          flex-shrink: 0;
        }

        .theme-preview-color {
          flex: 1;
        }

        .theme-preview-color.accent {
          flex: 1.2;
        }

        .theme-item-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .theme-item-name {
          font-family: var(--font-family-calligraphy);
          font-size: 0.95rem;
          color: var(--color-text-primary);
          font-weight: 500;
        }

        .theme-item-desc {
          font-size: 0.75rem;
          color: var(--color-text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .theme-check-icon {
          color: var(--color-accent-primary);
          flex-shrink: 0;
        }

        .sound-settings {
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .sound-toggle-row,
        .sound-volume-row,
        .sound-preview-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .sound-toggle-label,
        .sound-volume-label,
        .sound-preview-label {
          font-size: 0.9rem;
          color: var(--color-text-secondary);
          font-family: var(--font-family-base);
        }

        .sound-toggle {
          position: relative;
          width: 44px;
          height: 24px;
          border-radius: 12px;
          border: none;
          cursor: pointer;
          transition: all 0.25s ease;
          padding: 0;
          flex-shrink: 0;
        }

        .sound-toggle.off {
          background: var(--color-text-disabled);
        }

        .sound-toggle.on {
          background: var(--color-accent-primary);
        }

        .sound-toggle-knob {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: white;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
          transition: transform 0.25s ease;
        }

        .sound-toggle.on .sound-toggle-knob {
          transform: translateX(20px);
        }

        .sound-volume-control {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .volume-icon-min,
        .volume-icon-max {
          color: var(--color-text-faint);
          flex-shrink: 0;
        }

        .volume-slider {
          flex: 1;
          -webkit-appearance: none;
          appearance: none;
          height: 4px;
          border-radius: 2px;
          background: var(--color-border-primary);
          outline: none;
          cursor: pointer;
        }

        .volume-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--color-accent-primary);
          cursor: pointer;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
          transition: transform 0.15s ease;
        }

        .volume-slider::-webkit-slider-thumb:hover {
          transform: scale(1.15);
        }

        .volume-slider::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--color-accent-primary);
          cursor: pointer;
          border: none;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
        }

        .sound-preview-buttons {
          display: flex;
          gap: 6px;
        }

        .sound-preview-btn {
          padding: 5px 12px;
          font-size: 0.78rem;
          font-family: var(--font-family-base);
          background: var(--item-btn-bg);
          border: 1px solid var(--color-border-primary);
          border-radius: 6px;
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .sound-preview-btn:hover {
          background: var(--item-btn-hover-bg);
          border-color: var(--color-border-accent);
          color: var(--color-accent-primary);
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}
