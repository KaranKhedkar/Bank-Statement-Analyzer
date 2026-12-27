import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sliders, Trash2, Loader2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { sendCopilotMessage } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DynamicChartRenderer from '../components/chat/DynamicChartRenderer';
import ToolCallBadge from '../components/chat/ToolCallBadge';
import WhatIfSimulator from '../components/widgets/WhatIfSimulator';

const QUICK_PROMPTS = [
  'How much did I spend on Food & Dining?',
  'Show me a bar chart of my top 5 categories',
  'List all recurring subscriptions and bills',
  'Why was my highest transaction flagged?',
];

export default function CopilotPage() {
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'what-if'
  const [inputMessage, setInputMessage] = useState('');
  const chatBottomRef = useRef(null);

  const {
    transactions,
    forecastData,
    anomalies,
    fetchForecast,
    fetchAnomalies,
    copilotMessages,
    addCopilotMessage,
    clearCopilotMessages,
    isCopilotLoading,
    setCopilotLoading,
    proactiveInsights,
    fetchProactiveInsights,
  } = useAppStore();

  useEffect(() => {
    if (transactions.length > 0) {
      if (Object.keys(forecastData).length === 0) fetchForecast();
      if (anomalies.length === 0) fetchAnomalies();
      if (proactiveInsights.length === 0) fetchProactiveInsights();
    }
  }, [transactions.length, forecastData, anomalies.length, proactiveInsights.length, fetchForecast, fetchAnomalies, fetchProactiveInsights]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [copilotMessages, isCopilotLoading]);

  const handleSendMessage = async (textToSend) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isCopilotLoading) return;

    setInputMessage('');

    addCopilotMessage({
      role: 'user',
      content: text,
      toolCalls: [],
      chart: null,
      suggestedActions: [],
    });
    setCopilotLoading(true);

    try {
      const historyPayload = copilotMessages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await sendCopilotMessage(text, historyPayload);

      addCopilotMessage({
        role: 'assistant',
        content: response.response || 'I have analyzed your statement data.',
        toolCalls: response.tool_calls || [],
        chart: response.chart || null,
        suggestedActions: response.suggested_actions || [],
      });
    } catch (err) {
      addCopilotMessage({
        role: 'assistant',
        content: `Unable to process that request: ${err.message || 'Please verify the backend connection.'}`,
        toolCalls: [],
        chart: null,
        suggestedActions: [
          'How much did I spend on Food & Dining?',
          'Compare spending with last month',
        ],
      });
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!transactions.length) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-3">
        <Bot className="w-10 h-10 text-stone-700" />
        <p className="text-stone-400 text-sm">Upload a bank statement to use AI Copilot.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">AI Copilot</h1>
          <p className="text-stone-400 mt-1 text-sm">
            Query your spending, generate charts, and model savings scenarios.
          </p>
        </div>

        <div className="flex items-center bg-stone-900/80 border border-white/5 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-stone-800 text-white border border-white/10'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Bot size={13} />
            Chat
          </button>
          <button
            onClick={() => setActiveTab('what-if')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'what-if'
                ? 'bg-stone-800 text-white border border-white/10'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sliders size={13} />
            What-If Lab
          </button>
        </div>
      </div>

      {activeTab === 'what-if' ? (
        <WhatIfSimulator />
      ) : (
        <div className="bg-stone-900/50 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden flex flex-col h-[680px]">
          {/* Chat Toolbar */}
          <div className="px-6 py-3.5 border-b border-white/5 bg-stone-950/30 flex items-center justify-between">
            <span className="text-xs font-medium text-stone-300">FinSight Copilot</span>
            <button
              onClick={clearCopilotMessages}
              className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-rose-400 px-2.5 py-1 rounded-md hover:bg-white/[0.04] transition-colors cursor-pointer"
              title="Clear conversation history"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {copilotMessages.map((msg, index) => {
              const isAssistant = msg.role === 'assistant';
              return (
                <div
                  key={msg.id || index}
                  className={`flex gap-3 max-w-3xl ${isAssistant ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-semibold ${
                      isAssistant
                        ? 'bg-stone-800 border border-white/10 text-indigo-400'
                        : 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-300'
                    }`}
                  >
                    {isAssistant ? <Bot size={14} /> : 'You'}
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                      isAssistant
                        ? 'bg-stone-950/60 border border-white/5 text-stone-200'
                        : 'bg-indigo-600 text-white rounded-tr-sm'
                    }`}
                  >
                    {isAssistant && msg.toolCalls?.length > 0 && (
                      <ToolCallBadge toolCalls={msg.toolCalls} />
                    )}

                    <div className="font-sans leading-relaxed">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                          strong: ({ ...props }) => <strong className="font-semibold text-white" {...props} />,
                          ul: ({ ...props }) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                          ol: ({ ...props }) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                          li: ({ ...props }) => <li {...props} />,
                          h1: ({ ...props }) => <h1 className="text-base font-semibold text-white mb-2 mt-3" {...props} />,
                          h2: ({ ...props }) => <h2 className="text-sm font-semibold text-white mb-2 mt-3" {...props} />,
                          h3: ({ ...props }) => <h3 className="text-xs font-semibold text-white mb-1.5 mt-2" {...props} />,
                          table: ({ ...props }) => (
                            <div className="overflow-x-auto my-3">
                              <table className="w-full text-left border-collapse text-xs" {...props} />
                            </div>
                          ),
                          th: ({ ...props }) => (
                            <th className="border-b border-white/10 py-2 px-3 font-semibold text-stone-300 bg-stone-900/60" {...props} />
                          ),
                          td: ({ ...props }) => (
                            <td className="border-b border-white/5 py-2 px-3 text-stone-300 font-mono tabular-nums" {...props} />
                          ),
                          code: ({ inline, ...props }) =>
                            inline ? (
                              <code className="bg-stone-800 px-1.5 py-0.5 rounded text-stone-200 font-mono text-[11px]" {...props} />
                            ) : (
                              <pre className="bg-stone-900 p-3 rounded-lg overflow-x-auto border border-white/5 text-[11px] my-2">
                                <code {...props} />
                              </pre>
                            ),
                          blockquote: ({ ...props }) => (
                            <blockquote className="border-l-2 border-white/15 pl-3 text-stone-400 my-2" {...props} />
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {isAssistant && msg.chart && <DynamicChartRenderer chart={msg.chart} />}

                    {isAssistant && msg.suggestedActions?.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
                        <p className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
                          Follow-ups
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestedActions.map((sug, sIdx) => (
                            <button
                              key={sIdx}
                              onClick={() => handleSendMessage(sug)}
                              className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 border border-white/5 hover:border-white/15 rounded-md text-[11px] text-stone-300 transition-colors cursor-pointer text-left"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isCopilotLoading && (
              <div className="flex gap-3 max-w-3xl mr-auto">
                <div className="w-7 h-7 rounded-lg bg-stone-800 border border-white/10 flex items-center justify-center text-indigo-400">
                  <Bot size={14} />
                </div>
                <div className="bg-stone-950/60 border border-white/5 rounded-2xl px-4 py-3 text-xs text-stone-400 flex items-center gap-2.5">
                  <Loader2 size={14} className="text-indigo-400 animate-spin" />
                  <span>Analyzing your transactions...</span>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Starter Prompts */}
          <div className="px-6 py-2.5 bg-stone-950/30 border-t border-white/5 overflow-x-auto flex items-center gap-2 [&::-webkit-scrollbar]:hidden">
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider shrink-0">
              Try:
            </span>
            {QUICK_PROMPTS.map((prompt, pIdx) => (
              <button
                key={pIdx}
                onClick={() => handleSendMessage(prompt)}
                disabled={isCopilotLoading}
                className="px-2.5 py-1 bg-stone-900/70 hover:bg-stone-800 border border-white/5 hover:border-white/15 rounded-md text-[11px] text-stone-300 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="p-4 bg-stone-950/50 border-t border-white/5">
            <div className="relative flex items-center">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about spending, categories, anomalies, or forecasts..."
                rows={1}
                disabled={isCopilotLoading}
                className="w-full pl-4 pr-12 py-3 bg-stone-900 border border-white/10 rounded-xl text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-indigo-500/50 resize-none transition-colors"
              />

              <button
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isCopilotLoading}
                className="absolute right-2 p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg transition-colors cursor-pointer"
                aria-label="Send"
              >
                <Send size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
