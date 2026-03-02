"use client"


import { motion } from "framer-motion";
import styles from "@/styles/components/feature-card.module.css";
import React from 'react';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export function FeatureCard({ icon, title, description }: FeatureCardProps) {
  return (
    <motion.div
      className={styles.card}
      whileHover={{
        y: -10,
        boxShadow: "0 20px 40px -10px rgba(0, 234, 255, 0.15)",
        borderColor: "rgba(0, 234, 255, 0.3)"
      }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <motion.div
        className={styles.icon}
        whileHover={{ scale: 1.1, rotate: 5 }}
      >
        {icon}
      </motion.div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
    </motion.div>
  )
}
