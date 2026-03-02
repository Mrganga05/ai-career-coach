"use client";

import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts';
import { motion } from 'framer-motion';

interface SkillRadarChartProps {
    skills: string[];
}

export function SkillRadarChart({ skills }: SkillRadarChartProps) {
    // Mock data generation based on skills (in a real app, this would come from the backend)
    const data = skills.slice(0, 6).map(skill => ({
        subject: skill,
        A: Math.floor(Math.random() * 40) + 60, // User score
        B: 90, // AI Ideal Score
        fullMark: 150,
    }));

    if (data.length === 0) {
        return <div className="text-gray-500 text-center py-10">No skills data available</div>;
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full h-[300px]"
        >
            <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="rgba(255,255,255,0.1)" tick={false} />
                    <Radar
                        name="Your Skills"
                        dataKey="A"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        fill="#06b6d4"
                        fillOpacity={0.3}
                    />
                    <Radar
                        name="Market Demand"
                        dataKey="B"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        fill="#8b5cf6"
                        fillOpacity={0.1}
                    />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#0b0f19', borderColor: '#334155', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                    />
                </RadarChart>
            </ResponsiveContainer>
        </motion.div>
    );
}
