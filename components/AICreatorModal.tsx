import React, { useState } from 'react';
import { generateFlowFromPrompt } from '../services/geminiService';
import { FlowState, BotPlatform } from '../types';
import { Sparkles, X, Loader2, AlertCircle, MessageCircle, Instagram, Phone } from 'lucide-react';

interface AICreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlowGenerated: (flow: FlowState) => void;
}

const AICreatorModal: React.FC<AICreatorModalProps> = ({ isOpen, onClose, onFlowGenerated }) => {
  const [prompt, setPrompt] = useState('');
  const [platform, setPlatform] = useState<BotPlatform>(BotPlatform.Messenger);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const flow = await generateFlowFromPrompt(prompt, platform);
      onFlowGenerated(flow);
      onClose();
    } catch (err) {
      setError("Failed to generate flow. Please check your API key or try a different prompt.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const platformOptions = [
    { id: BotPlatform.Messenger, label: 'Messenger', icon: <MessageCircle className="w-4 h-4" />, color: 'bg-blue-100 text-blue-600' },
    { id: BotPlatform.Instagram, label: 'Instagram', icon: <Instagram className="w-4 h-4" />, color: 'bg-pink-100 text-pink-600' },
    { id: BotPlatform.WhatsApp, label: 'WhatsApp', icon: <Phone className="w-4 h-4" />, color: 'bg-green-100 text-green-600' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-[fadeIn_0.2s_ease-out]">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white flex justify-between items-start shrink-0">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-300" />
              AI Flow Generator
            </h2>
            <p className="text-indigo-100 text-sm mt-1">
              Describe your bot strategy, and Gemini will build the flow.
            </p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          
          {/* Platform Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Target Platform
            </label>
            <div className="grid grid-cols-3 gap-3">
              {platformOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setPlatform(opt.id)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 gap-2
                    ${platform === opt.id 
                      ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' 
                      : 'border-slate-200 hover:border-indigo-200 hover:bg-slate-50'}
                  `}
                >
                  <div className={`p-2 rounded-full ${opt.color}`}>
                    {opt.icon}
                  </div>
                  <span className={`text-xs font-medium ${platform === opt.id ? 'text-indigo-700' : 'text-slate-600'}`}>
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Input */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Flow Description
            </label>
            <textarea
              className="w-full h-32 p-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none text-slate-700 placeholder-slate-400 text-sm leading-relaxed shadow-sm"
              placeholder={`Describe the conversation path...\n\nExample: "A lead gen bot that asks for their industry, then suggests a relevant PDF guide, and asks for their email to send it."`}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-sm border border-red-100">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
            <div className="text-xs text-slate-400">
               Powered by Gemini 3 Pro
            </div>
            <div className="flex gap-3">
                <button
                onClick={onClose}
                className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition font-medium text-sm"
                disabled={loading}
                >
                Cancel
                </button>
                <button
                onClick={handleGenerate}
                disabled={loading || !prompt.trim()}
                className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium shadow-md shadow-indigo-200 text-sm"
                >
                {loading ? (
                    <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Thinking...
                    </>
                ) : (
                    <>
                    <Sparkles className="w-4 h-4" />
                    Generate Flow
                    </>
                )}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AICreatorModal;