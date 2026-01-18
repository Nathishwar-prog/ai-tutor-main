"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { cn } from "../../@/lib/utils";

export function LampNavBar({ items, className }) {
    const [activeTab, setActiveTab] = useState(items[0].name);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return (
        <div
            className={cn(
                "relative z-50",
                className
            )}
        >
            <div className="flex items-center gap-1 bg-white/5 dark:bg-black/20 border border-white/20 dark:border-white/10 backdrop-blur-xl py-1 px-1 rounded-full shadow-lg dark:shadow-black/50">
                {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.name;

                    return (
                        <Link
                            key={item.name}
                            href={item.url}
                            onClick={() => setActiveTab(item.name)}
                            className={cn(
                                "relative cursor-pointer text-sm font-semibold px-4 py-2 rounded-full transition-colors",
                                "text-gray-700 dark:text-gray-400 hover:text-green-600 dark:hover:text-white",
                                isActive && "text-green-600 dark:text-white"
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span className="hidden md:inline">{item.name}</span>
                                <span className={`${isActive ? "text-green-600 dark:text-white scale-110" : ""} transition-transform duration-300`}>
                                    {Icon && <Icon className="w-5 h-5" />}
                                </span>
                            </div>

                            {isActive && (
                                <motion.div
                                    layoutId="lamp"
                                    className="absolute inset-0 w-full bg-green-500/5 dark:bg-white/5 rounded-full -z-10"
                                    initial={false}
                                    transition={{
                                        type: "spring",
                                        stiffness: 300,
                                        damping: 30,
                                    }}
                                >
                                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-1 bg-green-500 dark:bg-white rounded-t-full opacity-0 md:opacity-100">
                                        <div className="absolute w-12 h-6 bg-green-500/20 dark:bg-white/20 rounded-full blur-md -top-2 -left-2" />
                                        <div className="absolute w-8 h-6 bg-green-500/20 dark:bg-white/20 rounded-full blur-md -top-1" />
                                        <div className="absolute w-4 h-4 bg-green-500/20 dark:bg-white/20 rounded-full blur-sm top-0 left-2" />
                                    </div>
                                </motion.div>
                            )}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
