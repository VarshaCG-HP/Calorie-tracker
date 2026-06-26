import { Trash2, Plus, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { MealLog, MealCategory } from '../types';
import { useState } from 'react';

interface MealListProps {
  logs: MealLog[];
  onDeleteLog: (id: string) => void;
  onClearAllLogs: () => void;
}

export default function MealList({ logs, onDeleteLog, onClearAllLogs }: MealListProps) {
  const [collapsedSections, setCollapsedSections] = useState<Record<MealCategory, boolean>>({
    Breakfast: false,
    Lunch: false,
    Dinner: false,
    Snack: false,
  });

  const toggleSection = (cat: MealCategory) => {
    setCollapsedSections(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const categories: MealCategory[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

  // Calculate stats for a single category
  const getCategoryStats = (cat: MealCategory) => {
    const catLogs = logs.filter(log => log.category === cat);
    const calories = catLogs.reduce((sum, log) => sum + log.calories * log.servingAmount, 0);
    const protein = catLogs.reduce((sum, log) => sum + log.protein * log.servingAmount, 0);
    const carbs = catLogs.reduce((sum, log) => sum + log.carbs * log.servingAmount, 0);
    const fat = catLogs.reduce((sum, log) => sum + log.fat * log.servingAmount, 0);

    return {
      count: catLogs.length,
      calories: Math.round(calories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
      logs: catLogs,
    };
  };

  const totalCaloriesToday = Math.round(logs.reduce((sum, log) => sum + log.calories * log.servingAmount, 0));

  return (
    <div className="bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl p-5 space-y-5 rounded-[32px] relative overflow-hidden" id="meal-list-card">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
      
      <div className="flex items-center justify-between border-b border-white/10 pb-3 relative z-10">
        <div>
          <h3 className="font-semibold text-white">Today's Meal Journal</h3>
          <p className="text-xs text-emerald-200/60">Log entries grouped by meal category</p>
        </div>
        {logs.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Are you sure you want to clear all meal logs for today?')) {
                onClearAllLogs();
              }
            }}
            className="text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/15 px-3.5 py-1.5 rounded-full transition-all border border-rose-500/20"
            id="clear-all-btn"
          >
            Clear All Today
          </button>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-12 px-4 space-y-3 relative z-10">
          <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/10 text-emerald-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-emerald-100 text-sm">Your plate is currently empty!</h4>
            <p className="text-xs text-emerald-200/50 max-w-xs mx-auto mt-1 leading-relaxed">
              Select one of the system presets on the left or enter macros manually to log your first food item.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 relative z-10">
          {categories.map(cat => {
            const stats = getCategoryStats(cat);
            const isCollapsed = collapsedSections[cat];

            return (
              <div 
                key={cat} 
                className="border border-white/10 rounded-2xl overflow-hidden shadow-md bg-white/5 backdrop-blur-md"
                id={`meal-section-${cat.toLowerCase()}`}
              >
                {/* Header Section */}
                <button
                  onClick={() => toggleSection(cat)}
                  className="w-full flex items-center justify-between p-3.5 bg-white/5 hover:bg-white/10 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-emerald-50 text-sm">{cat}</span>
                    <span className="text-[10px] bg-white/10 text-emerald-300 font-extrabold px-2 py-0.5 rounded-full border border-white/10">
                      {stats.count}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="text-white font-bold">{stats.calories} kcal</span>
                    <div className="hidden sm:flex items-center gap-2 text-[10px] font-bold text-white/50 border-l border-white/10 pl-4">
                      <span className="text-emerald-400">P: {stats.protein}g</span>
                      <span className="text-sky-400">C: {stats.carbs}g</span>
                      <span className="text-amber-400">F: {stats.fat}g</span>
                    </div>
                    {isCollapsed ? <ChevronDown className="w-4 h-4 text-emerald-400" /> : <ChevronUp className="w-4 h-4 text-emerald-400" />}
                  </div>
                </button>

                {/* Logs Body */}
                {!isCollapsed && (
                  <div className="p-2 bg-transparent divide-y divide-white/5">
                    {stats.count > 0 ? (
                      stats.logs.map(log => {
                        const actualCalories = Math.round(log.calories * log.servingAmount);
                        const actualProtein = Math.round(log.protein * log.servingAmount);
                        const actualCarbs = Math.round(log.carbs * log.servingAmount);
                        const actualFat = Math.round(log.fat * log.servingAmount);

                        return (
                          <div 
                            key={log.id} 
                            className="p-3 flex items-center justify-between group hover:bg-white/5 rounded-xl transition-all"
                            id={`meal-log-item-${log.id}`}
                          >
                            <div className="space-y-1.5 flex-1 min-w-0 pr-4">
                              <div className="flex items-baseline gap-2">
                                <h5 className="font-bold text-xs text-white truncate">{log.name}</h5>
                                <span className="text-[10px] text-white/40 font-medium whitespace-nowrap">
                                  {log.servingSize} • {log.servingAmount > 1 ? `x${log.servingAmount}` : `${log.servingAmount} serving`}
                                </span>
                              </div>

                              {/* Macro visualizers */}
                              <div className="flex items-center gap-3 text-[10px] font-semibold text-white/50">
                                <span className="text-emerald-400 font-bold">{actualProtein}g <span className="font-normal text-white/30">Protein</span></span>
                                <span className="text-sky-400 font-bold">{actualCarbs}g <span className="font-normal text-white/30">Carbs</span></span>
                                <span className="text-amber-400 font-bold">{actualFat}g <span className="font-normal text-white/30">Fats</span></span>
                              </div>
                            </div>

                            {/* Total Calorie & Actions */}
                            <div className="flex items-center gap-3 text-xs font-bold">
                              <span className="text-emerald-300 font-mono">{actualCalories} kcal</span>
                              <button
                                onClick={() => onDeleteLog(log.id)}
                                className="p-1.5 rounded-lg hover:bg-rose-500/20 text-emerald-300 hover:text-rose-400 opacity-100 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-200"
                                title="Remove meal log"
                                id={`delete-log-${log.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="py-6 text-center text-xs text-white/40 font-medium">
                        No food logged in {cat} yet today.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
