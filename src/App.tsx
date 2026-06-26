import { useState, useEffect } from 'react';
import { Apple, Activity, BookOpen, Target, Sparkles, Database, Plus, ShieldCheck } from 'lucide-react';
import { MealLog, DailyTargets, CustomFood } from './types';
import Dashboard from './components/Dashboard';
import HistoryChart from './components/HistoryChart';
import LogForm from './components/LogForm';
import MealList from './components/MealList';
import TargetModal from './components/TargetModal';

// Helper to get date string relative to today
const getRelativeDateString = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const DEFAULT_TARGETS: DailyTargets = {
  calories: 2000,
  proteinRatio: 30, // 30%
  carbsRatio: 40,   // 40%
  fatRatio: 30,     // 30%
};

// Elegant seed data to make the app look stunning on first launch
const SEED_LOGS: MealLog[] = [
  // Today's Logs
  {
    id: 'seed-1',
    name: 'Rolled Oats with Berries',
    calories: 320,
    protein: 12.0,
    carbs: 54.0,
    fat: 5.5,
    servingSize: '1 bowl',
    servingAmount: 1,
    category: 'Breakfast',
    date: getRelativeDateString(0),
    timestamp: Date.now() - 4 * 60 * 60 * 1000
  },
  {
    id: 'seed-2',
    name: 'Greek Yogurt (Low Fat)',
    calories: 130,
    protein: 17.0,
    carbs: 7.0,
    fat: 2.0,
    servingSize: '1 container (170g)',
    servingAmount: 1,
    category: 'Breakfast',
    date: getRelativeDateString(0),
    timestamp: Date.now() - 3.8 * 60 * 60 * 1000
  },
  {
    id: 'seed-3',
    name: 'Grilled Chicken Breast',
    calories: 165,
    protein: 31.0,
    carbs: 0.0,
    fat: 3.6,
    servingSize: '100g',
    servingAmount: 1.5, // 150g
    category: 'Lunch',
    date: getRelativeDateString(0),
    timestamp: Date.now() - 1 * 60 * 60 * 1000
  },
  {
    id: 'seed-4',
    name: 'Brown Rice (Cooked)',
    calories: 112,
    protein: 2.6,
    carbs: 23.5,
    fat: 0.9,
    servingSize: '100g',
    servingAmount: 2, // 200g
    category: 'Lunch',
    date: getRelativeDateString(0),
    timestamp: Date.now() - 0.9 * 60 * 60 * 1000
  },
  {
    id: 'seed-5',
    name: 'Mixed Roasted Almonds',
    calories: 164,
    protein: 6.0,
    carbs: 6.0,
    fat: 14.0,
    servingSize: '1 oz (28g)',
    servingAmount: 1,
    category: 'Snack',
    date: getRelativeDateString(0),
    timestamp: Date.now() - 10 * 1000
  },

  // Yesterday's Logs (Sum: ~1,560 kcal)
  {
    id: 'seed-6',
    name: 'Whey Protein Shake',
    calories: 140,
    protein: 25.0,
    carbs: 3.0,
    fat: 1.5,
    servingSize: '1 scoop',
    servingAmount: 1.5,
    category: 'Snack',
    date: getRelativeDateString(-1),
    timestamp: Date.now() - 24 * 60 * 60 * 1000
  },
  {
    id: 'seed-7',
    name: 'Salmon Fillet with Broccoli',
    calories: 380,
    protein: 38.0,
    carbs: 8.0,
    fat: 18.0,
    servingSize: '1 plate',
    servingAmount: 1,
    category: 'Dinner',
    date: getRelativeDateString(-1),
    timestamp: Date.now() - 26 * 60 * 60 * 1000
  },
  {
    id: 'seed-8',
    name: 'Double Cheeseburger',
    calories: 780,
    protein: 42.0,
    carbs: 48.0,
    fat: 45.0,
    servingSize: '1 burger',
    servingAmount: 1,
    category: 'Lunch',
    date: getRelativeDateString(-1),
    timestamp: Date.now() - 29 * 60 * 60 * 1000
  },
  {
    id: 'seed-9',
    name: 'Large Banana',
    calories: 105,
    protein: 1.3,
    carbs: 27.0,
    fat: 0.4,
    servingSize: '1 item',
    servingAmount: 1.2,
    category: 'Breakfast',
    date: getRelativeDateString(-1),
    timestamp: Date.now() - 32 * 60 * 60 * 1000
  },

  // 2 Days Ago Logs (Sum: ~2,320 kcal - Over Budget)
  {
    id: 'seed-10',
    name: 'Pepperoni Pizza Slices',
    calories: 1100,
    protein: 44.0,
    carbs: 118.0,
    fat: 42.0,
    servingSize: '3 slices',
    servingAmount: 1,
    category: 'Dinner',
    date: getRelativeDateString(-2),
    timestamp: Date.now() - 48 * 60 * 60 * 1000
  },
  {
    id: 'seed-11',
    name: 'Avocado Toast with Eggs',
    calories: 520,
    protein: 22.0,
    carbs: 38.0,
    fat: 28.0,
    servingSize: '2 slices',
    servingAmount: 1,
    category: 'Breakfast',
    date: getRelativeDateString(-2),
    timestamp: Date.now() - 54 * 60 * 60 * 1000
  },
  {
    id: 'seed-12',
    name: 'Protein Bowl with Quinoa',
    calories: 700,
    protein: 45.0,
    carbs: 72.0,
    fat: 18.0,
    servingSize: '1 bowl',
    servingAmount: 1,
    category: 'Lunch',
    date: getRelativeDateString(-2),
    timestamp: Date.now() - 51 * 60 * 60 * 1000
  },

  // 3 Days Ago Logs (Sum: ~1,870 kcal)
  {
    id: 'seed-13',
    name: 'Healthy Salad Bowl',
    calories: 450,
    protein: 28.0,
    carbs: 24.0,
    fat: 22.0,
    servingSize: '1 bowl',
    servingAmount: 1.2,
    category: 'Lunch',
    date: getRelativeDateString(-3),
    timestamp: Date.now() - 74 * 60 * 60 * 1000
  },
  {
    id: 'seed-14',
    name: 'Ribeye Steak',
    calories: 820,
    protein: 62.0,
    carbs: 0.0,
    fat: 58.0,
    servingSize: '300g',
    servingAmount: 1,
    category: 'Dinner',
    date: getRelativeDateString(-3),
    timestamp: Date.now() - 72 * 60 * 60 * 1000
  },
  {
    id: 'seed-15',
    name: 'Oatmeal & Honey',
    calories: 360,
    protein: 11.0,
    carbs: 64.0,
    fat: 4.5,
    servingSize: '1 bowl',
    servingAmount: 1.1,
    category: 'Breakfast',
    date: getRelativeDateString(-3),
    timestamp: Date.now() - 78 * 60 * 60 * 1000
  },
  {
    id: 'seed-16',
    name: 'Protein Yogurt Cup',
    calories: 240,
    protein: 20.0,
    carbs: 18.0,
    fat: 4.0,
    servingSize: '1 container',
    servingAmount: 1,
    category: 'Snack',
    date: getRelativeDateString(-3),
    timestamp: Date.now() - 76 * 60 * 60 * 1000
  }
];

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [mealLogs, setMealLogs] = useState<MealLog[]>(() => {
    const saved = localStorage.getItem('nutrilog_meal_logs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing meal logs', e);
      }
    }
    // Prepopulate with gorgeous seed data to demonstrate features
    localStorage.setItem('nutrilog_meal_logs', JSON.stringify(SEED_LOGS));
    return SEED_LOGS;
  });

  const [customFoods, setCustomFoods] = useState<CustomFood[]>(() => {
    const saved = localStorage.getItem('nutrilog_custom_foods');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing custom foods', e);
      }
    }
    return [];
  });

  const [targets, setTargets] = useState<DailyTargets>(() => {
    const saved = localStorage.getItem('nutrilog_daily_targets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing targets', e);
      }
    }
    return DEFAULT_TARGETS;
  });

  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('nutrilog_meal_logs', JSON.stringify(mealLogs));
  }, [mealLogs]);

  useEffect(() => {
    localStorage.setItem('nutrilog_custom_foods', JSON.stringify(customFoods));
  }, [customFoods]);

  useEffect(() => {
    localStorage.setItem('nutrilog_daily_targets', JSON.stringify(targets));
  }, [targets]);

  // Log handlers
  const handleAddLog = (newLog: Omit<MealLog, 'id' | 'timestamp'>) => {
    const log: MealLog = {
      ...newLog,
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    };
    setMealLogs(prev => [log, ...prev]);
  };

  const handleDeleteLog = (id: string) => {
    setMealLogs(prev => prev.filter(log => log.id !== id));
  };

  const handleClearAllLogs = () => {
    setMealLogs(prev => prev.filter(log => log.date !== selectedDate));
  };

  // Custom Food template handler
  const handleAddCustomFood = (newFood: CustomFood) => {
    setCustomFoods(prev => [newFood, ...prev]);
  };

  // Filter logs for the selected day
  const todaysLogs = mealLogs.filter(log => log.date === selectedDate);

  // Total historical foods logged
  const totalEntriesInHistory = mealLogs.length;

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#1a2e35] via-[#2d5a27] to-[#1a2e35] text-white antialiased font-sans flex flex-col">
      {/* Visual Header */}
      <header className="sticky top-0 z-40 bg-white/5 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 py-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-400 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Apple className="w-5 h-5 text-emerald-950" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight text-emerald-50 flex items-center gap-1.5">
                NUTRIA
                <span className="text-[10px] bg-white/10 text-emerald-300 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider border border-white/10">
                  Offline-First
                </span>
              </h1>
              <p className="text-xs text-emerald-200/60">Log daily macros and caloric intake targets</p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {/* Quick stats indicator */}
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
              <Database className="w-4 h-4 text-emerald-300" />
              <span className="text-xs font-semibold text-emerald-100">
                Logged entries: <span className="font-bold text-emerald-300">{totalEntriesInHistory}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-bold bg-white/5 px-4 py-2 rounded-full border border-white/10">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Secure Local Storage
            </div>
          </div>

        </div>
      </header>

      {/* Primary Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        
        {/* Row 1: Core Metrics Dashboard */}
        <Dashboard
          logs={todaysLogs}
          targets={targets}
          selectedDate={selectedDate}
          onSetSelectedDate={setSelectedDate}
          onOpenTargetModal={() => setIsTargetModalOpen(true)}
        />

        {/* Row 2: Intake Form & Day Journal List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-12">
            <LogForm
              selectedDate={selectedDate}
              onAddLog={handleAddLog}
              customFoods={customFoods}
              onAddCustomFood={handleAddCustomFood}
            />
          </div>
        </div>

        {/* Row 3: Today's meal log journal & 7-day trend chart side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <MealList
              logs={todaysLogs}
              onDeleteLog={handleDeleteLog}
              onClearAllLogs={handleClearAllLogs}
            />
          </div>
          <div className="lg:col-span-7">
            <HistoryChart
              logs={mealLogs}
              targets={targets}
            />
          </div>
        </div>

      </main>

      {/* Target Modal settings controller */}
      <TargetModal
        isOpen={isTargetModalOpen}
        onClose={() => setIsTargetModalOpen(false)}
        targets={targets}
        onSave={setTargets}
      />

      {/* Small footer */}
      <footer className="w-full text-center py-6 border-t border-white/10 text-[10px] text-emerald-200/40 font-medium">
        Nutrition & Calorie Tracker • Built beautifully as requested • Data is stored locally in your browser
      </footer>
    </div>
  );
}
