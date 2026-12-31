import {
  Anchor,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Flame,
  Gamepad2,
  Heart,
  Home,
  Images,
  PartyPopper,
  Ship,
  Sun,
  Wind,
} from 'lucide-react';
import type { SceneId } from '../types/experience';

interface NavigationDockProps {
  activeScene: SceneId;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelectScene: (scene: SceneId) => void;
}

const NAV_ITEMS: Array<{ id: SceneId; label: string; icon: typeof Home }> = [
  { id: 'opening', label: 'Home', icon: Home },
  { id: 'island', label: 'Island', icon: Compass },
  { id: 'boat', label: 'Boat', icon: Ship },
  { id: 'balloon', label: 'Balloon', icon: Wind },
  { id: 'pier', label: 'Pier', icon: Anchor },
  { id: 'campfire', label: 'Campfire', icon: Flame },
  { id: 'lanterns', label: 'Lanterns', icon: Sun },
  { id: 'dance', label: 'Dance', icon: PartyPopper },
  { id: 'memories', label: 'Memories', icon: Images },
  { id: 'game', label: 'Games', icon: Gamepad2 },
  { id: 'draw', label: 'Draw', icon: Heart },
  { id: 'countdown', label: '2027', icon: Clock },
];

export function NavigationDock({
  activeScene,
  collapsed,
  onToggleCollapsed,
  onSelectScene,
}: NavigationDockProps) {
  return (
    <div className="pointer-events-none fixed bottom-3 sm:bottom-5 left-1/2 z-30 flex w-[min(97vw,980px)] -translate-x-1/2 flex-col items-center">
      {/* Collapsible Toggle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-[#F4C97A]/25 bg-[#120D28]/90 px-3 py-1 text-[11px] font-medium text-[#F4C97A]/90 transition-colors hover:bg-[#24143E] cursor-pointer whitespace-nowrap"
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show Navigation' : 'Hide Navigation'}
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        <span>{collapsed ? 'Explore Menu' : 'Hide Controls'}</span>
      </button>

      {/* Scrollable Compact Single-Line Dock */}
      <nav
        aria-label="World Navigation"
        className={`pointer-events-auto w-full overflow-x-auto magical-scroll rounded-2xl border border-[#F4C97A]/28 bg-[#110C24]/92 px-2 py-1.5 shadow-[0_12px_40px_rgba(4,4,12,0.72)] transition-all duration-300 ${
          collapsed ? 'translate-y-[140%] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex min-w-max items-center justify-center gap-1 mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeScene === item.id ||
              (item.id === 'pier' && activeScene === 'letter') ||
              (item.id === 'countdown' && activeScene === 'finale');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectScene(item.id)}
                title={item.label}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#6B122C] text-[#FFE3A8] shadow-[inset_0_0_0_1px_rgba(244,201,122,0.48)]'
                    : 'text-[#FBF3E4]/78 hover:bg-[#261640] hover:text-[#FBF3E4]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive ? 'text-[#FFE3A8]' : 'text-[#F4C97A]/75'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
