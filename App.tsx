import React, { useState, useEffect, useCallback } from 'react';
import { MARATHI_NUMBERS, MARATHI_PHRASES } from './constants';

const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const RepeatIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 110 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm10 8a1 1 0 011-1h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 111.885-.666A5.002 5.002 0 0014.001 13H11a1 1 0 01-1-1z" clipRule="evenodd" />
    </svg>
);

const StopIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
    </svg>
);


const App: React.FC = () => {
    const [countDuration, setCountDuration] = useState<number>(10);
    const [numberOfSets, setNumberOfSets] = useState<number>(3);
    const [restDuration, setRestDuration] = useState<number>(5);

    const [currentCount, setCurrentCount] = useState<number>(0);
    const [currentSet, setCurrentSet] = useState<number>(1);
    const [restTimeLeft, setRestTimeLeft] = useState<number>(0);

    const [isCounting, setIsCounting] = useState<boolean>(false);
    const [isResting, setIsResting] = useState<boolean>(false);
    const [isSessionFinished, setIsSessionFinished] = useState<boolean>(false);

    const [marathiVoice, setMarathiVoice] = useState<SpeechSynthesisVoice | null>(null);
    const [voiceStatus, setVoiceStatus] = useState<string>('Initializing voice...');

    useEffect(() => {
        const getVoices = () => {
            const voices = window.speechSynthesis.getVoices();
            if (voices.length === 0) return;

            const foundVoice = voices.find(voice => voice.lang === 'mr-IN' && voice.name.includes('Female'));
            if (foundVoice) {
                setMarathiVoice(foundVoice);
                setVoiceStatus('Marathi Female Voice Ready');
            } else {
                 const fallback = voices.find(voice => voice.lang === 'mr-IN') || voices.find(voice => voice.lang.startsWith('en-IN')) || voices.find(voice => voice.default);
                setMarathiVoice(fallback || null);
                setVoiceStatus(fallback?.lang === 'mr-IN' ? 'Marathi Voice Ready' : 'Marathi voice not found, using fallback.');
            }
        };

        getVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = getVoices;
        }
    }, []);

    const speak = useCallback((text: string) => {
        if (!marathiVoice) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = marathiVoice;
        utterance.lang = 'mr-IN';
        utterance.rate = 0.9;
        utterance.pitch = 1.1;
        window.speechSynthesis.speak(utterance);
    }, [marathiVoice]);
    
    const speakNumber = useCallback((number: number) => {
        if (MARATHI_NUMBERS[number]) {
            speak(MARATHI_NUMBERS[number]);
        }
    }, [speak]);

    const startSet = useCallback((setNumber: number) => {
        setIsResting(false);
        const setAnnouncement = `${MARATHI_PHRASES.SET} ${MARATHI_NUMBERS[setNumber]} ${MARATHI_PHRASES.STARTING}`;
        speak(setAnnouncement);

        setTimeout(() => {
            setIsCounting(true);
            setCurrentCount(1);
            speakNumber(1);
        }, 1200);
    }, [speak, speakNumber]);
    
    const startSession = () => {
        window.speechSynthesis.cancel();
        setIsSessionFinished(false);
        setCurrentSet(1);
        startSet(1);
    };

    const handleStop = () => {
        setIsCounting(false);
        setIsResting(false);
        setIsSessionFinished(false);
        setCurrentCount(0);
        setCurrentSet(1);
        window.speechSynthesis.cancel();
    };

    useEffect(() => {
        if (!isCounting) return;

        if (currentCount >= countDuration) {
            setIsCounting(false);
            if (currentSet < numberOfSets) {
                setIsResting(true);
                setRestTimeLeft(restDuration);
                speak(MARATHI_PHRASES.REST_STARTING);
            } else {
                setIsSessionFinished(true);
                speak(MARATHI_PHRASES.SESSION_COMPLETE);
            }
            return;
        }

        const timer = setTimeout(() => {
            const nextCount = currentCount + 1;
            setCurrentCount(nextCount);
            speakNumber(nextCount);
        }, 1000);

        return () => clearTimeout(timer);
    }, [isCounting, currentCount, countDuration, currentSet, numberOfSets, restDuration, speak, speakNumber]);

    useEffect(() => {
        if (!isResting) return;

        if (restTimeLeft <= 0) {
            setIsResting(false);
            speak(MARATHI_PHRASES.REST_OVER);
            setTimeout(() => {
                const nextSet = currentSet + 1;
                setCurrentSet(nextSet);
                startSet(nextSet);
            }, 1200);
            return;
        }

        const timer = setTimeout(() => {
            setRestTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearTimeout(timer);
    }, [isResting, restTimeLeft, startSet, currentSet, speak]);

    const isSessionActive = isCounting || isResting;
    const progress = isCounting ? currentCount / countDuration : (isResting ? restTimeLeft / restDuration : 0);
    const circleColor = isResting ? "text-sky-500" : "text-teal-500";
    const trackColor = isResting ? "text-sky-200" : "text-slate-200";

    const createInputHandler = (setter: React.Dispatch<React.SetStateAction<number>>) => (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseInt(e.target.value, 10);
        setter(isNaN(value) || value < 1 ? 1 : value);
    };

    return (
        <div className="bg-slate-100 min-h-screen flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-md bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-2xl p-8 space-y-6">
                <header className="text-center">
                    <h1 className="text-3xl font-bold text-teal-600">Varad Physiotherapy Clinic</h1>
                    <p className="text-slate-500 mt-1">Exercise Session Timer</p>
                </header>

                <div className="relative w-64 h-64 mx-auto flex flex-col items-center justify-center">
                    <svg className="absolute w-full h-full" viewBox="0 0 100 100">
                        <circle className={trackColor} strokeWidth="8" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" />
                        <circle
                            className={circleColor}
                            strokeWidth="8"
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="transparent"
                            r="45"
                            cx="50"
                            cy="50"
                            strokeDasharray={2 * Math.PI * 45}
                            strokeDashoffset={2 * Math.PI * 45 * (1 - progress)}
                            style={{ transition: 'stroke-dashoffset 0.5s linear' }}
                            transform="rotate(-90 50 50)"
                        />
                    </svg>
                    <div className="text-center">
                        {isResting ? (
                             <>
                                <span className="text-7xl font-mono font-bold text-sky-700">{restTimeLeft}</span>
                                <span className="block text-2xl text-slate-500 font-semibold">Rest</span>
                            </>
                        ) : (
                             <>
                                <span className="text-8xl font-mono font-bold text-teal-700">{currentCount}</span>
                                <span className="block text-2xl text-slate-400">/ {countDuration}s</span>
                            </>
                        )}
                    </div>
                </div>
                 {!isSessionFinished && <div className="text-center text-xl font-semibold text-slate-600 -mt-4">Set {currentSet} / {numberOfSets}</div>}
                 {isSessionFinished && <div className="text-center text-xl font-semibold text-green-600 -mt-4">Session Complete!</div>}


                <div className="space-y-4">
                     <div className="flex flex-col">
                        <label htmlFor="duration" className="mb-2 font-semibold text-slate-700">Hold Duration (seconds)</label>
                        <input id="duration" type="number" value={countDuration} onChange={createInputHandler(setCountDuration)} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition disabled:bg-slate-100" min="1" disabled={isSessionActive}/>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="sets" className="mb-2 block font-semibold text-slate-700">Sets</label>
                            <input id="sets" type="number" value={numberOfSets} onChange={createInputHandler(setNumberOfSets)} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition disabled:bg-slate-100" min="1" disabled={isSessionActive} />
                        </div>
                        <div>
                             <label htmlFor="rest" className="mb-2 block font-semibold text-slate-700">Rest (s)</label>
                             <input id="rest" type="number" value={restDuration} onChange={createInputHandler(setRestDuration)} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:bg-slate-100" min="1" disabled={isSessionActive} />
                        </div>
                    </div>
                    
                    <div className="pt-2">
                        {isSessionActive ? (
                             <button onClick={handleStop} className="w-full bg-gradient-to-r from-red-500 to-orange-500 text-white text-lg font-semibold py-3 px-4 rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-300 ease-in-out transform hover:-translate-y-0.5 flex items-center justify-center space-x-2">
                                <StopIcon />
                                <span>Stop</span>
                            </button>
                        ) : (
                            <button onClick={startSession} className="w-full bg-gradient-to-r from-teal-500 to-green-500 text-white text-lg font-semibold py-3 px-4 rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-300 ease-in-out transform hover:-translate-y-0.5 flex items-center justify-center space-x-2 disabled:from-slate-300 disabled:to-slate-400 disabled:shadow-none disabled:transform-none disabled:cursor-not-allowed" disabled={!marathiVoice}>
                                {isSessionFinished ? <RepeatIcon /> : <PlayIcon />}
                                <span>{isSessionFinished ? 'Repeat Session' : 'Start Session'}</span>
                            </button>
                        )}
                    </div>
                </div>

                <div className="text-center text-sm text-slate-400 pt-4 border-t border-slate-200">
                    <p>🔊 {voiceStatus}</p>
                </div>
            </div>
        </div>
    );
};

export default App;