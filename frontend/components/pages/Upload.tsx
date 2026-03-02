import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import styles from "@/styles/pages/upload.module.css";
import { ArrowLeftIcon } from "@/components/Icons";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function Upload() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  // Email is now derived from auth context
  const [file, setFile] = useState<File | null>(null);
  const [isUploaded, setIsUploaded] = useState(false);
  const [error, setError] = useState<string>("");
  const [jobDescription, setJobDescription] = useState("");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile?.type === "application/pdf") {
      setFile(selectedFile);
      setIsUploaded(true);
      setError("");
    } else {
      setError("Please upload a PDF file");
    }
  };

  const handleAnalyze = async () => {
    if (!user?.email || !file) {
      setError("Session invalid. Please login again.");
      return;
    }

    setLoading(true);
    try {
      // 1. Upload & Parse Resume
      // We don't need to pass email, token handles auth
      await api.parseResume(file);

      // 2. (Optional) Save Job Description context if we had an endpoint for it
      // For now, we'll just proceed to dashboard which fetches matching jobs

      // 3. Refresh/Fetch recommendations (Dashboard does this on mount, so just redirect)
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Analysis failed.");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // if (!user) return null; // Handled by parent page, but if we want to be safe:
  // actually, let's just render the UI but disable actions if no user, to avoid hydration mismatch if user loads late.


  return (
    <motion.div
      className={styles.uploadPage}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,234,255,0.03)_0%,transparent_70%)] pointer-events-none" />

      <button className={styles.backButton} onClick={() => router.push("/dashboard")}>
        <ArrowLeftIcon /> Cancel
      </button>

      <div className={styles.uploadContainer}>
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-100 to-cyan-400 mb-2">
            Upload Your Resume
          </h1>
          <p className="text-cyan-200/60 font-mono text-sm">
            INITIATE AI ANALYSIS PROTOCOL
          </p>
        </motion.div>

        <div className="relative glass-card p-8 w-full max-w-lg mx-auto overflow-hidden">
          {/* Scanning Line Animation */}
          {loading && (
            <motion.div
              className="absolute left-0 right-0 h-1 bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.8)] z-10"
              animate={{ top: ["0%", "100%", "0%"] }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            />
          )}

          <div className="space-y-6 relative z-0">
            {/* Removed User Identification Input - Autodetected */}
            <div className="bg-white/5 p-4 rounded-lg border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-400 block uppercase tracking-wider">Agent Identity</span>
                <span className="text-cyan-400 font-mono">{user?.email || "Authenticating..."}</span>
              </div>
              <div className={`h-2 w-2 rounded-full shadow-[0_0_10px_#22c55e] ${user ? "bg-green-500 animate-pulse" : "bg-yellow-500"}`} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Target Role Context</label>
              <textarea
                className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all h-24 resize-none"
                placeholder="Paste Job Description for tailored matching (Optional)..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Data Source</label>
              <motion.div
                className={`relative border-2 border-dashed rounded-xl p-8 transition-colors cursor-pointer group ${isUploaded ? 'border-green-500/50 bg-green-500/5' : 'border-white/10 hover:border-cyan-500/50 hover:bg-cyan-500/5'
                  }`}
                onClick={() => !loading && document.getElementById("fileInput")?.click()}
                whileHover={!loading ? { scale: 1.01 } : {}}
              >
                <input type="file" id="fileInput" accept=".pdf" style={{ display: "none" }} onChange={handleFileSelect} disabled={loading} />

                <div className="flex flex-col items-center justify-center gap-3">
                  {isUploaded ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 text-2xl"
                    >
                      ✓
                    </motion.div>
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400 text-2xl group-hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-shadow">
                      📄
                    </div>
                  )}

                  <div className="text-center">
                    <p className="text-white font-medium text-sm">
                      {isUploaded ? file?.name : 'Drop your resume here'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {isUploaded ? 'Ready for analysis' : 'Supports PDF only'}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="text-red-400 text-xs text-center bg-red-500/10 p-2 rounded">
                {error}
              </motion.div>
            )}

            <motion.button
              className={`w-full py-4 rounded-xl font-bold uppercase tracking-wider text-sm transition-all relative overflow-hidden ${!user || !isUploaded || loading
                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_30px_rgba(6,182,212,0.4)]'
                }`}
              onClick={handleAnalyze}
              disabled={!user || !isUploaded || loading}
              whileHover={!loading && user && isUploaded ? { scale: 1.02 } : {}}
              whileTap={!loading && user && isUploaded ? { scale: 0.98 } : {}}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing Data...
                </span>
              ) : (
                "Initialize Analysis"
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
