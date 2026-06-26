import { useState, useEffect, useRef, FormEvent } from 'react';
import {
  Plus,
  Search,
  BookOpen,
  Sparkles,
  PlusCircle,
  Check,
  Mic,
  MicOff,
  Trash2,
  Loader2,
  Volume2,
  AlertCircle,
  CornerDownRight,
  HelpCircle
} from 'lucide-react';
import { MealCategory, MealLog, CustomFood } from '../types';
import { FOOD_PRESETS } from '../data/presets';

interface LogFormProps {
  selectedDate: string;
  onAddLog: (log: Omit<MealLog, 'id' | 'timestamp'>) => void;
  customFoods: CustomFood[];
  onAddCustomFood: (food: CustomFood) => void;
}

export default function LogForm({ selectedDate, onAddLog, customFoods, onAddCustomFood }: LogFormProps) {
  // Input mode: 'manual' or 'voice'
  const [inputMode, setInputMode] = useState<'manual' | 'voice'>('manual');

  // Manual Form State
  const [name, setName] = useState('');
  const [calories, setCalories] = useState<number | ''>('');
  const [protein, setProtein] = useState<number | ''>('');
  const [carbs, setCarbs] = useState<number | ''>('');
  const [fat, setFat] = useState<number | ''>('');
  const [servingSize, setServingSize] = useState('1 serving');
  const [servingAmount, setServingAmount] = useState<number>(1);
  const [category, setCategory] = useState<MealCategory>('Breakfast');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);

  // Search & Library state (Left Card)
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'presets' | 'custom'>('presets');
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // Voice & AI State (Right Card - Voice Tab)
  const [isListening, setIsListening] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedMeals, setParsedMeals] = useState<any[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        // Show combined transcription
        const result = finalTranscript || interimTranscript;
        if (result) {
          setTranscription(result);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setAiError('Microphone access was denied. Please allow mic permissions in your browser settings.');
        } else if (event.error === 'no-speech') {
          // Silent speech error can be ignored or handled gently
        } else {
          setAiError(`Microphone issue: ${event.error}`);
        }
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Filter food libraries (Left Card)
  const allFoods = activeTab === 'presets' ? FOOD_PRESETS : customFoods;
  const filteredFoods = allFoods.filter(food =>
    food.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectFoodTemplate = (food: CustomFood) => {
    // Switch to manual input mode when choosing a template to let them edit/adjust easily
    setInputMode('manual');
    setName(food.name);
    setCalories(food.calories);
    setProtein(food.protein);
    setCarbs(food.carbs);
    setFat(food.fat);
    setServingSize(food.servingSize);
    setServingAmount(1); // Reset amount to 1
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const calVal = Number(calories) || 0;
    const protVal = Number(protein) || 0;
    const carbVal = Number(carbs) || 0;
    const fatVal = Number(fat) || 0;

    // Add meal log
    onAddLog({
      name: name.trim(),
      calories: calVal,
      protein: protVal,
      carbs: carbVal,
      fat: fatVal,
      servingSize: servingSize || '1 serving',
      servingAmount: Number(servingAmount) || 1,
      category,
      date: selectedDate,
    });

    // Optionally save as template
    if (saveAsTemplate) {
      const templateExists = customFoods.some(
        f => f.name.toLowerCase() === name.trim().toLowerCase()
      );
      if (!templateExists) {
        onAddCustomFood({
          id: `custom-${Date.now()}`,
          name: name.trim(),
          calories: calVal,
          protein: protVal,
          carbs: carbVal,
          fat: fatVal,
          servingSize: servingSize || '1 serving',
        });
      }
    }

    // Success notification
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 2000);

    // Reset Form
    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setServingSize('1 serving');
    setServingAmount(1);
    setSaveAsTemplate(false);
  };

  // Voice Recording Control
  const toggleListening = () => {
    setAiError(null);
    if (!recognitionRef.current) {
      setAiError('Native browser Speech Recognition is not supported. You can still type your food into the text box below for instant AI macro extraction!');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        setTranscription('');
        setParsedMeals([]);
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err: any) {
        console.error('Failed to start speech recognition:', err);
        setAiError('Could not start microphone. Please check settings.');
      }
    }
  };

  // Call the server Gemini Parser
  const handleParseSpeech = async () => {
    if (!transcription.trim()) {
      setAiError('Please dictate or type what you ate before parsing.');
      return;
    }

    setIsProcessing(true);
    setAiError(null);
    setParsedMeals([]);

    try {
      const response = await fetch('/api/parse-food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: transcription,
          defaultCategory: 'Breakfast',
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to contact Gemini food parsing service.');
      }

      const data = await response.json();
      if (data.items && Array.isArray(data.items) && data.items.length > 0) {
        setParsedMeals(data.items);
      } else {
        throw new Error('Gemini could not detect any foods. Please describe your meal with more detail (e.g., "I ate two bananas").');
      }
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Error occurred while contacting Gemini.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Confirm and save parsed meals
  const handleSaveParsedMeals = () => {
    if (parsedMeals.length === 0) return;

    parsedMeals.forEach(meal => {
      onAddLog({
        name: meal.name,
        calories: Number(meal.calories) || 0,
        protein: Number(meal.protein) || 0,
        carbs: Number(meal.carbs) || 0,
        fat: Number(meal.fat) || 0,
        servingSize: meal.servingSize || '1 serving',
        servingAmount: Number(meal.servingAmount) || 1,
        category: meal.category || 'Breakfast',
        date: selectedDate,
      });
    });

    setParsedMeals([]);
    setTranscription('');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 2500);
  };

  const handleSuggestionClick = (text: string) => {
    setTranscription(text);
    setAiError(null);
    setParsedMeals([]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="log-form-container">
      {/* Templates & Library Finder (Left 5 cols) */}
      <div className="lg:col-span-5 bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[32px] shadow-xl flex flex-col space-y-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-white">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <h3 className="font-semibold text-sm">Quick Logs & Library</h3>
          </div>
          <span className="text-[10px] bg-white/10 text-emerald-300 px-2 py-0.5 rounded font-bold uppercase tracking-wider border border-white/10">Presets</span>
        </div>

        {/* Tab selector */}
        <div className="flex bg-white/5 p-1 rounded-xl text-xs font-semibold border border-white/10">
          <button
            type="button"
            onClick={() => { setActiveTab('presets'); setSearchQuery(''); }}
            className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'presets' ? 'bg-emerald-400 text-emerald-950 font-bold shadow-md shadow-emerald-500/20' : 'text-emerald-200/60 hover:text-white'}`}
          >
            System Presets
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('custom'); setSearchQuery(''); }}
            className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'custom' ? 'bg-emerald-400 text-emerald-950 font-bold shadow-md shadow-emerald-500/20' : 'text-emerald-200/60 hover:text-white'}`}
          >
            My Custom ({customFoods.length})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-emerald-300/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-emerald-400 focus:bg-white/15 outline-none transition-all text-white placeholder-white/30"
            placeholder={`Search ${activeTab === 'presets' ? 'preloaded foods' : 'your templates'}...`}
          />
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto max-h-[290px] pr-1 space-y-2.5">
          {filteredFoods.length > 0 ? (
            filteredFoods.map(food => (
              <button
                key={food.id}
                type="button"
                onClick={() => selectFoodTemplate(food)}
                className="w-full text-left p-3 rounded-2xl border border-white/10 hover:border-emerald-400/50 hover:bg-white/5 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-xs text-white group-hover:text-emerald-300 transition-colors">
                    {food.name}
                  </div>
                  <div className="text-[10px] text-white/40 font-medium">
                    Serving: {food.servingSize} • <span className="text-emerald-300 font-semibold">{food.calories} kcal</span>
                  </div>
                </div>

                {/* Micro Macros pill */}
                <div className="flex items-center gap-1.5 text-[9px] font-bold">
                  <span className="bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/10">P: {Math.round(food.protein)}g</span>
                  <span className="bg-sky-500/15 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/10">C: {Math.round(food.carbs)}g</span>
                  <span className="bg-amber-500/15 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/10">F: {Math.round(food.fat)}g</span>
                </div>
              </button>
            ))
          ) : (
            <div className="text-center py-8 text-white/40 text-xs font-medium space-y-1">
              <p>No templates found.</p>
              {activeTab === 'custom' && (
                <p className="text-[10px] text-white/30 font-normal">
                  Toggle "Save as custom template" in the manual log to build your library.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Container: Tabbed Intake Panel */}
      <div className="lg:col-span-7 flex flex-col space-y-4">
        {/* Toggle between Manual and Voice */}
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 max-w-sm">
          <button
            type="button"
            onClick={() => setInputMode('manual')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${inputMode === 'manual' ? 'bg-emerald-400 text-emerald-950 shadow-md shadow-emerald-500/10' : 'text-emerald-200 hover:text-white'}`}
          >
            <PlusCircle className="w-4 h-4" />
            Manual Entry
          </button>
          <button
            type="button"
            onClick={() => setInputMode('voice')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${inputMode === 'voice' ? 'bg-emerald-400 text-emerald-950 shadow-md shadow-emerald-500/10' : 'text-emerald-200 hover:text-white'}`}
          >
            <Mic className="w-4 h-4 animate-pulse" />
            AI Voice Log
          </button>
        </div>

        {/* Option A: Manual Entry Form */}
        {inputMode === 'manual' ? (
          <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[32px] shadow-xl flex flex-col space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-white">
                <PlusCircle className="w-4 h-4 text-emerald-400" />
                <h3 className="font-semibold text-sm">Log Food Intake</h3>
              </div>
              <span className="text-[10px] bg-white/10 text-emerald-300 px-2 py-0.5 rounded font-bold uppercase tracking-wider border border-white/10">Manual Entry</span>
            </div>

            {/* Name and Serving Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">Food / Meal Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-emerald-400 focus:bg-white/15 outline-none transition-all text-white font-medium placeholder-white/30"
                  placeholder="e.g. Grilled Chicken, Oatmeal"
                  required
                  id="food-name-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">Serving Unit</label>
                  <input
                    type="text"
                    value={servingSize}
                    onChange={(e) => setServingSize(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-emerald-400 focus:bg-white/15 outline-none transition-all text-white placeholder-white/30"
                    placeholder="e.g. 100g, 1 cup"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">Amount</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="50"
                    value={servingAmount}
                    onChange={(e) => setServingAmount(Math.max(0.05, parseFloat(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-emerald-400 focus:bg-white/15 outline-none transition-all text-white font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Meal Category & Calories */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">Meal Type</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Breakfast', 'Lunch', 'Dinner', 'Snack'] as MealCategory[]).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`py-2 text-[10px] font-bold text-center border rounded-xl transition-all cursor-pointer ${category === cat ? 'bg-emerald-400 border-emerald-400 text-emerald-950 font-bold shadow-md shadow-emerald-500/20' : 'border-white/10 text-emerald-200 hover:bg-white/5'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-amber-400 uppercase tracking-widest">Calories (kcal)</label>
                <input
                  type="number"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-amber-400 focus:bg-white/15 outline-none transition-all text-white font-bold"
                  placeholder="0 kcal"
                  min="0"
                  required
                  id="food-calories-input"
                />
              </div>
            </div>

            {/* Macronutrients Inputs */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">Macronutrients (grams)</label>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5 p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                  <label className="block text-[10px] font-bold text-emerald-300">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-emerald-400 outline-none text-white font-semibold"
                    placeholder="0"
                    min="0"
                    id="food-protein-input"
                  />
                </div>

                <div className="space-y-1.5 p-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/20">
                  <label className="block text-[10px] font-bold text-sky-300">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-sky-400 outline-none text-white font-semibold"
                    placeholder="0"
                    min="0"
                    id="food-carbs-input"
                  />
                </div>

                <div className="space-y-1.5 p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                  <label className="block text-[10px] font-bold text-amber-300">Fats (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fat}
                    onChange={(e) => setFat(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-amber-400 outline-none text-white font-semibold"
                    placeholder="0"
                    min="0"
                    id="food-fat-input"
                  />
                </div>
              </div>
            </div>

            {/* Extra options and action button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveAsTemplate}
                  onChange={(e) => setSaveAsTemplate(e.target.checked)}
                  className="w-4 h-4 text-emerald-500 border-white/10 bg-white/5 rounded focus:ring-emerald-400 cursor-pointer"
                />
                <span className="text-xs font-semibold text-emerald-300/80 hover:text-white transition-colors flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  Save as food template
                </span>
              </label>

              <button
                type="submit"
                className="px-6 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-xs rounded-full flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer self-stretch sm:self-auto"
                id="log-food-submit-btn"
              >
                <Plus className="w-4 h-4" /> Log to Daily Entry
              </button>
            </div>
          </form>
        ) : (
          /* Option B: Voice/Microphone Dictation and AI Parser */
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[32px] shadow-xl flex flex-col space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-white">
                <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                <h3 className="font-semibold text-sm">Dictate Meal Intake</h3>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-bold uppercase tracking-wider border border-emerald-500/20">AI Speech Recognition</span>
            </div>

            {/* Mic Button & Sound Waves Panel */}
            <div className="flex flex-col items-center justify-center py-6 bg-white/5 border border-white/10 rounded-2xl relative overflow-hidden">
              <button
                type="button"
                onClick={toggleListening}
                className={`w-20 h-20 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-lg relative z-10 ${
                  isListening
                    ? 'bg-red-500 border-red-400 text-white animate-pulse shadow-red-500/30'
                    : 'bg-emerald-400 border-emerald-300 text-emerald-950 hover:bg-emerald-300 shadow-emerald-500/20'
                }`}
                title={isListening ? 'Stop recording' : 'Start speaking'}
              >
                {isListening ? (
                  <MicOff className="w-8 h-8" />
                ) : (
                  <Mic className="w-8 h-8" />
                )}
              </button>

              <div className="mt-4 text-center space-y-1 z-10">
                <p className="text-xs font-bold text-white">
                  {isListening ? 'Listening to your voice...' : 'Tap the microphone to speak your meal'}
                </p>
                <p className="text-[10px] text-white/50">
                  {isListening ? 'Click again when finished' : 'Describe your breakfast, lunch, snack, or dinner naturally'}
                </p>
              </div>

              {/* Sound waves graphic */}
              {isListening && (
                <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-20 pointer-events-none">
                  {Array.from({ length: 15 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-1.5 bg-red-400 rounded-full animate-bounce"
                      style={{
                        height: `${Math.floor(Math.random() * 32) + 12}px`,
                        animationDelay: `${i * 0.07}s`,
                        animationDuration: '0.6s'
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Suggestions Quick Log Pills */}
            {!isListening && parsedMeals.length === 0 && (
              <div className="space-y-1.5">
                <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">
                  <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
                  Try Speaking or Click to Test:
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'I had rolling oats with berries and a cup of greek yogurt for breakfast',
                    'A double cheeseburger, French fries, and diet soda for lunch',
                    'Snacked on a handful of almonds and a protein bar',
                    'Had 200g of grilled chicken with some brown rice for dinner'
                  ].map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSuggestionClick(sug)}
                      className="text-[10px] text-emerald-100 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-2.5 py-1.5 text-left transition-all cursor-pointer"
                    >
                      "{sug}"
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Transcription Display (Editable text area so they can correct it) */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-emerald-300/80 uppercase tracking-widest">Your Voice Transcript</label>
              <textarea
                value={transcription}
                onChange={(e) => setTranscription(e.target.value)}
                className="w-full h-24 p-3 text-xs rounded-xl bg-white/10 border border-white/10 focus:border-emerald-400 focus:bg-white/15 outline-none transition-all text-white placeholder-white/20 font-medium leading-relaxed resize-none"
                placeholder="Speak above or type your exact intake description directly here (e.g. 'I ate 3 boiled eggs and an avocado')..."
              />
            </div>

            {/* Action Trigger Buttons */}
            <div className="flex items-center justify-end gap-3">
              {transcription.trim() && (
                <button
                  type="button"
                  onClick={() => { setTranscription(''); setParsedMeals([]); setAiError(null); }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-xs font-semibold rounded-full transition-all cursor-pointer"
                >
                  Clear
                </button>
              )}

              <button
                type="button"
                onClick={handleParseSpeech}
                disabled={isProcessing || !transcription.trim()}
                className={`px-6 py-2.5 text-xs font-bold rounded-full flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                  !transcription.trim()
                    ? 'bg-white/5 border border-white/5 text-white/30 cursor-not-allowed'
                    : 'bg-emerald-400 hover:bg-emerald-300 text-emerald-950 shadow-emerald-500/25'
                }`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    AI Analyzing Foods...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Parse Intake with AI
                  </>
                )}
              </button>
            </div>

            {/* Error Message banner */}
            {aiError && (
              <div className="p-3.5 bg-red-500/15 border border-red-500/20 rounded-xl flex items-start gap-2.5 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <p className="leading-normal">{aiError}</p>
              </div>
            )}

            {/* Parsed Output Review Box (Where users review Gemini's estimations before saving) */}
            {parsedMeals.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-white/10 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">AI Parsed Foods Check:</span>
                  </div>
                  <span className="text-[9px] bg-emerald-500/15 border border-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-bold uppercase">Estimated macros</span>
                </div>

                <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                  {parsedMeals.map((meal, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white/5 border border-white/10 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <CornerDownRight className="w-3 h-3 text-emerald-400" />
                          <span className="text-xs font-bold text-white">{meal.name}</span>
                          <span className="text-[9px] bg-white/10 text-emerald-300 px-1.5 py-0.5 rounded font-bold uppercase">{meal.category}</span>
                        </div>
                        <p className="text-[10px] text-white/40">Estimated Serving: <span className="font-semibold text-white/60">{meal.servingAmount || 1} {meal.servingSize || 'serving'}</span></p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-xs font-bold text-amber-300">{meal.calories}</span>
                          <span className="text-[9px] text-white/40 font-medium"> kcal</span>
                        </div>

                        <div className="flex gap-1.5 text-[9px] font-bold">
                          <span className="bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/10">P: {Math.round(meal.protein)}g</span>
                          <span className="bg-sky-500/15 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/10">C: {Math.round(meal.carbs)}g</span>
                          <span className="bg-amber-500/15 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/10">F: {Math.round(meal.fat)}g</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setParsedMeals(prev => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-white/40 hover:text-red-400 hover:bg-white/5 rounded transition-all cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setParsedMeals([])}
                    className="px-4 py-2 border border-white/10 hover:bg-white/5 text-xs text-white/70 hover:text-white rounded-full transition-all cursor-pointer"
                  >
                    Discard All
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveParsedMeals}
                    className="px-5 py-2 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-xs rounded-full flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer animate-pulse"
                  >
                    <Check className="w-4 h-4" /> Confirm & Log Items
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Global/form Success toast */}
        {showSuccessToast && (
          <div className="p-3 bg-emerald-500 border border-emerald-400 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg animate-fade-in absolute bottom-4 right-4 z-40">
            <Check className="w-4 h-4" /> Added to your daily journal successfully!
          </div>
        )}
      </div>
    </div>
  );
}
