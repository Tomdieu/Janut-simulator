import React from 'react';
import {
  Play,
  Square,
  Diamond,
  Repeat,
  FileText,
  Database,
  GitFork,
  User,
  Globe,
  Plus,
  Lightbulb,
  Lock,
} from 'lucide-react';
import { FlowNodeType } from '../../types/flow';

interface PaletteToolbarProps {
  onAddNode: (type: FlowNodeType) => void;
  canModify?: boolean;
  onForkScene?: () => void;
}

export const PaletteToolbar: React.FC<PaletteToolbarProps> = ({
  onAddNode,
  canModify = true,
  onForkScene,
}) => {
  const paletteCategories: Array<{
    category: string;
    items: Array<{
      type: FlowNodeType;
      title: string;
      desc: string;
      icon: React.ReactNode;
    }>;
  }> = [
    {
      category: 'Boundaries & tasks',
      items: [
        {
          type: 'start_end',
          title: 'Start / End',
          desc: 'Pre and post conditions',
          icon: <Play className="w-3.5 h-3.5 text-ok" />,
        },
        {
          type: 'process',
          title: 'Process',
          desc: 'Run one or more operations',
          icon: <Square className="w-3.5 h-3.5 text-accent" />,
        },
      ],
    },
    {
      category: 'Logic & control',
      items: [
        {
          type: 'decision',
          title: 'Decision',
          desc: 'Binary, threshold or split',
          icon: <Diamond className="w-3.5 h-3.5 text-warn" />,
        },
        {
          type: 'loop',
          title: 'Loop',
          desc: 'Feedback path with a limit',
          icon: <Repeat className="w-3.5 h-3.5 text-[#7c3aed]" />,
        },
        {
          type: 'fork_join',
          title: 'Fork / Join',
          desc: 'Parallel split and sync',
          icon: <GitFork className="w-3.5 h-3.5 text-[#0f766e]" />,
        },
      ],
    },
    {
      category: 'Data & state',
      items: [
        {
          type: 'input_output',
          title: 'Input / Output',
          desc: 'User entry or report',
          icon: <FileText className="w-3.5 h-3.5 text-[#4338ca]" />,
        },
        {
          type: 'data_store',
          title: 'Data store',
          desc: 'State, database or store',
          icon: <Database className="w-3.5 h-3.5 text-[#0e7490]" />,
        },
        {
          type: 'http_request',
          title: 'HTTP request',
          desc: 'Call an API and read the response',
          icon: <Globe className="w-3.5 h-3.5 text-[#0369a1]" />,
        },
        {
          type: 'actor',
          title: 'Actor',
          desc: 'Person or department',
          icon: <User className="w-3.5 h-3.5 text-muted" />,
        },
      ],
    },
  ];

  const handleItemClick = (type: FlowNodeType) => {
    if (!canModify) {
      onForkScene?.();
      return;
    }
    onAddNode(type);
  };

  return (
    <aside
      data-tour="palette"
      className="w-56 border-r border-line bg-panel flex flex-col justify-between py-3 select-none shrink-0 overflow-y-auto"
    >
      <div>
        <div className="px-4 pb-3 mb-1">
          <div className="text-[13px] font-medium">Palette</div>
          <p className="text-[11.5px] text-muted mt-0.5 leading-snug">
            {canModify ? 'Click a block to add it to the canvas.' : 'Read-only. Fork to edit blocks.'}
          </p>
        </div>

        {!canModify && (
          <div className="px-3 mb-3">
            <button
              onClick={onForkScene}
              className="w-full p-2.5 rounded-md bg-warn-soft border border-[#ecd3a1] text-left hover:bg-[#fbedd2] transition-colors"
            >
              <div className="flex items-center gap-2 text-warn">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[12px] font-medium">Locked view</span>
              </div>
              <div className="text-[11px] text-warn/80 mt-0.5 pl-[22px]">Click to fork and edit</div>
            </button>
          </div>
        )}

        <div className="space-y-4">
          {paletteCategories.map((cat) => (
            <div key={cat.category}>
              <div className="px-4 mb-1.5 ds-eyebrow !text-[10px]">{cat.category}</div>
              <div className="flex flex-col">
                {cat.items.map((item) => (
                  <button
                    key={item.type}
                    onClick={() => handleItemClick(item.type)}
                    className="group flex items-start gap-2.5 px-4 py-2 text-left hover:bg-inset transition-colors"
                  >
                    <span className="w-6 h-6 rounded-[5px] border border-line bg-subtle flex items-center justify-center shrink-0 mt-px group-hover:bg-panel">
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-ink truncate">
                          {item.title}
                        </span>
                        <Plus className="w-3 h-3 text-faint opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </span>
                      <span className="block text-[11px] text-muted truncate mt-0.5">
                        {item.desc}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-4 mt-4 pt-3 border-t border-line text-[11px] text-muted flex items-start gap-1.5 leading-snug">
        <Lightbulb className="w-3 h-3 text-faint shrink-0 mt-0.5" />
        <span>Drag from an output port to an input port to link blocks.</span>
      </div>
    </aside>
  );
};
