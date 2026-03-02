"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeftIcon } from "@/components/Icons";
import styles from "@/styles/pages/interview.module.css";
import { Sidebar } from "@/components/Sidebar";

export default function InterviewPage() {
    const router = useRouter();
    const { user } = useAuth();

    // States: 'setup' | 'interview' | 'feedback'
    const [phase, setPhase] = useState("setup");
    const [role, setRole] = useState("");
    const [jobDescription, setJobDescription] = useState("");
    const [loading, setLoading] = useState(false);

    // Interview State
    const [questions, setQuestions] = useState<string[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState<any>(null);
    const [evaluationLoading, setEvaluationLoading] = useState(false);

    const handleStart = async () => {
        if (!role) return;
        setLoading(true);
        try {
            const data = await api.startInterview(role, jobDescription);
            if (data.questions && data.questions.length > 0) {
                setQuestions(data.questions);
                setPhase("interview");
                setCurrentQuestionIndex(0);
            }
        } catch (err) {
            console.error("Failed to start interview:", err);
            // Fallback (mock) if API fails/offline
            setQuestions([
                `Tell me about your experience as a ${role}.`,
                "What is your biggest technical challenge?",
                "How do you handle conflict in a team?"
            ]);
            setPhase("interview");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitAnswer = async () => {
        if (!answer.trim()) return;
        setEvaluationLoading(true);
        try {
            const currentQ = questions[currentQuestionIndex];
            const data = await api.getInterviewFeedback(currentQ, answer, role);
            setFeedback(data);
            setPhase("feedback");
        } catch (err) {
            console.error("Failed to get feedback:", err);
            setFeedback({
                score: 5,
                feedback: "Could not analyze answer. Please check connection.",
                ideal_answer: "N/A"
            });
            setPhase("feedback");
        } finally {
            setEvaluationLoading(false);
        }
    };

    const handleNextQuestion = () => {
        setAnswer("");
        setFeedback(null);
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
            setPhase("interview");
        } else {
            // End of interview
            // Maybe redirect to dashboard or show summary
            router.push("/dashboard");
        }
    };

    if (!user) return null;

    return (
        <div className="min-h-screen bg-[#050511] text-white flex">
            <Sidebar currentPage="interview" />

            <main className="flex-1 pl-20 md:pl-64 p-8 relative overflow-hidden">
                {/* Background Ambient */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

                <header className="flex justify-between items-center mb-12 relative z-10">
                    <div>
                        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
                            AI Interview Coach
                        </h1>
                        <p className="text-gray-400 mt-1">Master your responses with real-time AI feedback.</p>
                    </div>
                </header>

                <div className="max-w-4xl mx-auto relative z-10">
                    <AnimatePresence mode="wait">
                        {phase === "setup" && (
                            <motion.div
                                key="setup"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="glass-card p-8 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl"
                            >
                                <h2 className="text-xl font-semibold mb-6">Configure Your Session</h2>

                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2 uppercase tracking-wide">Target Role</label>
                                        <input
                                            type="text"
                                            value={role}
                                            onChange={(e) => setRole(e.target.value)}
                                            placeholder="e.g. Senior Frontend Engineer"
                                            className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2 uppercase tracking-wide">Job Context (Optional)</label>
                                        <textarea
                                            value={jobDescription}
                                            onChange={(e) => setJobDescription(e.target.value)}
                                            placeholder="Paste the job description here for more tailored questions..."
                                            className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all resize-none"
                                        />
                                    </div>

                                    <button
                                        onClick={handleStart}
                                        disabled={!role || loading}
                                        className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${!role || loading ? 'bg-white/5 text-gray-500 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_20px_rgba(147,51,234,0.5)]'
                                            }`}
                                    >
                                        {loading ? "Generating Questions..." : "Start Interview Session"}
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {phase === "interview" && (
                            <motion.div
                                key="interview"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                {/* Question Card */}
                                <div className="glass-card p-8 rounded-2xl border-l-4 border-l-purple-500 bg-gradient-to-r from-purple-900/20 to-transparent">
                                    <span className="text-purple-400 text-sm font-mono mb-2 block">QUESTION {currentQuestionIndex + 1} OF {questions.length}</span>
                                    <h2 className="text-2xl font-medium leading-relaxed">
                                        {questions[currentQuestionIndex]}
                                    </h2>
                                </div>

                                {/* Answer Input */}
                                <div className="glass-card p-1 rounded-2xl bg-white/5">
                                    <textarea
                                        value={answer}
                                        onChange={(e) => setAnswer(e.target.value)}
                                        placeholder="Type your answer here..."
                                        className="w-full h-48 bg-transparent border-none p-6 text-lg text-white placeholder-gray-500 focus:ring-0 resize-none outline-none"
                                        autoFocus
                                    />
                                    <div className="flex justify-end p-4 border-t border-white/5 bg-black/20 rounded-b-xl">
                                        <button
                                            onClick={handleSubmitAnswer}
                                            disabled={!answer.trim() || evaluationLoading}
                                            className={`px-8 py-3 rounded-lg font-semibold transition-all ${!answer.trim() || evaluationLoading
                                                    ? 'bg-white/10 text-gray-500'
                                                    : 'bg-white text-black hover:bg-gray-200'
                                                }`}
                                        >
                                            {evaluationLoading ? "Analyzing..." : "Submit Answer"}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {phase === "feedback" && feedback && (
                            <motion.div
                                key="feedback"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="glass-card p-8 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent opacity-50" />

                                <div className="flex items-start justify-between mb-8">
                                    <div>
                                        <h2 className="text-2xl font-bold mb-1">AI Evaluation</h2>
                                        <p className="text-gray-400">Here's how you performed</p>
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <div className={`text-4xl font-black ${feedback.score >= 7 ? 'text-green-400' : feedback.score >= 5 ? 'text-yellow-400' : 'text-red-400'}`}>
                                            {feedback.score}/10
                                        </div>
                                        <span className="text-xs uppercase tracking-widest text-gray-500 mt-1">Score</span>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="bg-white/5 p-6 rounded-xl border border-white/5">
                                        <h3 className="text-purple-300 font-semibold mb-2 text-sm uppercase tracking-wide">Feedback</h3>
                                        <p className="text-gray-200 leading-relaxed">{feedback.feedback}</p>
                                    </div>

                                    {feedback.ideal_points && (
                                        <div className="bg-blue-500/10 p-6 rounded-xl border border-blue-500/20">
                                            <h3 className="text-blue-300 font-semibold mb-2 text-sm uppercase tracking-wide">Key Points to Mention</h3>
                                            <p className="text-gray-300 italic">{feedback.ideal_points}</p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-8 flex justify-end">
                                    <button
                                        onClick={handleNextQuestion}
                                        className="px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold shadow-lg shadow-purple-900/40 transition-all transform hover:translate-y-[-2px]"
                                    >
                                        {currentQuestionIndex < questions.length - 1 ? "Next Question →" : "Finish Interview"}
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
}
