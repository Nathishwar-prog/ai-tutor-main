"use client"
import { LearningProvider } from "../context/LearningContext";
import { IdentityProvider, useIdentity } from "@/components/account";
import React, { useState } from "react";
import { UserDetailContext } from "../context/UserDetailContext";
import {SelectedChapterIndexContext} from "../context/SelectedChapterIndexContext";
import { FocusTimerProvider } from "../context/FocusTimerContext";
import { ThemeProvider } from "next-themes";
import { GlobalFocusBadge } from "./_components/GlobalFocusBadge";
import { GlobalFocusAlert } from "./_components/GlobalFocusAlert";

function Provider({ children }) {
    const {user, refresh} = useIdentity();

    const [selectedChapterIndex,setSelectedChapterIndex] = useState(0);
    return (
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <FocusTimerProvider>
                <UserDetailContext.Provider value={{ userDetail: user, setUserDetail: refresh }}>
                    <SelectedChapterIndexContext.Provider value={{ selectedChapterIndex,setSelectedChapterIndex }}>
                        <div>{children}</div>
                        <GlobalFocusBadge />
                        <GlobalFocusAlert />
                    </SelectedChapterIndexContext.Provider>
                </UserDetailContext.Provider>
            </FocusTimerProvider>
        </ThemeProvider>
        )
}

export default function AppProvider({ children }) {
    return <IdentityProvider><LearningProvider><Provider>{children}</Provider></LearningProvider></IdentityProvider>;
}
