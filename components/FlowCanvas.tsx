import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Node, Connection, NodeType } from '../types';
import { MessageSquare, Zap, HelpCircle, Activity, GripVertical } from 'lucide-react';

interface FlowCanvasProps {
  nodes: Node[];
  connections: Connection[];
  onNodeSelect: (nodeId: string | null) => void;
  selectedNodeId: string | null;
  onConnectionSelect: (connectionId: string | null) => void;
  selectedConnectionId: string | null;
  onNodesChange: (nodes: Node[]) => void;
  onConnect: (connection: Connection) => void;
  onNodeDragStart?: () => void;
}

const NODE_WIDTH = 260;

const getNodeStyles = (type: NodeType) => {
  switch (type) {
    case 'trigger': return { bg: 'bg-emerald-50', border: 'border-emerald-200', iconBg: 'bg-emerald-500', text: 'text-emerald-700' };
    case 'message': return { bg: 'bg-blue-50', border: 'border-blue-200', iconBg: 'bg-blue-500', text: 'text-blue-700' };
    case 'question': return { bg: 'bg-amber-50', border: 'border-amber-200', iconBg: 'bg-amber-500', text: 'text-amber-700' };
    case 'action': return { bg: 'bg-purple-50', border: 'border-purple-200', iconBg: 'bg-purple-500', text: 'text-purple-700' };
    default: return { bg: 'bg-slate-50', border: 'border-slate-200', iconBg: 'bg-slate-500', text: 'text-slate-700' };
  }
};

const getNodeIcon = (type: NodeType) => {
  switch (type) {
    case 'trigger': return <Zap className="w-3.5 h-3.5 text-white" />;
    case 'message': return <MessageSquare className="w-3.5 h-3.5 text-white" />;
    case 'question': return <HelpCircle className="w-3.5 h-3.5 text-white" />;
    case 'action': return <Activity className="w-3.5 h-3.5 text-white" />;
    default: return <MessageSquare className="w-3.5 h-3.5 text-white" />;
  }
};

