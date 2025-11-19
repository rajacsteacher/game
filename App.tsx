import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState } from './types';
import { generateGameWord, validateWord } from './services/geminiService';
import { FlowerSpray } from './components/FlowerSpray';
import { Play, RefreshCw, Trophy, Flower, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [score, setScore] = useState(0);
  const [wordLength, setWordLength] = useState<string>('4');
  const [targetWord, setTargetWord] = useState<string>('');
  const [userGuess, setUserGuess] = useState<string[]>([]);
  const [revealedIndex, setRevealedIndex] = useState<number>(-1);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState<string>('');
  const [isError, setIsError] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Reset refs when length changes
  useEffect(() => {
    inputRefs.current = inputRefs.current.slice(0, parseInt(wordLength) || 0);
  }, [wordLength]);

  const startGameSetup = () => {
    setGameState(GameState.SETUP);
    setMessage('');
  };

  const initGameRound = useCallback(async () => {
    const length = parseInt(wordLength);
    if (isNaN(length) || length < 3 || length > 10) {
      setMessage('Please enter a number between 3 and 10.');
      setIsError(true);
      return;
    }

    setGameState(GameState.LOADING);
    setMessage('');
    setIsError(false);
    setAttempts(0);
    setIsValidating(false);

    try {
      const word = await generateGameWord(length);
      setTargetWord(word);
      
      // Setup initial guess array
      const newGuess = new Array(word.length).fill('');
      // Pick a random index to reveal
      const revealIdx = Math.floor(Math.random() * word.length);
      setRevealedIndex(revealIdx);
      newGuess[revealIdx] = word[revealIdx];
      
      setUserGuess(newGuess);
      setGameState(GameState.PLAYING);
      
      // Focus first empty input
      setTimeout(() => {
        const firstEmpty = revealIdx === 0 ? 1 : 0;
        inputRefs.current[firstEmpty]?.focus();
      }, 100);

    } catch (error) {
      setMessage('Failed to load word. Try again.');
      setIsError(true);
      setGameState(GameState.SETUP);
    }
  }, [wordLength]);

  const handleInputChange = (index: number, value: string) => {
    if (gameState !== GameState.PLAYING || isValidating) return;

    // Only allow letters
    if (value && !/^[a-zA-Z]$/.test(value)) return;

    const newVal = value.toUpperCase();
    const newGuess = [...userGuess];
    newGuess[index] = newVal;
    setUserGuess(newGuess);

    // Auto-advance logic
    if (newVal) {
      let nextIndex = index + 1;
      // Skip revealed index if next is revealed
      if (nextIndex === revealedIndex) nextIndex++;
      
      if (nextIndex < targetWord.length) {
        inputRefs.current[nextIndex]?.focus();
      }
    }

    // Check if full
    if (newGuess.every(char => char !== '')) {
       checkWord(newGuess.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !userGuess[index]) {
      let prevIndex = index - 1;
      if (prevIndex === revealedIndex) prevIndex--;
      if (prevIndex >= 0) {
        inputRefs.current[prevIndex]?.focus();
      }
    }
  };

  const handleSuccess = () => {
      setScore(prev => prev + 1);
      setGameState(GameState.SUCCESS);
      setMessage('Perfect! 🌸');
      setIsError(false);

      // Automatically load next word after delay
      setTimeout(() => {
        initGameRound();
      }, 3000);
  };

  const handleIncorrectAttempt = () => {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      
      if (newAttempts >= 3) {
        setGameState(GameState.GAME_OVER);
        setMessage(`Game Over! The word was ${targetWord}`);
        setIsError(true);
      } else {
        setMessage('Wrong.. try another');
        setIsError(true);
        
        setTimeout(() => {
           const firstEmpty = revealedIndex === 0 ? 1 : 0;
           inputRefs.current[firstEmpty]?.focus();
        }, 500);
      }
  };

  const checkWord = async (guess: string) => {
    // Sanity check: if the revealed letter was changed (shouldn't happen due to UI, but logic check)
    if (guess[revealedIndex] !== targetWord[revealedIndex]) {
         handleIncorrectAttempt();
         return;
    }

    // 1. Exact match with target word -> Instant success
    if (guess === targetWord) {
      handleSuccess();
      return;
    }

    // 2. Check if valid word via API
    setIsValidating(true);
    // Clear message or show checking...
    setMessage(''); 
    
    try {
        const isValid = await validateWord(guess);
        setIsValidating(false);
        
        if (isValid) {
            handleSuccess();
        } else {
            handleIncorrectAttempt();
        }
    } catch (e) {
        setIsValidating(false);
        handleIncorrectAttempt();
    }
  };

  const resetGame = () => {
    setScore(0);
    setWordLength('4');
    setGameState(GameState.IDLE);
    setMessage('');
    setIsValidating(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-pink-50 to-purple-100">
      
      {/* Success Effect */}
      {gameState === GameState.SUCCESS && <FlowerSpray />}

      {/* Header */}
      <header className="absolute top-0 w-full p-6 flex justify-between items-center">
        <div className="flex items-center space-x-2 text-pink-600">
          <Flower size={32} />
          <h1 className="text-2xl font-bold font-serif tracking-wide">FloralGuess</h1>
        </div>
        {gameState !== GameState.IDLE && (
          <div className="bg-white px-4 py-2 rounded-full shadow-sm flex items-center space-x-2 text-pink-600 font-bold">
            <Trophy size={20} />
            <span>Score: {score}</span>
          </div>
        )}
      </header>

      {/* Main Content Card */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 w-full max-w-xl transition-all duration-500 border border-white/50">
        
        {/* IDLE STATE */}
        {gameState === GameState.IDLE && (
          <div className="text-center py-12">
            <h2 className="text-4xl font-bold text-gray-800 mb-6">Ready to Bloom?</h2>
            <p className="text-gray-600 mb-8 text-lg">Guess the hidden words and collect flowers!</p>
            <button
              onClick={startGameSetup}
              className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-pink-500 font-lg rounded-full hover:bg-pink-600 hover:shadow-lg hover:-translate-y-1 focus:outline-none ring-offset-2 focus:ring-2 ring-pink-400"
            >
              <Play className="mr-2 fill-current" />
              Start Game
            </button>
          </div>
        )}

        {/* SETUP STATE */}
        {gameState === GameState.SETUP && (
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">How many letters?</h2>
            <div className="flex flex-col items-center space-y-6">
              <div className="relative">
                <input
                  type="number"
                  min="3"
                  max="10"
                  value={wordLength}
                  onChange={(e) => setWordLength(e.target.value)}
                  className="w-24 text-center text-3xl font-bold p-4 border-b-4 border-pink-300 bg-transparent focus:border-pink-500 focus:outline-none text-gray-700"
                />
                <span className="block text-sm text-gray-400 mt-2">Min: 3, Max: 10</span>
              </div>
              <button
                onClick={initGameRound}
                className="w-full py-3 bg-purple-600 text-white rounded-xl font-semibold shadow-md hover:bg-purple-700 transition-colors"
              >
                Game Start
              </button>
            </div>
            {message && <p className="mt-4 text-red-500">{message}</p>}
          </div>
        )}

        {/* LOADING STATE */}
        {gameState === GameState.LOADING && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-pink-500 mb-4"></div>
            <p className="text-gray-500 animate-pulse">Growing a word...</p>
          </div>
        )}

        {/* PLAYING / SUCCESS / GAMEOVER STATE */}
        {(gameState === GameState.PLAYING || gameState === GameState.SUCCESS || gameState === GameState.GAME_OVER) && (
          <div className="flex flex-col items-center">
             {/* Instructions/Status */}
            <div className="mb-8 text-center h-12 flex items-center justify-center w-full">
                {isValidating ? (
                    <div className="flex items-center text-purple-600 font-semibold">
                        <Loader2 className="animate-spin mr-2" /> Checking dictionary...
                    </div>
                ) : (
                  <>
                    {gameState === GameState.PLAYING && !message && (
                         <p className="text-gray-600">Fill in the missing letters!</p>
                    )}
                    {gameState === GameState.SUCCESS && (
                        <div className="flex items-center justify-center text-green-600 font-bold text-xl animate-bounce">
                            <CheckCircle2 className="mr-2" /> {message}
                        </div>
                    )}
                    {gameState === GameState.GAME_OVER && (
                        <div className="flex items-center justify-center text-red-600 font-bold text-xl">
                            <AlertCircle className="mr-2" /> {message}
                        </div>
                    )}
                    {isError && (gameState === GameState.PLAYING) && message && (
                        <p className="text-red-500 font-semibold animate-shake">{message}</p>
                    )}
                  </>
                )}
            </div>

            {/* Input Grid */}
            <div className="flex flex-wrap justify-center gap-3 mb-8">
              {userGuess.map((char, index) => {
                const isRevealed = index === revealedIndex;
                
                let borderColor = "border-gray-300";
                if (isRevealed) borderColor = "border-blue-400 bg-blue-50";
                else if (gameState === GameState.SUCCESS) borderColor = "border-green-500 bg-green-50";
                else if (gameState === GameState.GAME_OVER) borderColor = "border-red-500 bg-red-50";
                else if (char) borderColor = "border-pink-400";

                return (
                  <input
                    key={index}
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type="text"
                    maxLength={1}
                    disabled={isRevealed || gameState !== GameState.PLAYING || isValidating}
                    value={char}
                    onChange={(e) => handleInputChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className={`w-12 h-16 sm:w-16 sm:h-20 text-center text-2xl sm:text-4xl font-bold rounded-xl border-2 sm:border-4 outline-none transition-all shadow-sm uppercase
                      ${borderColor}
                      ${!isRevealed && gameState === GameState.PLAYING && !isValidating ? 'focus:border-pink-500 focus:ring-4 focus:ring-pink-100' : ''}
                      ${isRevealed ? 'text-blue-600' : 'text-gray-800'}
                      ${isValidating ? 'opacity-80' : ''}
                    `}
                  />
                );
              })}
            </div>

            {/* Controls */}
            <div className="flex space-x-4">
              {gameState === GameState.SUCCESS && (
                <div className="text-pink-600 font-semibold animate-pulse flex items-center">
                   Next word coming up... <Loader2 className="ml-2 animate-spin" size={18} />
                </div>
              )}
              
              {(gameState === GameState.GAME_OVER) && (
                <button
                    onClick={resetGame}
                    className="px-6 py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-full font-bold shadow-lg transition-transform hover:scale-105 flex items-center"
                >
                    Try Again <RefreshCw size={18} className="ml-2" />
                </button>
              )}

               {gameState === GameState.PLAYING && (
                 <div className="text-sm text-gray-400">
                    Attempts: {attempts}/3
                 </div>
               )}
            </div>
          </div>
        )}
      </div>

        {/* Footer */}
        <footer className="absolute bottom-4 text-pink-400/60 text-sm font-medium">
            Powered by Gemini 🌸
        </footer>
    </div>
  );
};

export default App;