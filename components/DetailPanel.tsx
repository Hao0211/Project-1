import React, { useState, useEffect } from 'react';
import { CountryData, AiInsight } from '../types';
import { getCountryAnalysis, chatWithEconomist } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts';
import { X, TrendingUp, AlertTriangle, Lightbulb, Bot, Send, Loader2 } from 'lucide-react';
import clsx from 'clsx';

interface DetailPanelProps {
  country: CountryData | null;
  onClose: () => void;
}

const DetailPanel: React.FC<DetailPanelProps> = ({ country, onClose }) => {
  const [insight, setInsight] = useState<AiInsight | null>(null);
  const [loading, setLoading] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{role: string, text: string}[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'chat'>('overview');

  useEffect(() => {
    if (country) {
      setLoading(true);
      setInsight(null);
      setChatHistory([]); // Reset chat on new country
      getCountryAnalysis(country).then(data => {
        setInsight(data);
        setLoading(false);
      });
    }
  }, [country]);

  const handleSendMessage = async () => {
    if (!chatInput.trim() || !country) return;
    
    const userMsg = chatInput;
    setChatInput("");
    setChatLoading(true);
    
    // Optimistic UI
    const newHistory = [...chatHistory, {role: 'user', text: userMsg}];
    setChatHistory(newHistory);

    // Prepare history for API (mapping 'user'/'model' correctly)
    const apiHistory = newHistory.map(h => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }]
    }));

    // Add context to the first message if it's the start of chat
    let messageToSend = userMsg;
    if (chatHistory.length === 0) {
        messageToSend = `背景: 用户正在查看 ${country.name} 的数据。 ${userMsg}`;
    }

    const response = await chatWithEconomist(apiHistory, messageToSend);
    
    setChatHistory([...newHistory, { role: 'ai', text: response || "出错" }]);
    setChatLoading(false);
  };

  if (!country) return null;

  return (
    <div className={clsx(
      "fixed top-0 right-0 h-full w-full md:w-[480px] bg-slate-900 border-l border-slate-700 shadow-2xl transform transition-transform duration-300 z-50 flex flex-col",
      country ? "translate-x-0" : "translate-x-full"
    )}>
      {/* Header */}
      <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            {country.name} <span className="text-sm px-2 py-0.5 bg-blue-600 rounded text-white font-mono">#{country.rank}</span>
          </h2>
          <p className="text-slate-400 text-sm">{country.region}</p>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white transition">
          <X size={24} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700">
        <button 
          onClick={() => setActiveTab('overview')}
          className={clsx("flex-1 py-3 text-sm font-medium transition", activeTab === 'overview' ? "text-blue-400 border-b-2 border-blue-400 bg-slate-800/30" : "text-slate-400 hover:text-white")}
        >
          概览与分析
        </button>
        <button 
          onClick={() => setActiveTab('chat')}
          className={clsx("flex-1 py-3 text-sm font-medium transition flex items-center justify-center gap-2", activeTab === 'chat' ? "text-amber-400 border-b-2 border-amber-400 bg-slate-800/30" : "text-slate-400 hover:text-white")}
        >
          <Bot size={16} /> 咨询 AI 经济学家
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        
        {activeTab === 'overview' && (
          <>
            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">GDP (国内生产总值)</div>
                <div className="text-2xl font-bold text-white">${country.gdp.toLocaleString()}B</div>
              </div>
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">人均 GDP</div>
                <div className="text-2xl font-bold text-emerald-400">${country.gdpPerCapita.toLocaleString()}</div>
              </div>
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">增长率 (同比增长)</div>
                <div className={clsx("text-2xl font-bold", country.growthRate >= 0 ? "text-emerald-400" : "text-red-400")}>
                  {country.growthRate > 0 ? "+" : ""}{country.growthRate}%
                </div>
              </div>
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">全球占比</div>
                <div className="text-2xl font-bold text-blue-400">~{((country.gdp / 105000) * 100).toFixed(1)}%</div>
              </div>
            </div>

            {/* Simulated Trends Chart (Using Recharts) */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
              <h3 className="text-white font-semibold mb-4 text-sm">经济轨迹 (模拟)</h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[
                    { year: '2020', val: country.gdp * 0.85 },
                    { year: '2021', val: country.gdp * 0.92 },
                    { year: '2022', val: country.gdp * 0.96 },
                    { year: '2023', val: country.gdp },
                    { year: '2024', val: country.gdp * (1 + country.growthRate/100) },
                  ]}>
                    <XAxis dataKey="year" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${(val/1000).toFixed(1)}T`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                      itemStyle={{ color: '#60a5fa' }}
                      formatter={(val: number) => [`$${val.toFixed(0)}B`, 'GDP']}
                    />
                    <Line type="monotone" dataKey="val" stroke="#3b82f6" strokeWidth={3} dot={{r: 4, fill: '#3b82f6'}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI Analysis Section */}
            <div className="space-y-4">
               <h3 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 flex items-center gap-2">
                 <Bot size={20} className="text-blue-400" />
                 Gemini AI 深度分析
               </h3>
               
               {loading ? (
                 <div className="space-y-3 animate-pulse">
                   <div className="h-20 bg-slate-800 rounded-lg"></div>
                   <div className="h-10 bg-slate-800 rounded-lg"></div>
                   <div className="h-10 bg-slate-800 rounded-lg"></div>
                 </div>
               ) : insight ? (
                 <>
                    <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
                      <p className="text-slate-300 text-sm leading-relaxed">{insight.summary}</p>
                    </div>

                    <div className="bg-emerald-900/20 border border-emerald-800/50 p-4 rounded-xl">
                      <h4 className="text-emerald-400 font-semibold mb-2 flex items-center gap-2 text-sm">
                        <TrendingUp size={16} /> 增长驱动力
                      </h4>
                      <ul className="list-disc list-inside text-sm text-emerald-100/70 space-y-1">
                        {insight.drivers.map((d, i) => <li key={i}>{d}</li>)}
                      </ul>
                    </div>

                    <div className="bg-amber-900/20 border border-amber-800/50 p-4 rounded-xl">
                      <h4 className="text-amber-400 font-semibold mb-2 flex items-center gap-2 text-sm">
                        <AlertTriangle size={16} /> 风险因素
                      </h4>
                      <ul className="list-disc list-inside text-sm text-amber-100/70 space-y-1">
                        {insight.risks.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>

                    <div className="bg-indigo-900/20 border border-indigo-800/50 p-4 rounded-xl">
                      <h4 className="text-indigo-400 font-semibold mb-2 flex items-center gap-2 text-sm">
                        <Lightbulb size={16} /> 短期展望
                      </h4>
                      <p className="text-sm text-indigo-100/70">{insight.outlook}</p>
                    </div>
                 </>
               ) : (
                  <div className="text-slate-500 text-center py-8">分析暂不可用</div>
               )}
            </div>
          </>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-[calc(100vh-200px)]">
             <div className="flex-1 space-y-4 mb-4 overflow-y-auto">
                {chatHistory.length === 0 && (
                  <div className="text-center text-slate-500 mt-10 p-4">
                    <Bot size={48} className="mx-auto mb-4 opacity-50" />
                    <p>关于 {country.name} 的经济，您可以问我任何问题。</p>
                    <p className="text-xs mt-2">例如:</p>
                    <div className="flex flex-wrap gap-2 justify-center mt-2">
                       <button onClick={() => setChatInput("主要出口产品是什么?")} className="px-3 py-1 bg-slate-800 rounded-full text-xs hover:bg-slate-700 border border-slate-700 transition">主要出口产品?</button>
                       <button onClick={() => setChatInput("通货膨胀对该国有什么影响?")} className="px-3 py-1 bg-slate-800 rounded-full text-xs hover:bg-slate-700 border border-slate-700 transition">通货膨胀影响?</button>
                    </div>
                  </div>
                )}
                {chatHistory.map((msg, i) => (
                  <div key={i} className={clsx("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                     <div className={clsx(
                       "max-w-[85%] p-3 rounded-2xl text-sm",
                       msg.role === 'user' 
                        ? "bg-blue-600 text-white rounded-br-none" 
                        : "bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none"
                     )}>
                       {msg.text}
                     </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                     <div className="bg-slate-800 p-3 rounded-2xl rounded-bl-none border border-slate-700">
                        <Loader2 size={16} className="animate-spin text-slate-400" />
                     </div>
                  </div>
                )}
             </div>
             
             <div className="relative">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="输入您的问题..." 
                  className="w-full bg-slate-800 text-white pl-4 pr-12 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-slate-500"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!chatInput.trim() || chatLoading}
                  className="absolute right-2 top-2 p-1.5 bg-blue-600 rounded-lg text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <Send size={18} />
                </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DetailPanel;