const FlowCanvas: React.FC<FlowCanvasProps> = ({ 
  nodes, 
  connections, 
  onNodeSelect, 
  selectedNodeId,
  onConnectionSelect,
  selectedConnectionId,
  onNodesChange,
  onConnect,
  onNodeDragStart
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragNodeId, setDragNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [linkingSource, setLinkingSource] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [hoveredConnectionId, setHoveredConnectionId] = useState<string | null>(null);

  // Handle Node Dragging
  const handleNodeMouseDown = (e: React.MouseEvent, node: Node) => {
    e.stopPropagation();
    
    if (onNodeDragStart) onNodeDragStart();

    onNodeSelect(node.id);
    onConnectionSelect(null); // Deselect connection
    setIsDragging(true);
    setDragNodeId(node.id);
    setDragOffset({
      x: e.clientX - node.x,
      y: e.clientY - node.y
    });
  };

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const canvasRect = canvasRef.current?.getBoundingClientRect();
    if (!canvasRect) return;
    
    const relativeX = e.clientX - canvasRect.left;
    const relativeY = e.clientY - canvasRect.top;
    setMousePos({ x: relativeX, y: relativeY });

    if (isDragging && dragNodeId) {
      const updatedNodes = nodes.map(node => {
        if (node.id === dragNodeId) {
          return {
            ...node,
            x: e.clientX - dragOffset.x,
            y: e.clientY - dragOffset.y
          };
        }
        return node;
      });
      onNodesChange(updatedNodes);
    }
  }, [isDragging, dragNodeId, dragOffset, nodes, onNodesChange]);

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragNodeId(null);
    setLinkingSource(null);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    // Clear selections if clicking background
    // Stop propagation is handled in children
    onNodeSelect(null);
    onConnectionSelect(null);
  };

  // Connection Linking
  const handlePortMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setLinkingSource(nodeId);
  };

  const handlePortMouseUp = (e: React.MouseEvent, targetNodeId: string) => {
    e.stopPropagation();
    if (linkingSource && linkingSource !== targetNodeId) {
      const newConnection: Connection = {
        id: `c-${Date.now()}`,
        source: linkingSource,
        target: targetNodeId
      };
      onConnect(newConnection);
    }
    setLinkingSource(null);
  };

  // Render Bezier Curves
  const renderConnection = (conn: Connection) => {
    const sourceNode = nodes.find(n => n.id === conn.source);
    const targetNode = nodes.find(n => n.id === conn.target);
    if (!sourceNode || !targetNode) return null;

    // Adjust start/end points to center of handles
    const sx = sourceNode.x + NODE_WIDTH + 6; // Right handle
    const sy = sourceNode.y + 42; // Vertically centered roughly in header area
    const tx = targetNode.x - 6; // Left handle
    const ty = targetNode.y + 42;

    // Enhanced Curvature Calculation
    const deltaX = Math.abs(tx - sx);
    // If nodes are vertically close/aligned but horizontally distant, curve nicely.
    // If nodes are horizontally close, we need to push the curve out more to avoid straight lines cutting through things.
    // Math.max(deltaX * 0.5, 100) ensures that even if deltaX is 0 (vertical line), we still curve out by 100px.
    const controlPointOffset = Math.max(deltaX * 0.5, 100);
    
    const pathD = `M ${sx} ${sy} C ${sx + controlPointOffset} ${sy}, ${tx - controlPointOffset} ${ty}, ${tx} ${ty}`;

    const isHovered = hoveredConnectionId === conn.id;
    const isSelected = selectedConnectionId === conn.id;

    // Determine color
    let strokeColor = "#94a3b8"; // slate-400
    if (isSelected) strokeColor = "#f59e0b"; // amber-500
    else if (isHovered) strokeColor = "#6366f1"; // indigo-500

    return (
      <g 
        key={conn.id} 
        className="group cursor-pointer"
        onMouseEnter={() => setHoveredConnectionId(conn.id)}
        onMouseLeave={() => setHoveredConnectionId(null)}
        onClick={(e) => {
            e.stopPropagation();
            onConnectionSelect(conn.id);
            onNodeSelect(null);
        }}
      >
        {/* Invisible wider stroke for easier selection */}
        <path d={pathD} stroke="transparent" strokeWidth="20" fill="none" />
        
        {/* Visible stroke */}
        <path 
          d={pathD} 
          stroke={strokeColor}
          strokeWidth={isSelected || isHovered ? "3" : "2"} 
          fill="none" 
          className="transition-all duration-300 ease-in-out"
          style={{ 
              filter: isSelected 
                ? "drop-shadow(0 0 4px rgba(245, 158, 11, 0.6))" 
                : isHovered 
                    ? "drop-shadow(0 0 4px rgba(99, 102, 241, 0.4))" 
                    : "none" 
          }}
        />
        
        {/* Animated flow particle on hover */}
        {(isHovered || isSelected) && (
            <circle r="3" fill={isSelected ? "#fbbf24" : "#818cf8"}>
                <animateMotion dur="1s" repeatCount="indefinite" path={pathD} />
            </circle>
        )}

        {/* End arrow/dot */}
        <circle 
            cx={tx} 
            cy={ty} 
            r={isSelected || isHovered ? "5" : "3"} 
            fill={strokeColor}
            className="transition-all duration-300"
        />
        
        {conn.label && (
           <foreignObject x={(sx+tx)/2 - 50} y={(sy+ty)/2 - 14} width="100" height="28" style={{pointerEvents: 'none'}}>
              <div className="flex justify-center items-center h-full">
                 <span className={`text-[10px] px-2 py-0.5 rounded-full shadow-sm font-medium border transition-all duration-300 truncate max-w-[90px] ${
                     isSelected
                        ? 'bg-amber-50 border-amber-200 text-amber-700 scale-110 shadow-md ring-1 ring-amber-100'
                        : isHovered 
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700 scale-110 shadow-md ring-1 ring-indigo-100' 
                            : 'bg-white border-slate-200 text-slate-500'
                 }`}>
                   {conn.label}
                 </span>
              </div>
           </foreignObject>
        )}
      </g>
    );
  };

  const renderTempLine = () => {
    if (!linkingSource) return null;
    const sourceNode = nodes.find(n => n.id === linkingSource);
    if (!sourceNode) return null;

    const sx = sourceNode.x + NODE_WIDTH + 6;
    const sy = sourceNode.y + 42;
    
    // Simple Bezier for temp line
    const tx = mousePos.x;
    const ty = mousePos.y;
    const deltaX = Math.abs(tx - sx);
    const controlPointOffset = Math.max(deltaX * 0.5, 50);
    const pathD = `M ${sx} ${sy} C ${sx + controlPointOffset} ${sy}, ${tx - controlPointOffset} ${ty}, ${tx} ${ty}`;
    
    return (
      <g>
        <path d={pathD} stroke="#6366f1" strokeWidth="2" strokeDasharray="5,5" fill="none" className="animate-pulse" />
        <circle cx={tx} cy={ty} r="4" fill="#6366f1" />
      </g>
    );
  };

  return (
    <div 
      className="w-full h-full relative overflow-hidden dot-pattern cursor-grab active:cursor-grabbing"
      ref={canvasRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onClick={handleCanvasClick}
    >
      {/* SVG Layer */}
      <svg className="absolute inset-0 w-full h-full">
        {connections.map(renderConnection)}
        {renderTempLine()}
      </svg>

      {/* Nodes */}
      {nodes.map(node => {
        const styles = getNodeStyles(node.type);
        const isSelected = selectedNodeId === node.id;
        // Check if this node is the target of the currently hovered connection
        const isTargetOfHovered = connections.find(c => c.id === hoveredConnectionId)?.target === node.id;
        
        return (
          <div
            key={node.id}
            className={`absolute flex flex-col rounded-2xl bg-white transition-all duration-300 group
              ${isSelected 
                ? 'ring-2 ring-indigo-500 shadow-2xl scale-[1.01] z-20' 
                : isTargetOfHovered
                  ? 'ring-2 ring-indigo-400 ring-offset-2 shadow-xl scale-105 border-indigo-300 z-10' 
                  : 'shadow-md hover:shadow-xl border border-slate-100 z-10'}
            `}
            style={{
              left: node.x,
              top: node.y,
              width: NODE_WIDTH,
            }}
            onMouseDown={(e) => handleNodeMouseDown(e, node)}
            onClick={(e) => e.stopPropagation()} // Prevent canvas click clearing selection
          >
            {/* Header */}
            <div className={`px-4 py-3 rounded-t-2xl border-b flex items-center justify-between ${styles.bg} ${styles.border}`}>
                <div className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shadow-sm ${styles.iconBg}`}>
                        {getNodeIcon(node.type)}
                    </div>
                    <div>
                        <h3 className={`text-xs font-bold uppercase tracking-wider ${styles.text}`}>
                            {node.type}
                        </h3>
                    </div>
                </div>
                <GripVertical className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-50 transition-opacity" />
            </div>
            
            {/* Body */}
            <div className={`p-4 bg-white rounded-b-2xl ${isTargetOfHovered ? 'bg-indigo-50/10' : ''}`}>
                <p className="text-slate-900 font-semibold text-sm mb-1.5 truncate pr-2">
                    {node.data.label}
                </p>
                <div className="text-slate-500 text-xs leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-mono">
                    {node.data.content ? (
                      <span className="line-clamp-3">{node.data.content}</span>
                    ) : (
                      <span className="italic opacity-50">Empty content...</span>
                    )}
                </div>

                {node.data.options && node.data.options.length > 0 && (
                     <div className="mt-3 flex flex-wrap gap-1.5">
                        {node.data.options.slice(0, 4).map((opt, i) => (
                            <span key={i} className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md font-medium border border-indigo-100">
                                {opt}
                            </span>
                        ))}
                        {node.data.options.length > 4 && (
                           <span className="text-[10px] bg-slate-50 text-slate-500 px-2 py-1 rounded-md border border-slate-100">+more</span>
                        )}
                     </div>
                )}
            </div>

            {/* Input Port (Left) */}
            {node.type !== 'trigger' && (
                <div 
                    className="absolute left-[-6px] top-[42px] w-3 h-3 bg-white border-2 border-slate-400 rounded-full hover:border-indigo-500 hover:scale-150 transition shadow-sm z-20"
                    onMouseUp={(e) => handlePortMouseUp(e, node.id)}
                    title="Connect Input"
                />
            )}

            {/* Output Port (Right) */}
             <div 
                className="absolute right-[-6px] top-[42px] w-3 h-3 bg-white border-2 border-slate-400 rounded-full hover:bg-indigo-500 hover:border-indigo-500 hover:scale-150 cursor-crosshair transition shadow-sm z-20"
                onMouseDown={(e) => handlePortMouseDown(e, node.id)}
                title="Connect Output"
            />
          </div>
        );
      })}
    </div>
  );
};

export default FlowCanvas;