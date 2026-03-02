"use client";

import { useEffect, useState } from "react";

import { motion, Variants } from "framer-motion";
import styles from "@/styles/pages/home.module.css";
import { FeatureCard } from "@/components/FeatureCard";
import { BrainIcon, TargetIcon, BookIcon } from "@/components/Icons";

import { useRouter } from "next/navigation";

// ✅ Type-safe motion variants
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: "easeOut" },
  },
};

export function Home() {
  const router = useRouter();
  const [displayText, setDisplayText] = useState("");
  const fullText = "Your AI Career Coach";

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    let i = 0;
    const typingInterval = setInterval(() => {
      if (i < fullText.length) {
        setDisplayText(fullText.substring(0, i + 1));
        i++;
      } else {
        clearInterval(typingInterval);
      }
    }, 100);

    return () => clearInterval(typingInterval);
  }, []);

  if (!isMounted) return null; // Prevent hydration mismatch

  return (
    <motion.div
      className={styles.home}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Hero Section */}
      <motion.section className={styles.heroSection} variants={itemVariants}>
        <div className={styles.heroContent}>
          <motion.div
            className={`${styles.badge} relative overflow-hidden`}
            variants={itemVariants}
          >
            <span className="relative z-10">✨ Powered by Advanced AI</span>
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            />
          </motion.div>

          <h1 className={styles.title}>
            {displayText}
            <motion.span
              animate={{ opacity: [0, 1, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
            >
              |
            </motion.span>
            <br />
            <span className={styles.gradient}>Unlock Your Future</span>
          </h1>

          <p className={styles.subtitle}>
            Upload your resume and get AI-powered insights, intelligent job
            matches, and personalized learning paths tailored to your career
            goals.
          </p>

          <div className={styles.buttonGroup}>
            <motion.button
              className={styles.primaryButton}
              onClick={() => router.push("/upload")}
              whileHover={{
                scale: 1.05,
                boxShadow: "0 0 30px rgba(0, 234, 255, 0.6)",
              }}
              whileTap={{ scale: 0.95 }}
            >
              Upload Resume →
            </motion.button>

            <motion.button
              className={styles.secondaryButton}
              onClick={() => router.push("/dashboard")}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Explore Dashboard
            </motion.button>
          </div>

          <motion.div className={styles.stats} variants={itemVariants}>
            <StatItem value="1000+" label="Job Matches" />
            <StatItem value="50+" label="Learning Paths" />
            <StatItem value="95%" label="Success Rate" hasPulse />
          </motion.div>
        </div>
      </motion.section>

      {/* Feature Section */}
      <motion.section className={styles.featuresSection} variants={itemVariants}>
        <h2 className={styles.featuresTitle}>Why Choose Us</h2>
        <div className={styles.featuresGrid}>
          <FeatureCard
            icon={<BrainIcon />}
            title="Smart Resume Parser"
            description="Advanced AI extracts and analyzes your skills, experience, and certifications with precision."
          />
          <FeatureCard
            icon={<TargetIcon />}
            title="Intelligent Job Matching"
            description="Get personalized job recommendations based on your profile and aspirations."
          />
          <FeatureCard
            icon={<BookIcon />}
            title="Personalized Learning"
            description="AI-generated plans to bridge skill gaps and accelerate your growth."
          />
        </div>
      </motion.section>
    </motion.div>
  );
}

function StatItem({ value, label, hasPulse }: { value: string; label: string; hasPulse?: boolean }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>
        {value}
        {hasPulse && (
          <span className="ml-2 inline-block h-2 w-2 rounded-full bg-green-500 animate-pulse" />
        )}
      </span>
      <span className={styles.statLabel}>{label}</span>
      <motion.div
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="h-1 w-full bg-gradient-to-r from-cyan-500 to-blue-500 mt-2 rounded-full"
      />
    </div>
  );
}
