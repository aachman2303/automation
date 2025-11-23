import React, { useState, useEffect, useCallback } from 'react';
import FlowCanvas from './components/FlowCanvas';
import ChatPreview from './components/ChatPreview';
import PropertiesPanel from './components/PropertiesPanel';
import AICreatorModal from './components/AICreatorModal';
import { Node, Connection, FlowState, NodeType } from './types';
import { MessageCircle, Play, Sparkles, Settings, Zap, Users, BarChart3, Undo, Redo, Share2, Layers, MousePointer2, Layout } from 'lucide-react';

const INITIAL_FLOW: FlowState = {
  nodes: [
    { id: 'start', type: 'trigger', x: 400, y: 50, data: { label: 'Start Trigger', content: 'START' } },
    { id: 'welcome', type: 'message', x: 400, y: 200, data: { label: 'Welcome Message', content: 'Welcome to our service! How can we help you today?', options: ['Pricing', 'Support'] } }
  ],
  connections: [
    { id: 'c1', source: 'start', target: 'welcome' }
  ]
};

const App: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>(INITIAL_FLOW.nodes);
  const [connections, setConnections] = useState<Connection[]>(INITIAL_FLOW.connections);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  const [history, setHistory] = useState<{ past: FlowState[]; future: FlowState[] }>({
    past: [],
    future: []
  });

  const selectedNode = nodes.find(n => n.id === selectedNodeId) || null;
  const selectedConnection = connections.find(c => c.id === selectedConnectionId) || null;

  const saveHistory = useCallback(() => {
    setHistory(prev => {
      const last = prev.past[prev.past.length - 1];
      if (last && last.nodes === nodes && last.connections === connections) {
        return prev;
      }
      return {
        past: [...prev.past, { nodes, connections }],
        future: []
      };
    });
  }, [nodes, connections]);

  const undo = useCallback(() => {
    if (history.past.length === 0) return;

    const previous = history.past[history.past.length - 1];
    const newPast = history.past.slice(0, -1);

    setHistory({
      past: newPast,
      future: [{ nodes, connections }, ...history.future]
    });

    setNodes(previous.nodes);
    setConnections(previous.connections);
  }, [history, nodes, connections]);

  const redo = useCallback(() => {
    if (history.future.length === 0) return;

    const next = history.future[0];
    const newFuture = history.future.slice(1);

    setHistory({
      past: [...history.past, { nodes, connections }],
      future: newFuture
    });

    setNodes(next.nodes);
    setConnections(next.connections);
  }, [history, nodes, connections]);

  // Auto Layout Algorithm
  const autoLayout = useCallback(() => {
    saveHistory();

    const NODE_WIDTH = 300; // Node width + spacing
    const LEVEL_HEIGHT = 180; // Vertical spacing

    // 1. Build Adjacency List
    const adjacency: Record<string, string[]> = {};
    const incomingCount: Record<string, number> = {};
    
    nodes.forEach(n => {
      adjacency[n.id] = [];
      incomingCount[n.id] = 0;
    });

    connections.forEach(c => {
      if (adjacency[c.source]) adjacency[c.source].push(c.target);
      if (incomingCount[c.target] !== undefined) incomingCount[c.target]++;
    });

    // 2. Determine Levels using BFS
    const levels: Record<string, number> = {};
    const visited = new Set<string>();
    
    // Prioritize Triggers as roots, then nodes with 0 incoming
    let roots = nodes.filter(n => n.type === 'trigger');
    if (roots.length === 0) roots = nodes.filter(n => incomingCount[n.id] === 0);
    // Fallback for cycles: just take first node
    if (roots.length === 0 && nodes.length > 0) roots = [nodes[0]];

    const queue: { id: string; level: number }[] = [];

    // Initialize BFS with roots
    roots.forEach(r => {
      if (!visited.has(r.id)) {
        visited.add(r.id);
        levels[r.id] = 0;
        queue.push({ id: r.id, level: 0 });
      }
    });

    // Run BFS
    while (queue.length > 0) {
      const { id, level } = queue.shift()!;
      const neighbors = adjacency[id] || [];
      
      neighbors.forEach(targetId => {
        if (!visited.has(targetId)) {
          visited.add(targetId);
          levels[targetId] = level + 1;
          queue.push({ id: targetId, level: level + 1 });
        }
      });
    }

    // Handle disconnected nodes (put them at the bottom or separate level 0)
    nodes.forEach(n => {
      if (!visited.has(n.id)) {
        levels[n.id] = 0; // Default to top or find a better place
      }
    });

    // 3. Position Nodes based on Levels
    const nodesByLevel: Record<number, Node[]> = {};
    let maxLevel = 0;
    
    nodes.forEach(n => {
      const lvl = levels[n.id];
      if (!nodesByLevel[lvl]) nodesByLevel[lvl] = [];
      nodesByLevel[lvl].push(n);
      maxLevel = Math.max(maxLevel, lvl);
    });

    const newNodes = nodes.map(node => {
      const level = levels[node.id];
      const nodesInLevel = nodesByLevel[level];
      const indexInLevel = nodesInLevel.findIndex(n => n.id === node.id);
      
      const rowWidth = nodesInLevel.length * NODE_WIDTH;
      // Center the row around x=400 (canvas center-ish)
      const startX = 400 - (rowWidth / 2) + (NODE_WIDTH / 2);
      
      return {
        ...node,
        x: startX + (indexInLevel * NODE_WIDTH) - 130, // -130 to center the node visual (width 260/2)
        y: 50 + (level * LEVEL_HEIGHT)
      };
    });

    setNodes(newNodes);
  }, [nodes, connections, saveHistory]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInputActive = activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement;

      if (isInputActive) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
          if (selectedNodeId) deleteNode(selectedNodeId);
          if (selectedConnectionId) deleteConnection(selectedConnectionId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selectedNodeId, selectedConnectionId]);

  const handleNodesChange = (updatedNodes: Node[]) => {
    setNodes(updatedNodes);
  };

  const handleConnect = (connection: Connection) => {
    if (!connections.some(c => c.source === connection.source && c.target === connection.target)) {
      saveHistory();
      setConnections([...connections, connection]);
    }
  };

  const updateNode = (updatedNode: Node) => {
    saveHistory();
    setNodes(nodes.map(n => n.id === updatedNode.id ? updatedNode : n));
  };

  const deleteNode = (nodeId: string) => {
    saveHistory();
    setNodes(nodes.filter(n => n.id !== nodeId));
    setConnections(connections.filter(c => c.source !== nodeId && c.target !== nodeId));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const updateConnection = (updatedConnection: Connection) => {
    saveHistory();
    setConnections(connections.map(c => c.id === updatedConnection.id ? updatedConnection : c));
  };

  const deleteConnection = (connectionId: string) => {
    saveHistory();
    setConnections(connections.filter(c => c.id !== connectionId));
    if (selectedConnectionId === connectionId) setSelectedConnectionId(null);
  }

  const addNode = (type: NodeType) => {
    saveHistory();
    const id = `node-${Date.now()}`;
    const newNode: Node = {
      id,
      type,
      x: 400 + (Math.random() * 50 - 25), // Center spawn roughly
      y: 200 + (Math.random() * 50 - 25),
      data: {
        label: `New ${type}`,
        content: type === 'trigger' ? 'KEYWORD' : 'New message text...',
        options: []
      }
    };
    setNodes([...nodes, newNode]);
    setSelectedNodeId(id);
    setSelectedConnectionId(null);
  };

  const handleAIFlowGenerated = (flow: FlowState) => {
    saveHistory();
    setNodes(flow.nodes);
    setConnections(flow.connections);
    setSelectedNodeId(null);
    setSelectedConnectionId(null);
  };

  const handleNodeSelect = (id: string | null) => {
      setSelectedNodeId(id);
      setSelectedConnectionId(null);
  };

  const handleConnectionSelect = (id: string | null) => {
      setSelectedConnectionId(id);
      setSelectedNodeId(null);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      
      {/* Header */}
      <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 flex items-center justify-between z-40 relative">
        <div className="flex items-center gap-3">
           <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
             <Layers className="w-5 h-5" />
           </div>
           <div>
             <h1 className="font-bold text-lg text-slate-800 tracking-tight leading-none">SocialFlow</h1>
             <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider mt-0.5">Automated Chat Builder</p>
           </div>
        </div>

        <div className="flex items-center gap-3">
           
           {/* History */}
           <div className="flex bg-slate-100 rounded-lg p-1 mr-3 border border-slate-200">
             <button onClick={undo} disabled={history.past.length === 0} className="p-1.5 rounded hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent transition text-slate-600" title="Undo">
               <Undo className="w-4 h-4" />
             </button>
             <button onClick={redo} disabled={history.future.length === 0} className="p-1.5 rounded hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent transition text-slate-600" title="Redo">
               <Redo className="w-4 h-4" />
             </button>
           </div>

           <button 
             onClick={autoLayout}
             className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 hover:text-indigo-600 transition-all font-medium text-sm mr-2"
             title="Organize Flow"
           >
             <Layout className="w-4 h-4" />
             <span className="hidden xl:inline">Auto Layout</span>
           </button>

           <button 
             onClick={() => setIsAIModalOpen(true)}
             className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-lg hover:shadow-lg hover:shadow-indigo-200 hover:-translate-y-0.5 transition-all duration-200 font-medium text-sm"
           >
             <Sparkles className="w-4 h-4" />
             <span className="hidden sm:inline">AI Generate</span>
           </button>
           
           <button 
             onClick={() => setShowPreview(!showPreview)}
             className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 font-medium text-sm border
                ${showPreview 
                  ? 'bg-slate-800 text-white border-slate-800 shadow-lg' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}
             `}
           >
             <Play className="w-4 h-4 fill-current" />
             <span className="hidden sm:inline">Preview</span>
           </button>

           <div className="h-6 w-px bg-slate-200 mx-1"></div>
           
           <button className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 transition">
             <div className="w-5 h-5 bg-gradient-to-r from-pink-500 to-orange-400 rounded-full"></div>
             <span className="text-xs font-semibold text-slate-600">Admin</span>
           </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
         {/* Floating Toolbar */}
         <div className="absolute left-6 top-6 bottom-6 flex flex-col justify-center pointer-events-none z-30">
            <aside className="bg-white/90 backdrop-blur border border-slate-200/60 rounded-2xl flex flex-col items-center py-4 gap-4 shadow-2xl shadow-slate-200/50 pointer-events-auto w-16">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 rotate-180" style={{writingMode: 'vertical-rl'}}>Tools</div>
                <ToolbarButton icon={<Zap />} label="Trigger" onClick={() => addNode('trigger')} color="bg-emerald-100 text-emerald-600" />
                <ToolbarButton icon={<MessageCircle />} label="Msg" onClick={() => addNode('message')} color="bg-blue-100 text-blue-600" />
                <ToolbarButton icon={<Users />} label="Ask" onClick={() => addNode('question')} color="bg-amber-100 text-amber-600" />
                <ToolbarButton icon={<BarChart3 />} label="Act" onClick={() => addNode('action')} color="bg-purple-100 text-purple-600" />
                <div className="flex-1"></div>
                <div className="w-8 h-px bg-slate-200 my-2"></div>
                <button className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-600 transition">
                    <MousePointer2 className="w-5 h-5" />
                </button>
            </aside>
         </div>

         {/* Canvas Area */}
         <main className="flex-1 relative bg-slate-50">
            <FlowCanvas 
              nodes={nodes} 
              connections={connections} 
              onNodeSelect={handleNodeSelect}
              selectedNodeId={selectedNodeId}
              onConnectionSelect={handleConnectionSelect}
              selectedConnectionId={selectedConnectionId}
              onNodesChange={handleNodesChange}
              onConnect={handleConnect}
              onNodeDragStart={saveHistory}
            />
         </main>

         {/* Right Sidebar Area */}
         <div className="flex h-full z-30 shadow-2xl shadow-slate-300 transition-all duration-300 ease-in-out transform translate-x-0">
            {showPreview && <ChatPreview flow={{nodes, connections}} />}
            <PropertiesPanel 
              node={selectedNode}
              connection={selectedConnection}
              onUpdateNode={updateNode} 
              onDeleteNode={deleteNode}
              onUpdateConnection={updateConnection}
              onDeleteConnection={deleteConnection}
            />
         </div>
      </div>

      <AICreatorModal 
        isOpen={isAIModalOpen} 
        onClose={() => setIsAIModalOpen(false)} 
        onFlowGenerated={handleAIFlowGenerated}
      />
    </div>
  );
};

// Helper for toolbar
const ToolbarButton = ({ icon, label, onClick, color }: any) => (
  <button 
    onClick={onClick}
    className="group relative flex items-center justify-center w-10 h-10 rounded-xl hover:scale-110 transition-all duration-200"
    title={label}
  >
    <div className={`absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${color} bg-opacity-20`}></div>
    <div className={`relative z-10 w-10 h-10 flex items-center justify-center rounded-xl ${color}`}>
        {React.cloneElement(icon, { size: 20 })}
    </div>
    
    {/* Tooltip */}
    <span className="absolute left-14 bg-slate-800 text-white text-xs font-medium px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-lg">
        Add {label}
    </span>
  </button>
);

export default App;