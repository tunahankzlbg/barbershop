import React from 'react';
import { useAuth } from '../context/AuthContext';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';

export const RootNavigator = () => {
  const { isAuthenticated } = useAuth();
  
  // Conditionally render Auth screens or Main App screens based on session state
  return isAuthenticated ? <AppNavigator /> : <AuthNavigator />;
};
