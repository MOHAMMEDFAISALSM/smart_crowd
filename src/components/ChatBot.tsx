import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, X, Bot, User, Key, Settings, Trash2, Zap, ShieldCheck } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [apiKey, setApiKey] = React.useState<string>(() => localStorage.getItem('groq_api_key') || '');
  const [input, setInput] = React.useState('');
  const [messages, setMessages] = React.useState<Message[]>([
    { role: 'assistant', content: 'Neural Link Established. System ready for Chennai Smart Grid queries. I can assist with real-time transit telemetry, parking node status, and route optimization. How can I assist your logistics today?' }
  ]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [showConfig, setShowConfig] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSetApiKey = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const key = formData.get('apiKey') as string;
    if (key.trim()) {
      setApiKey(key.trim());
      localStorage.setItem('groq_api_key', key.trim());
      setShowConfig(false);
    }
  };

  const handleClearChat = () => {
    setMessages([{ role: 'assistant', content: 'Buffer cleared. System ready for new input sequence.' }]);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !apiKey || isLoading) return;

    const userMessage: Message = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: 'You are a smart city assistant for Chennai. Help users with traffic, parking, and public transit (Metro/MTC). Use professional yet helpful tone.' },
            ...messages.map(m => ({
              role: m.role,
              content: m.content,
            })),
            { role: 'user', content: userMessage.content }
          ],
          temperature: 0.7,
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to fetch from Groq');
      }

      const data = await response.json();
      const botMessage: Message = {
        role: 'assistant',
        content: data.choices[0].message.content,
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Groq Error:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Error: ${error instanceof Error ? error.message : 'Something went wrong. Please check your API key.'}` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="font-sans">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 40, scale: 0.9, filter: 'blur(10px)' }}
            className="mb-6 w-80 sm:w-[400px] h-[600px] bg-[#0a0a0a]/95 backdrop-blur-3xl rounded-[32px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden border border-white/5 z-[10000] relative"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
            
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between relative z-10 bg-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)] border border-white/10 group">
                  <Bot className="w-6 h-6 text-white group-hover:rotate-12 transition-transform" />
                </div>
                <div>
                  <h3 className="tech-heading text-lg leading-none mb-1">CHNI-AI</h3>
                  <p className="tech-label text-[7px] tracking-[0.3em] opacity-40">System Uplink Active</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowConfig(!showConfig)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white/5 transition-colors text-slate-500 hover:text-emerald-400"
                >
                  <Settings size={16} />
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-slate-400"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar relative z-10">
              {(!apiKey || showConfig) ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
                  <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                    <Key className="w-8 h-8 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="tech-heading text-lg mb-2">Initialize Uplink</h3>
                    <p className="tech-label text-[8px] leading-relaxed opacity-60">Authorize system access via Groq API infrastructure to enable advanced neural routing.</p>
                  </div>
                  <form onSubmit={handleSetApiKey} className="w-full flex flex-col gap-3">
                    <div className="relative group">
                       <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-emerald-500" size={14} />
                       <input
                        name="apiKey"
                        type="password"
                        placeholder="UPLINK SECRET (GSK-...)"
                        defaultValue={apiKey}
                        className="w-full bg-white/5 border border-white/5 rounded-2xl py-3 pl-10 pr-4 text-[10px] font-black tracking-widest text-white focus:outline-none focus:border-emerald-500/50 transition-all uppercase"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="tech-button-primary !py-4"
                    >
                      SECURE CONNECTION
                    </button>
                  </form>
                  <div className="flex items-center gap-2 text-[7px] font-black text-slate-600 uppercase tracking-widest">
                    <ShieldCheck size={10} /> Local Browser Hash Storage Only
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {messages.map((m, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex gap-3 max-w-[90%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center border ${
                          m.role === 'user' 
                          ? 'bg-white/5 border-white/5 text-slate-500' 
                          : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                        }`}>
                          {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                        </div>
                        <div className={`p-4 rounded-2xl text-xs leading-relaxed ${
                          m.role === 'user' 
                            ? 'bg-emerald-600 text-white font-medium rounded-tr-none shadow-lg shadow-emerald-600/10' 
                            : 'bg-white/5 text-slate-300 border border-white/5 rounded-tl-none font-medium'
                        }`}>
                          {m.content}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white/5 border border-white/5 p-4 rounded-2xl rounded-tl-none">
                        <div className="flex gap-2">
                           {[0, 1, 2].map((i) => (
                              <motion.div
                                key={i}
                                animate={{ opacity: [0.3, 1, 0.3], scale: [0.9, 1.1, 0.9] }}
                                transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
                                className="w-2 h-2 bg-emerald-500 rounded-full"
                              />
                           ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>

            {/* Footer */}
            <div className="p-6 bg-white/5 border-t border-white/5 relative z-10 shrink-0">
               <div className="flex items-center justify-between mb-2 px-1">
                 <span className="text-[7px] font-black text-slate-600 uppercase tracking-[0.2em]">Input Channel</span>
                 <button onClick={handleClearChat} className="text-[7px] font-black text-slate-600 hover:text-red-400 uppercase tracking-[0.2em] transition-colors">Clear Buffer</button>
               </div>
               <form onSubmit={sendMessage} className="relative group">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="AWAITING SYSTEM PROMPT..."
                  disabled={!apiKey || isLoading || showConfig}
                  className="w-full bg-white/5 border border-white/5 rounded-2xl py-4 pl-5 pr-14 text-[10px] font-black tracking-widest text-white focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-800 disabled:opacity-20 uppercase"
                />
                <button
                  type="submit"
                  disabled={!apiKey || !input.trim() || isLoading || showConfig}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-20 disabled:bg-slate-800"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(16,185,129,0.4)' }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-16 h-16 rounded-[24px] shadow-2xl flex items-center justify-center transition-all duration-300 border border-white/10 ${
          isOpen ? 'bg-[#0a0a0a] text-white rotate-90' : 'bg-emerald-600 text-white'
        }`}
      >
        {isOpen ? <X size={28} /> : <MessageSquare size={28} />}
        <AnimatePresence>
          {!isOpen && (
            <motion.div 
               initial={{ scale: 0 }} 
               animate={{ scale: 1 }} 
               className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 border-2 border-[#050505] rounded-full" 
            />
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
