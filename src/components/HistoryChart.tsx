import { useState } from 'react';
import { Calendar, TrendingUp, Info } from 'lucide-react';
import { MealLog, DailyTargets } from '../types';

interface HistoryChartProps {
  logs: MealLog[];
  targets: DailyTargets;
}

export default function HistoryChart({ logs, targets }: HistoryChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [chartMode, setChartMode] = useState<'calories' | 'macros'>('calories');

  // Generate last 7 days including today (ordered oldest to newest)
  const getLast7Days = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
      days.push({ dateStr, label });
    }
    return days;
  };

  const last7Days = getLast7Days();

  // Aggregate stats per day
  const dailyStats = last7Days.map(({ dateStr, label }) => {
    const dayLogs = logs.filter(log => log.date === dateStr);
    const calories = dayLogs.reduce((sum, log) => sum + log.calories * log.servingAmount, 0);
    const protein = dayLogs.reduce((sum, log) => sum + log.protein * log.servingAmount, 0);
    const carbs = dayLogs.reduce((sum, log) => sum + log.carbs * log.servingAmount, 0);
    const fat = dayLogs.reduce((sum, log) => sum + log.fat * log.servingAmount, 0);

    return {
      dateStr,
      label,
      calories: Math.round(calories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
    };
  });

  const maxCalorie = Math.max(
    targets.calories * 1.2, 
    ...dailyStats.map(d => d.calories),
    1000 // default minimum scale
  );

  // Calorie calculations for SVG rendering
  const chartHeight = 160;
  const paddingBottom = 25;
  const paddingTop = 15;
  const innerHeight = chartHeight - paddingTop - paddingBottom;

  // Render columns / bars
  const barWidth = 32;
  const gap = 16;
  const totalWidth = (barWidth + gap) * 7 - gap;

  // Quick info
  const avgCalories = Math.round(dailyStats.reduce((sum, s) => sum + s.calories, 0) / 7);
  const targetMetDays = dailyStats.filter(s => s.calories > 0 && s.calories <= targets.calories * 1.1 && s.calories >= targets.calories * 0.9).length;

  return (
    <div className="bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl p-6 rounded-[32px] space-y-6 relative overflow-hidden" id="history-chart-card">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-white/5 text-emerald-400 border border-white/10 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-white">7-Day Consistency</h3>
            <p className="text-xs text-emerald-200/60">Track calorie budget vs manual entries</p>
          </div>
        </div>

        <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 self-start sm:self-auto">
          <button
            onClick={() => setChartMode('calories')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${chartMode === 'calories' ? 'bg-emerald-400 text-emerald-950 font-bold shadow-md shadow-emerald-500/20' : 'text-emerald-200/60 hover:text-white'}`}
            id="chart-mode-calories"
          >
            Calories
          </button>
          <button
            onClick={() => setChartMode('macros')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${chartMode === 'macros' ? 'bg-emerald-400 text-emerald-950 font-bold shadow-md shadow-emerald-500/20' : 'text-emerald-200/60 hover:text-white'}`}
            id="chart-mode-macros"
          >
            Macronutrients
          </button>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 relative z-10">
        <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
          <span className="block text-[10px] uppercase font-bold text-emerald-300/60 tracking-wider">Average Intake</span>
          <span className="text-lg font-bold text-white">{avgCalories} <span className="text-xs font-normal text-white/40">kcal/day</span></span>
        </div>
        <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
          <span className="block text-[10px] uppercase font-bold text-emerald-300/60 tracking-wider">Target Calories</span>
          <span className="text-lg font-bold text-emerald-400">{targets.calories} <span className="text-xs font-normal text-emerald-300/50">kcal</span></span>
        </div>
        <div className="hidden md:block p-3 bg-white/5 rounded-2xl border border-white/10">
          <span className="block text-[10px] uppercase font-bold text-emerald-300/60 tracking-wider">Target Matches</span>
          <span className="text-lg font-bold text-sky-400">{targetMetDays} / 7 <span className="text-xs font-normal text-sky-400/50">days</span></span>
        </div>
      </div>

      {/* SVG Interactive Chart */}
      <div className="relative w-full overflow-x-auto select-none pt-2 pb-4 scrollbar-hide relative z-10">
        <div className="min-w-[420px] flex justify-center">
          <svg
            width={totalWidth + 40}
            height={chartHeight}
            className="overflow-visible"
          >
            {/* Target line (only for Calories mode) */}
            {chartMode === 'calories' && (
              <>
                {(() => {
                  const targetY = chartHeight - paddingBottom - (targets.calories / maxCalorie) * innerHeight;
                  return (
                    <g>
                      <line
                        x1={0}
                        y1={targetY}
                        x2={totalWidth + 30}
                        y2={targetY}
                        stroke="#34d399"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        opacity="0.7"
                      />
                      <text
                        x={totalWidth + 35}
                        y={targetY + 4}
                        fill="#34d399"
                        className="text-[9px] font-bold"
                      >
                        Target
                      </text>
                    </g>
                  );
                })()}
              </>
            )}

            {/* Zero Baseline */}
            <line
              x1={0}
              y1={chartHeight - paddingBottom}
              x2={totalWidth + 20}
              y2={chartHeight - paddingBottom}
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="1.5"
            />

            {/* Columns render */}
            {dailyStats.map((day, idx) => {
              const x = idx * (barWidth + gap) + 10;
              const hasData = day.calories > 0;

              if (chartMode === 'calories') {
                // Calories Column
                const ratio = day.calories / maxCalorie;
                const barHeight = Math.max(hasData ? 8 : 0, ratio * innerHeight);
                const barY = chartHeight - paddingBottom - barHeight;
                const isOverBudget = day.calories > targets.calories;

                return (
                  <g 
                    key={day.dateStr}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="cursor-pointer"
                  >
                    {/* Hover highlights */}
                    <rect
                      x={x - gap / 2}
                      y={5}
                      width={barWidth + gap}
                      height={chartHeight - 10}
                      fill="transparent"
                    />

                    {/* Background track */}
                    <rect
                      x={x}
                      y={paddingTop}
                      width={barWidth}
                      height={innerHeight}
                      fill="rgba(255, 255, 255, 0.05)"
                      rx={6}
                    />

                    {/* Active Bar */}
                    <rect
                      x={x}
                      y={barY}
                      width={barWidth}
                      height={barHeight}
                      fill={isOverBudget ? '#f43f5e' : '#34d399'}
                      className="transition-all duration-300 hover:opacity-90"
                      rx={6}
                    />

                    {/* Text above bar */}
                    {hoveredIndex === idx && hasData && (
                      <text
                        x={x + barWidth / 2}
                        y={Math.max(12, barY - 6)}
                        textAnchor="middle"
                        className="text-[10px] font-bold fill-white"
                      >
                        {day.calories}
                      </text>
                    )}

                    {/* Day label */}
                    <text
                      x={x + barWidth / 2}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className={`text-[10px] font-semibold ${hoveredIndex === idx ? 'fill-emerald-300 font-bold' : 'fill-white/30'}`}
                    >
                      {day.label.split(',')[0]}
                    </text>
                  </g>
                );
              } else {
                // Macronutrient Stacked Column
                const totalGrams = day.protein + day.carbs + day.fat;
                const maxStackGrams = Math.max(100, ...dailyStats.map(d => d.protein + d.carbs + d.fat));
                
                const stackHeight = Math.max(hasData ? 12 : 0, (totalGrams / maxStackGrams) * innerHeight);
                const stackY = chartHeight - paddingBottom - stackHeight;

                // Segment Heights
                const pRatio = totalGrams > 0 ? (day.protein / totalGrams) : 0;
                const cRatio = totalGrams > 0 ? (day.carbs / totalGrams) : 0;
                const fRatio = totalGrams > 0 ? (day.fat / totalGrams) : 0;

                const pHeight = stackHeight * pRatio;
                const cHeight = stackHeight * cRatio;
                const fHeight = stackHeight * fRatio;

                return (
                  <g
                    key={day.dateStr}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="cursor-pointer"
                  >
                    {/* Hover tracker */}
                    <rect
                      x={x - gap / 2}
                      y={5}
                      width={barWidth + gap}
                      height={chartHeight - 10}
                      fill="transparent"
                    />

                    {/* Background track */}
                    <rect
                      x={x}
                      y={paddingTop}
                      width={barWidth}
                      height={innerHeight}
                      fill="rgba(255, 255, 255, 0.05)"
                      rx={6}
                    />

                    {/* Fat segment (bottom) - Amber */}
                    {hasData && fHeight > 0 && (
                      <rect
                        x={x}
                        y={chartHeight - paddingBottom - fHeight}
                        width={barWidth}
                        height={fHeight}
                        fill="#fbbf24" 
                        rx={2}
                      />
                    )}

                    {/* Carbs segment (middle) - Sky */}
                    {hasData && cHeight > 0 && (
                      <rect
                        x={x}
                        y={chartHeight - paddingBottom - fHeight - cHeight}
                        width={barWidth}
                        height={cHeight}
                        fill="#38bdf8" 
                        rx={2}
                      />
                    )}

                    {/* Protein segment (top) - Emerald */}
                    {hasData && pHeight > 0 && (
                      <rect
                        x={x}
                        y={chartHeight - paddingBottom - fHeight - cHeight - pHeight}
                        width={barWidth}
                        height={pHeight}
                        fill="#34d399" 
                        rx={2}
                      />
                    )}

                    {/* Tooltip or Label above */}
                    {hoveredIndex === idx && hasData && (
                      <text
                        x={x + barWidth / 2}
                        y={Math.max(12, stackY - 6)}
                        textAnchor="middle"
                        className="text-[10px] font-bold fill-white"
                      >
                        {totalGrams}g
                      </text>
                    )}

                    {/* Day label */}
                    <text
                      x={x + barWidth / 2}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className={`text-[10px] font-semibold ${hoveredIndex === idx ? 'fill-emerald-300 font-bold' : 'fill-white/30'}`}
                    >
                      {day.label.split(',')[0]}
                    </text>
                  </g>
                );
              }
            })}
          </svg>
        </div>
      </div>

      {/* Tooltip panel for hovered day */}
      <div className="min-h-[64px] bg-white/5 border border-white/10 rounded-2xl p-4 transition-all flex items-center justify-between relative z-10">
        {hoveredIndex !== null ? (
          (() => {
            const day = dailyStats[hoveredIndex];
            const hasData = day.calories > 0;
            return (
              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <span className="text-xs font-bold text-emerald-300">{day.label}</span>
                  {hasData ? (
                    <div className="text-sm font-medium text-white mt-0.5">
                      Logged <span className="font-bold text-emerald-400">{day.calories}</span> kcal
                    </div>
                  ) : (
                    <div className="text-xs text-white/40 mt-0.5">No logged meals for this date.</div>
                  )}
                </div>

                {hasData && (
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_4px_#34d399]" />
                      <span className="text-white/40">Protein:</span>
                      <span className="font-bold text-white">{day.protein}g</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_4px_#38bdf8]" />
                      <span className="text-white/40">Carbs:</span>
                      <span className="font-bold text-white">{day.carbs}g</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_4px_#fbbf24]" />
                      <span className="text-white/40">Fats:</span>
                      <span className="font-bold text-white">{day.fat}g</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          <div className="w-full flex items-center justify-center gap-2 text-xs text-white/40 py-1 font-medium">
            <Info className="w-4 h-4 text-white/20" />
            <span>Hover over the bars to inspect calorie & macronutrient details</span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex justify-center items-center gap-6 pt-1 text-xs font-semibold relative z-10">
        {chartMode === 'calories' ? (
          <>
            <div className="flex items-center gap-2 text-white/60">
              <span className="w-3 h-3 rounded bg-emerald-400" />
              <span>Normal Calorie Intake</span>
            </div>
            <div className="flex items-center gap-2 text-white/60">
              <span className="w-3 h-3 rounded bg-rose-500" />
              <span>Over Daily Budget</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-white/60">
              <span className="w-3 h-3 rounded bg-emerald-400" />
              <span>Protein (g)</span>
            </div>
            <div className="flex items-center gap-2 text-white/60">
              <span className="w-3 h-3 rounded bg-sky-400" />
              <span>Carbs (g)</span>
            </div>
            <div className="flex items-center gap-2 text-white/60">
              <span className="w-3 h-3 rounded bg-amber-400" />
              <span>Fats (g)</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
