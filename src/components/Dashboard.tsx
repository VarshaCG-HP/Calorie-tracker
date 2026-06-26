import { Settings, Plus, Flame, Sparkles, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { MealLog, DailyTargets } from '../types';

interface DashboardProps {
  logs: MealLog[];
  targets: DailyTargets;
  selectedDate: string;
  onSetSelectedDate: (date: string) => void;
  onOpenTargetModal: () => void;
}

export default function Dashboard({
  logs,
  targets,
  selectedDate,
  onSetSelectedDate,
  onOpenTargetModal,
}: DashboardProps) {
  // Sum today's macros
  const totalCalories = logs.reduce((sum, log) => sum + log.calories * log.servingAmount, 0);
  const totalProtein = logs.reduce((sum, log) => sum + log.protein * log.servingAmount, 0);
  const totalCarbs = logs.reduce((sum, log) => sum + log.carbs * log.servingAmount, 0);
  const totalFat = logs.reduce((sum, log) => sum + log.fat * log.servingAmount, 0);

  // Remaining calories
  const remainingCalories = Math.max(0, targets.calories - totalCalories);
  const isOverBudget = totalCalories > targets.calories;
  const overBudgetBy = Math.round(totalCalories - targets.calories);

  // Ratio calculation (in grams)
  const totalMacroGrams = totalProtein + totalCarbs + totalFat;
  const currentProteinPct = totalMacroGrams > 0 ? (totalProtein / totalMacroGrams) * 100 : 0;
  const currentCarbsPct = totalMacroGrams > 0 ? (totalCarbs / totalMacroGrams) * 100 : 0;
  const currentFatPct = totalMacroGrams > 0 ? (totalFat / totalMacroGrams) * 100 : 0;

  // Expected target grams
  // Protein: 4 kcal/g, Carbs: 4 kcal/g, Fats: 9 kcal/g
  const targetProteinGrams = Math.round(((targets.proteinRatio / 100) * targets.calories) / 4);
  const targetCarbsGrams = Math.round(((targets.carbsRatio / 100) * targets.calories) / 4);
  const targetFatGrams = Math.round(((targets.fatRatio / 100) * targets.calories) / 9);

  // Circular progress specs
  const radius = 55;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = Math.min(1, totalCalories / targets.calories);
  const strokeDashoffset = circumference * (1 - progressRatio);

  // Determine progress stroke color
  const getProgressColor = () => {
    if (isOverBudget) return '#f43f5e'; // Rose-500
    if (progressRatio > 0.95) return '#34d399'; // Emerald-400
    if (progressRatio > 0.8) return '#38bdf8'; // Sky-400
    return '#a78bfa'; // Purple-400
  };

  // Helper to format date label
  const formatDateLabel = (dateStr: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dateStr === todayStr) return 'Today';
    if (dateStr === yesterdayStr) return 'Yesterday';

    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  // Shift selected date
  const shiftDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    onSetSelectedDate(current.toISOString().split('T')[0]);
  };

  return (
    <div className="space-y-6" id="dashboard-container">
      {/* Date Navigation Bar */}
      <div className="flex items-center justify-between bg-white/10 backdrop-blur-md border border-white/15 p-3 sm:p-4 rounded-full shadow-lg">
        <div className="flex items-center gap-1">
          <button
            onClick={() => shiftDate(-1)}
            className="p-2 rounded-full hover:bg-white/10 text-emerald-300 hover:text-white border border-white/10 transition-all"
            id="prev-day-btn"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-2 px-3 text-center">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-sm text-emerald-50" id="current-day-label">
              {formatDateLabel(selectedDate)}
            </span>
          </div>

          <button
            onClick={() => shiftDate(1)}
            className="p-2 rounded-full hover:bg-white/10 text-emerald-300 hover:text-white border border-white/10 transition-all"
            id="next-day-btn"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onOpenTargetModal}
          className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-emerald-300 hover:text-white border border-white/20 hover:bg-white/10 rounded-full transition-all"
          id="configure-targets-btn"
        >
          <Settings className="w-4 h-4 text-emerald-400" />
          Set Targets
        </button>
      </div>

      {/* Main Core Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Circle Calorie Progress Widget (5 Cols) */}
        <div className="md:col-span-5 bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[32px] shadow-xl flex flex-col items-center justify-center space-y-5 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
          
          <div className="flex items-center gap-1.5 self-start">
            <Flame className="w-4 h-4 text-emerald-400 animate-pulse" />
            <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-emerald-400">Caloric Budget</h3>
          </div>

          <div className="relative flex items-center justify-center my-2">
            <svg width="160" height="160" className="transform -rotate-90">
              {/* Background Track */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="8"
                fill="transparent"
              />
              {/* Active Progress Circle */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke={getProgressColor()}
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
                style={{
                  filter: `drop-shadow(0 0 4px ${getProgressColor()}50)`
                }}
              />
            </svg>

            {/* Absolute Label Center Overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tracking-tight text-white" id="total-calories-display">
                {Math.round(totalCalories).toLocaleString()}
              </span>
              <span className="text-[10px] uppercase tracking-widest font-semibold text-white/50 mt-1">
                of {targets.calories} kcal
              </span>
            </div>
          </div>

          {/* Remaining Indicator Label */}
          <div className="w-full">
            {isOverBudget ? (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl px-5 py-2.5 text-xs font-semibold text-rose-300 inline-block">
                Budget Exceeded by {overBudgetBy} kcal
              </div>
            ) : (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-5 py-2.5 text-xs font-semibold text-emerald-300 inline-block">
                {Math.round(remainingCalories)} kcal remaining
              </div>
            )}
          </div>
        </div>

        {/* Macronutrient Ratios & Consistency Widget (7 Cols) */}
        <div className="md:col-span-7 bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[32px] shadow-xl flex flex-col justify-between space-y-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-emerald-400">Macronutrients</h3>
            </div>
            <span className="text-[10px] font-semibold text-emerald-300/60 uppercase tracking-widest">Ratio Analysis</span>
          </div>

          {/* Macronutrients Grid Progress Cards */}
          <div className="space-y-6">
            
            {/* Protein bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                  <span className="text-white/80 font-medium text-xs sm:text-sm">Protein</span>
                </div>
                <div className="text-white/60 text-xs font-mono">
                  <span className="font-bold text-white">{Math.round(totalProtein)}g</span> / {targetProteinGrams}g ({Math.round(currentProteinPct)}% vs {targets.proteinRatio}%)
                </div>
              </div>
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden flex">
                <div 
                  className="bg-emerald-400 rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(52,211,153,0.4)]"
                  style={{ width: `${Math.min(100, targetProteinGrams > 0 ? (totalProtein / targetProteinGrams) * 100 : 0)}%` }}
                />
              </div>
            </div>

            {/* Carbohydrates bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_6px_#38bdf8]" />
                  <span className="text-white/80 font-medium text-xs sm:text-sm">Carbohydrates</span>
                </div>
                <div className="text-white/60 text-xs font-mono">
                  <span className="font-bold text-white">{Math.round(totalCarbs)}g</span> / {targetCarbsGrams}g ({Math.round(currentCarbsPct)}% vs {targets.carbsRatio}%)
                </div>
              </div>
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden flex">
                <div 
                  className="bg-sky-400 rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(56,189,248,0.4)]"
                  style={{ width: `${Math.min(100, targetCarbsGrams > 0 ? (totalCarbs / targetCarbsGrams) * 100 : 0)}%` }}
                />
              </div>
            </div>

            {/* Fats bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24]" />
                  <span className="text-white/80 font-medium text-xs sm:text-sm">Fats</span>
                </div>
                <div className="text-white/60 text-xs font-mono">
                  <span className="font-bold text-white">{Math.round(totalFat)}g</span> / {targetFatGrams}g ({Math.round(currentFatPct)}% vs {targets.fatRatio}%)
                </div>
              </div>
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden flex">
                <div 
                  className="bg-amber-400 rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(251,191,36,0.4)]"
                  style={{ width: `${Math.min(100, targetFatGrams > 0 ? (totalFat / targetFatGrams) * 100 : 0)}%` }}
                />
              </div>
            </div>

          </div>

          {/* Quick macro ratio breakdown capsules */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-2xl text-center">
              <span className="block text-[10px] font-semibold text-emerald-400 uppercase tracking-widest">Protein</span>
              <span className="text-xs font-bold text-white/95 mt-0.5 block">{Math.round(totalProtein * 4)} kcal</span>
            </div>
            <div className="bg-sky-500/10 border border-sky-500/20 p-3 rounded-2xl text-center">
              <span className="block text-[10px] font-semibold text-sky-400 uppercase tracking-widest">Carbohydrates</span>
              <span className="text-xs font-bold text-white/95 mt-0.5 block">{Math.round(totalCarbs * 4)} kcal</span>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-2xl text-center">
              <span className="block text-[10px] font-semibold text-amber-400 uppercase tracking-widest">Fats</span>
              <span className="text-xs font-bold text-white/95 mt-0.5 block">{Math.round(totalFat * 9)} kcal</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
