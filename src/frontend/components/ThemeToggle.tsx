"use client";

import React, { useState, useEffect } from "react";

interface ThemeToggleProps {
  onThemeChange?: (darkMode: boolean) => void;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ onThemeChange }) => {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const applyTheme = (isDark: boolean) => {
      document.documentElement.classList.toggle("dark", isDark);
      setDarkMode(isDark);
      onThemeChange?.(isDark);
    };
    try {
      applyTheme(localStorage.getItem("darkMode") === "true");
    } catch {
      applyTheme(document.documentElement.classList.contains("dark"));
    }
    const syncTheme = (event: StorageEvent) => {
      if (event.key === "darkMode" || event.key === null) {
        applyTheme(event.newValue === "true");
      }
    };
    window.addEventListener("storage", syncTheme);
    return () => window.removeEventListener("storage", syncTheme);
  }, [onThemeChange]);

  useEffect(() => {
    // Add transition class for smooth background and color change
    document.documentElement.classList.add("transition-colors", "duration-500");
    document.body.classList.add("transition-colors", "duration-500");
    return () => {
      document.documentElement.classList.remove(
        "transition-colors",
        "duration-500",
      );
      document.body.classList.remove("transition-colors", "duration-500");
    };
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    document.documentElement.classList.toggle("dark", newDarkMode);
    try {
      localStorage.setItem("darkMode", newDarkMode.toString());
    } catch {
      // The active theme still works when storage is disabled.
    }

    // Notify parent of theme change
    if (onThemeChange) {
      onThemeChange(newDarkMode);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      aria-pressed={darkMode}
      className="p-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-500 focus:outline-none focus:ring-2 focus:ring-blue-400"
      aria-label="Toggle dark mode"
    >
      <span
        key={darkMode ? "light" : "dark"}
        className="inline-block transition-all duration-500 ease-in-out transform"
      >
        {darkMode ? "Light Mode" : "Dark Mode"}
      </span>
    </button>
  );
};

export default ThemeToggle;
