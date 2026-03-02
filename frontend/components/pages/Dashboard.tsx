"use client";

import { motion } from "framer-motion";
import styles from "@/styles/pages/dashboard.module.css";
import { Sidebar } from "@/components/Sidebar";
import { SkillsSection } from "@/components/sections/SkillsSection";
import { JobRecommendations } from "@/components/sections/JobRecommendations";
import { LearningPlan } from "@/components/sections/LearningPlan";
import { LogoutIcon } from "@/components/Icons";
import { SkillRadarChart } from "@/components/dashboard/SkillRadarChart";
import { ConfidenceMeter } from "@/components/dashboard/ConfidenceMeter";
import { SkillGapHeatmap } from "@/components/dashboard/SkillGapHeatmap";
import { AIInsightsPanel } from "@/components/dashboard/AIInsightsPanel";
import { ChatAssistant } from "@/components/dashboard/ChatAssistant";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Page = "home" | "upload" | "dashboard";

import { useRouter } from "next/navigation";

export function Dashboard() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [learningPlan, setLearningPlan] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Fetch user skills from resume
  const [userSkills, setUserSkills] = useState<string[]>([]);

  useEffect(() => {
    if (user?.email) {
      // Fetch Recommendations
      api.getRecommendations(user.email)
        .then((data) => {
          setRecommendations(data.recommendations || []);
          setLearningPlan(data.learning_plan || "");
        })
        .catch(console.error)
        .finally(() => setLoading(false));

      // Fetch Resume for Skills
      api.getMyResume()
        .then((resume) => {
          if (resume && resume.skills) {
            setUserSkills(resume.skills);
          }
        })
        .catch((err) => {
          console.log("No resume found or failed to fetch skills", err);
          // Fallback to default/empty if no resume
        });
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050511] text-cyan-500">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
          <p className="animate-pulse">Loading Mission Control...</p>
        </div>
      </div>
    );
  }

  // Fallback skills for visualization if empty
  const displaySkills = userSkills.length > 0 ? userSkills : ["Upload Resume to see skills"];

  return (
    <div className={styles.dashboard}>
      <div className="fixed inset-0 z-[-1]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(17,24,39,0)_0%,rgba(5,7,12,0.95)_100%)]" />
      </div>

      <Sidebar currentPage="dashboard" />

      <main className="pl-20 md:pl-64 min-h-screen text-white p-8">
        {/* Header */}
        <motion.header
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-between items-center mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold neon-text">Mission Control</h1>
            <p className="text-gray-400 text-sm">Welcome back, Agent {user?.full_name || user?.email?.split('@')[0]}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="glass px-4 py-2 rounded-full flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-mono text-green-400">SYSTEM ONLINE</span>
            </div>
            <button
              onClick={() => { logout(); router.push("/"); }}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors text-red-400"
            >
              <LogoutIcon />
            </button>
          </div>
        </motion.header>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

          {/* Main Stats - 2/3 width */}
          <div className="md:col-span-2 space-y-6">
            {/* Top Row Stats */}
            <div className="grid grid-cols-3 gap-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1 }} className="glass-card p-6 flex flex-col items-center justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="text-4xl font-bold text-white mb-1">85%</span>
                <span className="text-xs text-gray-400 uppercase tracking-wider">Profile Score</span>
              </motion.div>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }} className="glass-card p-6 flex flex-col items-center justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="text-4xl font-bold text-white mb-1">12</span>
                <span className="text-xs text-gray-400 uppercase tracking-wider">Interviews Ace'd</span>
              </motion.div>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card p-6 flex flex-col items-center justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="text-4xl font-bold text-white mb-1">Top 5%</span>
                <span className="text-xs text-gray-400 uppercase tracking-wider">Global Rank</span>
              </motion.div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="glass-card p-6">
                <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
                  <span className="w-1 h-4 bg-cyan-500 rounded-full" />
                  Skill Radar
                </h3>
                <SkillRadarChart skills={displaySkills} />
              </motion.div>

              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="glass-card p-6">
                <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
                  <span className="w-1 h-4 bg-purple-500 rounded-full" />
                  Skill Gap Analysis
                </h3>
                <SkillGapHeatmap skills={displaySkills} />
              </motion.div>
            </div>
          </div>

          {/* Side Panel - 1/3 width */}
          <div className="space-y-6">
            <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.6 }} className="glass-card p-6 flex flex-col items-center">
              <h3 className="text-sm font-semibold text-gray-300 mb-6">AI Match Confidence</h3>
              {/* Calculate average match score if available */}
              <ConfidenceMeter score={recommendations.length > 0 ? Math.round(recommendations.reduce((acc, job) => acc + (job.score || 0), 0) / recommendations.length) : 0} />
              <p className="text-xs text-center text-gray-400 mt-4 px-4">
                Based on current market trends and your resume analysis.
              </p>
            </motion.div>

            <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
              <h3 className="text-sm font-semibold text-gray-400 mb-4 ml-1">AI Insights</h3>
              <AIInsightsPanel />
            </motion.div>
          </div>

        </div>

        {/* Bottom Section - Job Recommendations & Plans */}
        <div className="grid grid-cols-1 gap-6">
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.8 }} className="glass-card p-6">
            <h3 className="text-lg font-bold text-white mb-4 border-b border-white/10 pb-2">Recommended Missions</h3>
            <JobRecommendations jobs={recommendations} />
          </motion.div>

          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }} className="glass-card p-6">
            <h3 className="text-lg font-bold text-white mb-4 border-b border-white/10 pb-2">Training Modules</h3>
            <LearningPlan recommendations={{ learning_plan: learningPlan }} />
          </motion.div>
        </div>

      </main>

      <ChatAssistant />
    </div>
  );
}
