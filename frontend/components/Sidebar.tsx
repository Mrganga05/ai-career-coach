import Link from "next/link";
import { motion } from "framer-motion";
import styles from "@/styles/components/sidebar.module.css";
import { HomeIcon, UploadIcon, DashboardIcon, ChatIcon } from "@/components/Icons";

type Page = "home" | "upload" | "dashboard" | "interview";

interface SidebarProps {
  currentPage: Page
}

export function Sidebar({ currentPage }: SidebarProps) {
  const navItems = [
    { id: "home", label: "Home", icon: <HomeIcon />, href: "/" },
    { id: "upload", label: "Upload", icon: <UploadIcon />, href: "/upload" },
    { id: "dashboard", label: "Dashboard", icon: <DashboardIcon />, href: "/dashboard" },
    { id: "interview", label: "Coach", icon: <ChatIcon />, href: "/interview" },
  ]

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>AI Coach</div>
      <nav className={styles.nav}>
        {navItems.map((item) => (
          <motion.div
            key={item.id}
            whileHover={{ x: 5 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link
              href={item.href}
              className={`${styles.navItem} ${currentPage === item.id ? styles.active : ""}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          </motion.div>
        ))}
      </nav>
    </aside>
  )
}
