import React, { createContext, useContext, useState } from 'react';

interface NavConfirmContextType {
  showNavConfirm: boolean;
  setShowNavConfirm: (v: boolean) => void;
  pendingNav: string | null;
  setPendingNav: (v: string | null) => void;
}

const NavConfirmContext = createContext<NavConfirmContextType | undefined>(undefined);

export const NavConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [showNavConfirm, setShowNavConfirm] = useState(false);
  const [pendingNav, setPendingNav] = useState<string | null>(null);
  return (
    <NavConfirmContext.Provider value={{ showNavConfirm, setShowNavConfirm, pendingNav, setPendingNav }}>
      {children}
    </NavConfirmContext.Provider>
  );
};

export const useNavConfirm = () => {
  const ctx = useContext(NavConfirmContext);
  if (!ctx) throw new Error('useNavConfirm must be used within NavConfirmProvider');
  return ctx;
};
