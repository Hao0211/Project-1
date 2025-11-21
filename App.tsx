import React, { useState, useMemo } from 'react';
import InteractiveMap from './components/InteractiveMap';
import DetailPanel from './components/DetailPanel';
import { CountryData } from './types';
import { INITIAL_COUNTRY_DATA } from './constants';
import { Globe, Search, BarChart3, Info } from 'lucide-react';

const App: React.FC = () => {
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Memoized sorted data for the list view
  const sortedData = useMemo(() => {
    return [...INITIAL_COUNTRY_DATA].sort((a, b) => b.gdp - a.gdp);
  }, []);

  const filteredData = useMemo(() => {
    return sortedData.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [sortedData, searchTerm]);

  const handleCountrySelect = (country: CountryData | null) => {
    setSelectedCountry(country);
  };

  const handleSidebarClick = (country: CountryData) => {
    setSelectedCountry(country);
  };

  return (
    <div className="h-screen w-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      
      {/* Top Navigation */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur flex items-center justify-between px-6 z-20">
        <div className="flex items-center gap-2">
          <Globe className="text-blue-500" size={24} />
          <h1 className="text-xl font-bold tracking-tight text-white">
            全球经济 <span className="text-blue-500">AI</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center text-xs text-slate-500 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
             <Info size={14} className="mr-1.5" />
             数据来源: 世界银行 (2023) & Gemini AI
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex relative overflow-hidden">
        
        {/* Left Sidebar (List) */}
        <aside className="w-80 border-r border-slate-800 bg-slate-900/50 hidden lg:flex flex-col z-10">
          <div className="p-4 border-b border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="搜索国家..." 
                className="w-full bg-slate-800 border border-slate-700 text-sm text-white pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {filteredData.map((country) => (
              <button
                key={country.id}
                onClick={() => handleSidebarClick(country)}
                className={`w-full text-left p-4 border-b border-slate-800/50 hover:bg-slate-800 transition-colors flex justify-between items-center group ${selectedCountry?.id === country.id ? 'bg-slate-800 border-l-4 border-l-blue-500' : 'border-l-4 border-l-transparent'}`}
              >
                <div>
                   <div className="font-semibold text-slate-200 group-hover:text-white flex items-center gap-2">
                     <span className="text-xs text-slate-500 w-6">#{country.rank}</span>
                     {country.name}
                   </div>
                   <div className="text-xs text-slate-500 mt-1">
                     ${(country.gdp / 1000).toFixed(2)} 万亿 (Trillion)
                   </div>
                </div>
                <div className={`text-xs font-mono font-medium ${country.growthRate >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                  {country.growthRate}%
                </div>
              </button>
            ))}
            
            {filteredData.length === 0 && (
               <div className="p-8 text-center text-slate-500 text-sm">未找到相关国家</div>
            )}
          </div>
          
          <div className="p-4 bg-slate-900 border-t border-slate-800">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <BarChart3 size={14} />
              <span>按 GDP (名义) 排序</span>
            </div>
          </div>
        </aside>

        {/* Map Visualization Area */}
        <div className="flex-1 relative bg-slate-950">
          <InteractiveMap 
            data={INITIAL_COUNTRY_DATA} 
            onSelectCountry={handleCountrySelect}
            selectedCountryId={selectedCountry?.id || null}
          />
        </div>

        {/* Right Detail Panel (Overlay) */}
        <DetailPanel 
          country={selectedCountry} 
          onClose={() => setSelectedCountry(null)} 
        />
        
      </main>
    </div>
  );
};

export default App;