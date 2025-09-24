/**
 * GameStateDisplay Component
 * Prominently displays check, checkmate, and stalemate states with visual indicators
 */

'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export interface GameStateDisplayProps {
  gameStatus:
    | 'active'
    | 'check'
    | 'checkmate'
    | 'stalemate'
    | 'draw'
    | 'resigned';
  currentTurn: 'white' | 'black';
  winner?: 'white' | 'black';
  className?: string;
}

const GameStateDisplay: React.FC<GameStateDisplayProps> = ({
  gameStatus,
  currentTurn,
  winner,
  className = '',
}) => {
  // Debug logging
  console.log('GameStateDisplay render:', {
    gameStatus,
    currentTurn,
    winner,
    className,
  });

  // TEMPORARY DEBUG: Always show something for testing
  // Don't show anything for active games without special states
  if (gameStatus === 'active') {
    console.log('GameStateDisplay: hiding because gameStatus is active');
    // TEMPORARY: Show a test message for active games
    return (
      <Card className="mb-4 border-2 border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3">
            <div className="text-2xl">🔍</div>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-blue-800 dark:text-blue-200">
                  DEBUG: Game Active
                </h3>
                <Badge variant="secondary" className="text-xs">
                  ACTIVE
                </Badge>
              </div>
              <p className="text-sm text-blue-800 opacity-90 dark:text-blue-200">
                Game is active - GameStateDisplay is working!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStateConfig = () => {
    switch (gameStatus) {
      case 'check':
        return {
          variant: 'destructive' as const,
          icon: '⚠️',
          title: 'Check!',
          message: `${currentTurn === 'white' ? 'White' : 'Black'} is in check`,
          bgColor: 'bg-red-50 dark:bg-red-950/20',
          borderColor: 'border-red-200 dark:border-red-800',
          textColor: 'text-red-800 dark:text-red-200',
        };
      case 'checkmate':
        return {
          variant: 'destructive' as const,
          icon: '👑',
          title: 'Checkmate!',
          message: `${winner === 'white' ? 'White' : 'Black'} wins!`,
          bgColor: 'bg-red-50 dark:bg-red-950/20',
          borderColor: 'border-red-200 dark:border-red-800',
          textColor: 'text-red-800 dark:text-red-200',
        };
      case 'stalemate':
        return {
          variant: 'secondary' as const,
          icon: '🤝',
          title: 'Stalemate!',
          message: 'Game is a draw',
          bgColor: 'bg-yellow-50 dark:bg-yellow-950/20',
          borderColor: 'border-yellow-200 dark:border-yellow-800',
          textColor: 'text-yellow-800 dark:text-yellow-200',
        };
      case 'draw':
        return {
          variant: 'secondary' as const,
          icon: '🤝',
          title: 'Draw!',
          message: 'Game ended in a draw',
          bgColor: 'bg-blue-50 dark:bg-blue-950/20',
          borderColor: 'border-blue-200 dark:border-blue-800',
          textColor: 'text-blue-800 dark:text-blue-200',
        };
      case 'resigned':
        return {
          variant: 'outline' as const,
          icon: '🏳️',
          title: 'Resignation',
          message: `${winner === 'white' ? 'White' : 'Black'} wins by resignation`,
          bgColor: 'bg-gray-50 dark:bg-gray-950/20',
          borderColor: 'border-gray-200 dark:border-gray-800',
          textColor: 'text-gray-800 dark:text-gray-200',
        };
      default:
        return null;
    }
  };

  const config = getStateConfig();
  if (!config) return null;

  return (
    <Card
      className={`${config.bgColor} ${config.borderColor} border-2 ${className}`}
    >
      <CardContent className="p-4">
        <div className="flex items-center space-x-3">
          <div className="text-2xl">{config.icon}</div>
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <h3 className={`text-lg font-bold ${config.textColor}`}>
                {config.title}
              </h3>
              <Badge variant={config.variant} className="text-xs">
                {gameStatus.toUpperCase()}
              </Badge>
            </div>
            <p className={`text-sm ${config.textColor} opacity-90`}>
              {config.message}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default GameStateDisplay;
