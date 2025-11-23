import React, { useState, useEffect, useRef } from 'react';
import { FlowState, Node, Connection } from '../types';
import { Send, Smartphone, RefreshCw, Wifi, Battery, Signal } from 'lucide-react';

interface ChatPreviewProps {
  flow: FlowState;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  options?: string[];
}

const ChatPreview: React.FC<ChatPreviewProps> = ({ flow }) => {
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const restart = () => {
    setHistory([]);
    const trigger = flow.nodes.find(n => n.type === 'trigger');
    if (trigger) {
      setHistory([{ 
        id: 'init', 
        sender: 'user', 
        text: trigger.data.content 
      }]);
      processNode(trigger.id);
    } else {
        setHistory([{id: 'err', sender: 'bot', text: "No trigger node found."}]);
    }
  };

  useEffect(() => {
    restart();
  }, [flow]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isTyping]);

  const processNode = (nodeId: string) => {
    const node = flow.nodes.find(n => n.id === nodeId);
    if (!node) return;

    const outgoingEdges = flow.connections.filter(c => c.source === nodeId);
    
    if (node.type === 'trigger') {
        if (outgoingEdges.length > 0) {
            setTimeout(() => processNode(outgoingEdges[0].target), 500);
        }
        return;
    }

    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      
      const newMsg: ChatMessage = {
        id: Date.now().toString(),
        sender: 'bot',
        text: node.data.content,
        options: node.data.options
      };
      
      setHistory(prev => [...prev, newMsg]);
      setCurrentNodeId(node.id);

      if ((!node.data.options || node.data.options.length === 0) && outgoingEdges.length > 0) {
           setTimeout(() => processNode(outgoingEdges[0].target), 1200);
      }
    }, 1000);
  };

  const handleOptionClick = (option: string) => {
    setHistory(prev => [...prev, { id: Date.now().toString(), sender: 'user', text: option }]);
    
    const outgoingEdges = flow.connections.filter(c => c.source === currentNodeId);
    const match = outgoingEdges.find(e => e.label?.toLowerCase() === option.toLowerCase());
    const fallback = outgoingEdges.find(e => !e.label);
    const nextEdge = match || fallback;

    if (nextEdge) {
        processNode(nextEdge.target);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 border-l border-slate-200 shadow-xl w-[380px] shrink-0 z-30 relative">
      
      {/* Top Controls */}
      <div className="bg-white p-3 border-b border-slate-200 flex justify-between items-center z-10">
        <h3 className="font-bold text-slate-700 text-sm flex items-center gap-2">
            Preview Mode
        </h3>
        <button onClick={restart} className="text-slate-400 hover:text-indigo-600 transition p-1.5 rounded-md hover:bg-slate-50" title="Restart Preview">
            <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Phone Mockup Container */}
      <div className="flex-1 p-4 bg-slate-100 flex items-center justify-center overflow-hidden">
        
        <div className="w-full max-w-[340px] h-full max-h-[700px] bg-white rounded-[32px] shadow-2xl border-[6px] border-slate-800 overflow-hidden flex flex-col relative">
            
            {/* iOS Status Bar Mockup */}
            <div className="h-8 bg-slate-50 flex items-center justify-between px-5 pt-2 select-none z-20">
                <span className="text-[10px] font-bold text-slate-900">9:41</span>
                <div className="flex items-center gap-1.5 text-slate-900">
                    <Signal className="w-3 h-3" />
                    <Wifi className="w-3 h-3" />
                    <Battery className="w-4 h-4" />
                </div>
            </div>

            {/* App Header */}
            <div className="bg-white/80 backdrop-blur-md border-b border-slate-100 p-3 flex items-center gap-3 sticky top-0 z-10">
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs">
                    AI
                </div>
                <div>
                    <h4 className="text-xs font-bold text-slate-800">Support Bot</h4>
                    <span className="text-[10px] text-green-500 font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                        Online
                    </span>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f2f4f7]" ref={scrollRef}>
                <div className="text-center">
                    <span className="text-[10px] text-slate-400 bg-slate-200/50 px-2 py-1 rounded-full">Today</span>
                </div>
                
                {history.map((msg, idx) => (
                <div key={`${msg.id}-${idx}`} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} animate-[fadeIn_0.3s_ease-out]`}>
                    <div className={`max-w-[85%] p-3 text-sm leading-relaxed shadow-sm
                    ${msg.sender === 'user' 
                        ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-2xl rounded-br-none' 
                        : 'bg-white text-slate-700 rounded-2xl rounded-bl-none'}
                    `}>
                    {msg.text}
                    </div>

                    {msg.sender === 'bot' && msg.options && (
                        <div className="flex flex-wrap gap-2 mt-2 max-w-[90%]">
                            {msg.options.map((opt, i) => (
                                <button 
                                    key={i}
                                    onClick={() => handleOptionClick(opt)}
                                    className="bg-white border border-indigo-100 text-indigo-600 text-xs font-semibold px-4 py-2 rounded-xl hover:bg-indigo-50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 shadow-sm"
                                >
                                    {opt}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                ))}

                {isTyping && (
                    <div className="flex items-start animate-[fadeIn_0.3s_ease-out]">
                        <div className="bg-white p-3 rounded-2xl rounded-bl-none shadow-sm flex gap-1 items-center">
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="p-3 bg-white border-t border-slate-100">
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        placeholder="Type a message..." 
                        disabled 
                        className="flex-1 bg-slate-100 border-none rounded-full px-4 py-2 text-sm focus:ring-0 cursor-not-allowed text-slate-400"
                    />
                    <button disabled className="p-2 bg-indigo-600 rounded-full text-white opacity-50 cursor-not-allowed">
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPreview;