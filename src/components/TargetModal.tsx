import { useState, useEffect } from 'react';
import { X, Target, RefreshCw } from 'lucide-react';
import { DailyTargets } from '../types';

interface TargetModalProps {
  isOpen: boolean;
  onClose: () => void;
  targets: DailyTargets;
  onSave: (targets: DailyTargets) => void;
}

export default function TargetModal({ isOpen, onClose, targets, onSave }: TargetModalProps) {
  const [calories, setCalories] = useState<number>(targets.calories);
  const [proteinRatio, setProteinRatio] = useState<number>(targets.proteinRatio);
  const [carbsRatio, setCarbsRatio] = useState<number>(targets.carbsRatio);
  const [fatRatio, setFatRatio] = useState<number>(targets.fatRatio);

  useEffect(() => {
    setCalories(targets.calories);
    setProteinRatio(targets.proteinRatio);
    setCarbsRatio(targets.carbsRatio);
    setFatRatio(targets.fatRatio);
  }, [targets]);

  if (!isOpen) return null;

  const totalPercentage = proteinRatio + carbsRatio + fatRatio;
  const isBalanced = totalPercentage === 100;

  const handleAutoBalance = () => {
    const total = proteinRatio + carbsRatio + fatRatio;
    if (total === 0) {
      setProteinRatio(30);
      setCarbsRatio(40);
      setFatRatio(30);
      return;
    }
    const scale = 100 / total;
    const newP = Math.round(proteinRatio * scale);
    const newC = Math.round(carbsRatio * scale);
    const newF = 100 - newP - newC; // Ensure exactly 100% due to rounding
    setProteinRatio(newP);
    setCarbsRatio(newC);
    setFatRatio(newF);
  };

  const handleSave = () => {
    if (!isBalanced) {
      alert('Your macronutrient ratio ratios must sum to exactly 100%!');
      return;
    }
    onSave({
      calories: Number(calories) || 2000,
      proteinRatio,
      carbsRatio,
      fatRatio,
    });
    onClose();
  };

  // Convert ratios to grams for display based on calories target
  // Protein: 4 kcal/g, Carbs: 4 kcal/g, Fat: 9 kcal/g
  const calcGrams = (ratio: number, kcal: number, kcalPerGram: number) => {
    const targetKcal = (ratio / 100) * kcal;
    return Math.round(targetKcal / kcalPerGram);
  };

  const pGrams = calcGrams(proteinRatio, calories, 4);
  const cGrams = calcGrams(carbsRatio, calories, 4);
  const fGrams = calcGrams(fatRatio, calories, 9);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
      <div 
        className="w-full max-w-md bg-[#0b1329]/90 backdrop-blur-2xl border border-white/15 rounded-[32px] shadow-2xl overflow-hidden transform transition-all relative"
        id="target-modal-container"
      >
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/5 relative z-10">
          <div className="flex items-center gap-2 text-white">
            <Target className="w-5 h-5 text-emerald-400" />
            <h3 className="font-semibold text-lg text-white">Set Daily Targets</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-emerald-200/50 hover:text-white transition-colors"
            id="close-modal-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 relative z-10">
          {/* Calorie Goal */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-300/60">
              Daily Calorie Target (kcal)
            </label>
            <input
              type="number"
              value={calories === 0 ? '' : calories}
              onChange={(e) => setCalories(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 outline-none transition-all text-white font-semibold placeholder-white/20"
              placeholder="e.g. 2000"
              min="500"
              max="10000"
              id="calorie-target-input"
            />
          </div>

          <hr className="border-white/10" />

          {/* Macros Header */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white">Macronutrient Ratios</span>
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2.5 py-1 rounded-lg font-bold border ${isBalanced ? 'bg-emerald-400/20 text-emerald-300 border-emerald-400/30' : 'bg-rose-400/20 text-rose-300 border-rose-400/30'}`}>
                Total: {totalPercentage}%
              </span>
              {!isBalanced && (
                <button
                  onClick={handleAutoBalance}
                  className="flex items-center gap-1 text-xs text-emerald-950 hover:text-emerald-900 font-bold bg-emerald-400 hover:bg-emerald-300 px-2.5 py-1 rounded-lg transition-all"
                  title="Scale ratios to sum to 100%"
                  id="autobalance-btn"
                >
                  <RefreshCw className="w-3 h-3" /> Auto-Balance
                </button>
              )}
            </div>
          </div>

          {/* Sliders for macros */}
          <div className="space-y-4">
            {/* Protein */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-emerald-400 font-bold">Protein ({proteinRatio}%)</span>
                <span className="text-white/40">{pGrams}g</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={proteinRatio}
                onChange={(e) => setProteinRatio(parseInt(e.target.value) || 0)}
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

            {/* Carbs */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-sky-400 font-bold">Carbohydrates ({carbsRatio}%)</span>
                <span className="text-white/40">{cGrams}g</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={carbsRatio}
                onChange={(e) => setCarbsRatio(parseInt(e.target.value) || 0)}
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
            </div>

            {/* Fat */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-amber-400 font-bold">Fats ({fatRatio}%)</span>
                <span className="text-white/40">{fGrams}g</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={fatRatio}
                onChange={(e) => setFatRatio(parseInt(e.target.value) || 0)}
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
            </div>
          </div>

          {/* Quick templates */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-emerald-300/60 uppercase tracking-widest block">Quick Presets</span>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => { setProteinRatio(30); setCarbsRatio(40); setFatRatio(30); }}
                className="px-2.5 py-2 text-xs text-center bg-white/5 border border-white/10 hover:border-emerald-400 hover:bg-emerald-400/10 text-white rounded-xl font-semibold transition-all"
              >
                Balanced (30/40/30)
              </button>
              <button
                onClick={() => { setProteinRatio(40); setCarbsRatio(30); setFatRatio(30); }}
                className="px-2.5 py-2 text-xs text-center bg-white/5 border border-white/10 hover:border-emerald-400 hover:bg-emerald-400/10 text-white rounded-xl font-semibold transition-all"
              >
                High Protein (40/30/30)
              </button>
              <button
                onClick={() => { setProteinRatio(20); setCarbsRatio(15); setFatRatio(65); }}
                className="px-2.5 py-2 text-xs text-center bg-white/5 border border-white/10 hover:border-emerald-400 hover:bg-emerald-400/10 text-white rounded-xl font-semibold transition-all"
              >
                Low Carb/Keto (20/15/65)
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-white/5 flex items-center justify-end gap-3 relative z-10">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-sm text-emerald-200/60 hover:text-white hover:bg-white/5 font-semibold rounded-xl transition-all"
            id="cancel-modal-btn"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!isBalanced}
            className={`px-6 py-2.5 text-sm font-bold rounded-xl transition-all shadow-md ${isBalanced ? 'bg-emerald-400 text-emerald-950 hover:bg-emerald-300 cursor-pointer shadow-emerald-500/10' : 'bg-white/10 text-white/30 border border-white/10 cursor-not-allowed'}`}
            id="save-modal-btn"
          >
            Save Targets
          </button>
        </div>
      </div>
    </div>
  );
}
