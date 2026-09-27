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
  Plus,
  Layers,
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
      color: string;
      border: string;
      bg: string;
    }>;
  }> = [
    {
      category: '1. State Boundaries & Tasks',
      items: [
        {
          type: 'start_end',
          title: 'Start / End',
          desc: 'State boundary (Pre/Post conditions)',
          icon: <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" />,
          color: 'text-emerald-400',
          border: 'border-emerald-800/60 hover:border-emerald-500',
          bg: 'bg-emerald-950/40',
        },
        {
          type: 'process',
          title: 'Process Task',
          desc: 'Standard action or operation',
          icon: <Square className="w-3.5 h-3.5 text-sky-400" />,
          color: 'text-sky-400',
          border: 'border-sky-800/60 hover:border-sky-500',
          bg: 'bg-sky-950/40',
        },
      ],
    },
    {
      category: '2. Logic & Control Patterns',
      items: [
        {
          type: 'decision',
          title: 'Decision Gateway',
          desc: 'Conditional diamond (Binary or Split)',
          icon: <Diamond className="w-3.5 h-3.5 text-amber-400 fill-amber-500/20" />,
          color: 'text-amber-400',
          border: 'border-amber-800/60 hover:border-amber-500',
          bg: 'bg-amber-950/40',
        },
        {
          type: 'loop',
          title: 'Loop & Iteration',
          desc: 'Feedback path with loop limit',
          icon: <Repeat className="w-3.5 h-3.5 text-fuchsia-400" />,
          color: 'text-fuchsia-400',
          border: 'border-fuchsia-800/60 hover:border-fuchsia-500',
          bg: 'bg-fuchsia-950/40',
        },
        {
          type: 'fork_join',
          title: 'Parallel Fork / Join',
          desc: 'Concurrency split & sync threads',
          icon: <GitFork className="w-3.5 h-3.5 text-teal-400" />,
          color: 'text-teal-400',
          border: 'border-teal-800/60 hover:border-teal-500',
          bg: 'bg-teal-950/40',
        },
      ],
    },
    {
      category: '3. Data & State Handling',
      items: [
        {
          type: 'input_output',
          title: 'Input / Output (I/O)',
          desc: 'User entries or generated reports',
          icon: <FileText className="w-3.5 h-3.5 text-indigo-400" />,
          color: 'text-indigo-400',
          border: 'border-indigo-800/60 hover:border-indigo-500',
          bg: 'bg-indigo-950/40',
        },
        {
          type: 'data_store',
          title: 'Data Store (Persistence)',
          desc: 'Databases, ledgers & secure archives',
          icon: <Database className="w-3.5 h-3.5 text-cyan-400" />,
          color: 'text-cyan-400',
          border: 'border-cyan-800/60 hover:border-cyan-500',
          bg: 'bg-cyan-950/40',
        },
        {
          type: 'actor',
          title: 'Swimlane Actor',
          desc: 'Department or stakeholder role',
          icon: <User className="w-3.5 h-3.5 text-violet-400" />,
          color: 'text-violet-400',
          border: 'border-violet-800/60 hover:border-violet-500',
          bg: 'bg-violet-950/40',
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
    <div className="w-64 border-r border-slate-800 bg-slate-900/60 backdrop-blur-md flex flex-col justify-between p-3.5 select-none shrink-0 overflow-y-auto">
      <div className="space-y-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">
            Flowchart Palette
          </span>
          <p className="text-[10px] text-slate-500">
            {canModify
              ? 'Click to add standard flowchart & logic control blocks.'
              : 'Read-only view. Fork this simulation to add or edit blocks.'}
          </p>
        </div>

        {/* Read-Only Notice Banner */}
        {!canModify && (
          <button
            onClick={onForkScene}
            className="w-full p-2.5 rounded-lg bg-amber-950/60 border border-amber-800/80 text-amber-200 text-left hover:bg-amber-900/50 transition-colors flex items-center justify-between group"
          >
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <div className="text-[11px] font-medium leading-tight">
                <div>Locked View</div>
                <div className="text-[10px] text-amber-400/80">Click to Fork & Edit</div>
              </div>
            </div>
            <GitFork className="w-3.5 h-3.5 text-amber-400 opacity-60 group-hover:opacity-100 transition-opacity" />
          </button>
        )}

        {/* Categories */}
        <div className="space-y-3.5">
          {paletteCategories.map((cat, cIdx) => (
            <div key={cIdx} className="space-y-1.5">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider px-1">
                {cat.category}
              </span>
              <div className="space-y-1.5">
                {cat.items.map((item) => (
                  <button
                    key={item.type}
                    onClick={() => handleItemClick(item.type)}
                    className={`w-full p-2 rounded-lg border text-left transition-all flex items-start gap-2.5 group ${item.bg} ${item.border}`}
                  >
                    <div className="p-1 rounded bg-slate-900/80 mt-0.5 shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-semibold ${item.color} truncate`}>
                          {item.title}
                        </span>
                        <Plus className="w-3 h-3 text-slate-500 group-hover:text-white transition-colors shrink-0" />
                      </div>
                      <p className="text-[10px] text-slate-400 leading-tight truncate mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Info Hint */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 text-[10px] text-slate-400 flex items-center gap-1.5">
        <Lightbulb className="w-3 h-3 text-amber-400 shrink-0" />
        <span>Drag wire from node output ports to link logic.</span>
      </div>
    </div>
  );
};
