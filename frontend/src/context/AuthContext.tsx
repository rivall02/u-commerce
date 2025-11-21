import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode'; // Correct import for jwt-decode

interface User {
  id: number;
  name: string;
  email: string;
  role: string; // Added role
  // Add other user properties from JWT payload if any
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  login: (jwtToken: string) => void; // Simplified login signature
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      try {
        const decodedUser: User = jwtDecode(storedToken);
        setUser(decodedUser);
      } catch (error) {
        console.error("Failed to decode token:", error);
        localStorage.removeItem('token'); // Clear invalid token
      }
    }
  }, []);

  const login = (jwtToken: string) => { // Simplified login function
    localStorage.setItem('token', jwtToken);
    setToken(jwtToken);
    try {
      const decodedUser: User = jwtDecode(jwtToken); // Decoded user now includes role
      setUser(decodedUser);
    } catch (error) {
      console.error("Failed to decode token:", error);
      localStorage.removeItem('token'); // Clear invalid token
      setToken(null);
      setUser(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
