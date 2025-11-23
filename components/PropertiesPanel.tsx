import React from 'react';
import { Node, Connection } from '../types';
import { Trash2, Type, MessageSquare, Tag, List, Link as LinkIcon } from 'lucide-react';

interface PropertiesPanelProps {
  node: Node | null;
  connection: Connection | null;
  onUpdateNode: (updatedNode: Node) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateConnection: (updatedConnection: Connection) => void;
  onDeleteConnection: (connectionId: string) => void;
}

const PropertiesPanel: React.FC<PropertiesPanelProps> = ({ 
    node, 
    connection, 
    onUpdateNode, 
    onDeleteNode,
    onUpdateConnection,
    onDeleteConnection
}) => {
  
  if (connection) {
    return (
        <div className="w-[320px] bg-white border-l border-slate-200 flex flex-col h-full shadow-lg z-30 shrink-0">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white">
            <div>
                <h2 className="font-bold text-slate-900 text-lg">Configuration</h2>
                <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Connection
                    </span>
                </div>
            </div>
          </div>
    
          <div className="p-6 space-y-6 flex-1 overflow-y-auto">
             <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 mb-4">
                 <div className="flex items-center gap-3 mb-2">
                     <LinkIcon className="w-5 h-5 text-amber-600" />
                     <h3 className="font-semibold text-amber-900 text-sm">Flow Path</h3>
                 </div>
                 <p className="text-xs text-amber-700 leading-relaxed">
                     You are editing a connection between two nodes. Add a label to define the condition (e.g., "Yes", "Confirmed").
                 </p>
             </div>

            {/* Label Field */}
            <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    Connection Label
                </label>
                <input 
                    type="text" 
                    value={connection.label || ''}
                    onChange={(e) => onUpdateConnection({...connection, label: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all placeholder-slate-400 font-medium"
                    placeholder="e.g. Yes"
                    autoFocus
                />
            </div>
          </div>
    
          <div className="p-6 border-t border-slate-100 bg-slate-50">
            <button 
                onClick={() => onDeleteConnection(connection.id)}
                className="w-full flex items-center justify-center gap-2 text-red-600 border border-red-200 bg-white hover:bg-red-50 hover:border-red-300 py-2.5 rounded-lg transition-all text-sm font-medium shadow-sm hover:shadow"
            >
                <Trash2 className="w-4 h-4" />
                Delete Connection
            </button>
          </div>
        </div>
      );
  }

  if (!node) {
    return (
      <div className="w-[320px] bg-white border-l border-slate-200 flex flex-col items-center justify-center text-center p-8 text-slate-400 shrink-0">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
             <MessageSquare className="w-8 h-8 text-slate-300" />
        </div>
        <h3 className="text-slate-700 font-semibold mb-1">No Selection</h3>
        <p className="text-sm">Click on any node or connection to edit its properties.</p>
      </div>
    );
  }

  const handleChange = (field: string, value: any) => {
    onUpdateNode({
      ...node,
      data: {
        ...node.data,
        [field]: value
      }
    });
  };

  const handleOptionsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const opts = e.target.value.split(',').map(s => s.trim()).filter(s => s !== '');
    handleChange('options', opts);
  };

  return (
    <div className="w-[320px] bg-white border-l border-slate-200 flex flex-col h-full shadow-lg z-30 shrink-0">
      <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white">
        <div>
            <h2 className="font-bold text-slate-900 text-lg">Configuration</h2>
            <div className="flex items-center gap-1.5 mt-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {node.type} Node
                </span>
            </div>
        </div>
      </div>

      <div className="p-6 space-y-6 flex-1 overflow-y-auto">
        
        {/* Label Field */}
        <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                <Tag className="w-3 h-3" />
                Node Label
            </label>
            <input 
                type="text" 
                value={node.data.label}
                onChange={(e) => handleChange('label', e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder-slate-400 font-medium"
            />
        </div>

        {/* Content Field */}
        <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                <Type className="w-3 h-3" />
                {node.type === 'trigger' ? 'Trigger Keyword' : 'Message Text'}
            </label>
            <textarea 
                rows={5}
                value={node.data.content}
                onChange={(e) => handleChange('content', e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none placeholder-slate-400 leading-relaxed"
                placeholder={node.type === 'trigger' ? "e.g., START, HELP" : "Type your message content here..."}
            />
            <p className="text-[11px] text-slate-400">
                {node.type === 'trigger' 
                    ? "This exact keyword will start the conversation."
                    : "Supports basic markdown and emojis."}
            </p>
        </div>

        {/* Question Options */}
        {(node.type === 'question' || node.type === 'message') && (
            <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                    <List className="w-3 h-3" />
                    Quick Replies
                </label>
                <input 
                    type="text" 
                    value={node.data.options?.join(', ') || ''}
                    onChange={handleOptionsChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder-slate-400"
                    placeholder="e.g. Yes, No, Maybe"
                />
                <div className="flex flex-wrap gap-1 mt-2">
                     {node.data.options?.map((opt, i) => (
                         <span key={i} className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-1 rounded border border-indigo-100">
                             {opt}
                         </span>
                     ))}
                </div>
            </div>
        )}

         {/* Variable Name */}
         {node.type === 'question' && (
            <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase">Save to Variable</label>
                <div className="flex items-center group">
                    <span className="bg-slate-100 border border-slate-200 border-r-0 text-slate-500 px-3 py-2 rounded-l-lg text-sm font-mono group-focus-within:border-indigo-500 group-focus-within:bg-indigo-50 transition-colors">@</span>
                    <input 
                        type="text" 
                        value={node.data.variable || ''}
                        onChange={(e) => handleChange('variable', e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-r-lg px-3 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono"
                        placeholder="email_address"
                    />
                </div>
            </div>
        )}
      </div>

      <div className="p-6 border-t border-slate-100 bg-slate-50">
        <button 
            onClick={() => onDeleteNode(node.id)}
            className="w-full flex items-center justify-center gap-2 text-red-600 border border-red-200 bg-white hover:bg-red-50 hover:border-red-300 py-2.5 rounded-lg transition-all text-sm font-medium shadow-sm hover:shadow"
        >
            <Trash2 className="w-4 h-4" />
            Delete Node
        </button>
      </div>
    </div>
  );
};

export default PropertiesPanel;