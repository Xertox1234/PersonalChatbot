import { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TourOverlayProps {
  targetSelector?: string;
  highlightType?: 'outline' | 'overlay' | 'arrow' | 'circle';
  position?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
  isVisible: boolean;
  onInteraction?: () => void;
  className?: string;
}

export function TourOverlay({
  targetSelector,
  highlightType = 'outline',
  position = 'auto',
  isVisible,
  onInteraction,
  className
}: TourOverlayProps) {
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [calculatedPosition, setCalculatedPosition] = useState(position);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Find and track the target element
  useEffect(() => {
    if (!targetSelector || !isVisible) {
      setTargetElement(null);
      setTargetRect(null);
      return;
    }

    const findElement = () => {
      const element = document.querySelector(targetSelector) as HTMLElement;
      if (element) {
        setTargetElement(element);
        const rect = element.getBoundingClientRect();
        setTargetRect(rect);
        
        // Calculate optimal position if auto
        if (position === 'auto') {
          const viewportHeight = window.innerHeight;
          const viewportWidth = window.innerWidth;
          
          // Choose position based on available space
          if (rect.bottom + 200 < viewportHeight) {
            setCalculatedPosition('bottom');
          } else if (rect.top > 200) {
            setCalculatedPosition('top');
          } else if (rect.right + 300 < viewportWidth) {
            setCalculatedPosition('right');
          } else {
            setCalculatedPosition('left');
          }
        } else {
          setCalculatedPosition(position);
        }
      }
    };

    // Initial find
    findElement();

    // Re-find on scroll or resize
    const handleUpdate = () => {
      if (targetElement) {
        const rect = targetElement.getBoundingClientRect();
        setTargetRect(rect);
      }
    };

    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('resize', handleUpdate);

    return () => {
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('resize', handleUpdate);
    };
  }, [targetSelector, isVisible, position, targetElement]);

  // Add click handler to target element
  useEffect(() => {
    if (targetElement && onInteraction) {
      const handleClick = () => {
        onInteraction();
      };

      targetElement.addEventListener('click', handleClick);
      return () => {
        targetElement.removeEventListener('click', handleClick);
      };
    }
  }, [targetElement, onInteraction]);

  if (!isVisible || !targetRect) {
    return null;
  }

  const renderHighlight = () => {
    switch (highlightType) {
      case 'outline':
        return (
          <div
            className="absolute pointer-events-none border-4 border-primary rounded-lg animate-pulse"
            style={{
              left: targetRect.left - 4,
              top: targetRect.top - 4,
              width: targetRect.width + 8,
              height: targetRect.height + 8,
              zIndex: 9998,
            }}
          />
        );

      case 'overlay':
        return (
          <>
            {/* Dark overlay over everything else */}
            <div className="fixed inset-0 bg-black/50 pointer-events-none" style={{ zIndex: 9997 }} />
            {/* Clear area over target element */}
            <div
              className="absolute pointer-events-none bg-primary/20 border-4 border-primary rounded-lg"
              style={{
                left: targetRect.left - 4,
                top: targetRect.top - 4,
                width: targetRect.width + 8,
                height: targetRect.height + 8,
                zIndex: 9998,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
              }}
            />
          </>
        );

      case 'circle':
        const radius = Math.max(targetRect.width, targetRect.height) / 2 + 20;
        return (
          <div
            className="absolute pointer-events-none border-4 border-primary rounded-full animate-pulse"
            style={{
              left: targetRect.left + targetRect.width / 2 - radius,
              top: targetRect.top + targetRect.height / 2 - radius,
              width: radius * 2,
              height: radius * 2,
              zIndex: 9998,
            }}
          />
        );

      case 'arrow':
        return renderArrow();

      default:
        return null;
    }
  };

  const renderArrow = () => {
    const arrowSize = 24;
    let arrowStyle: React.CSSProperties = {
      position: 'absolute',
      zIndex: 9999,
      color: 'hsl(var(--primary))',
    };

    let ArrowIcon = ChevronDown;

    switch (calculatedPosition) {
      case 'top':
        ArrowIcon = ChevronDown;
        arrowStyle = {
          ...arrowStyle,
          left: targetRect.left + targetRect.width / 2 - arrowSize / 2,
          top: targetRect.top - arrowSize - 10,
        };
        break;
      case 'bottom':
        ArrowIcon = ChevronUp;
        arrowStyle = {
          ...arrowStyle,
          left: targetRect.left + targetRect.width / 2 - arrowSize / 2,
          top: targetRect.bottom + 10,
        };
        break;
      case 'left':
        ArrowIcon = ChevronRight;
        arrowStyle = {
          ...arrowStyle,
          left: targetRect.left - arrowSize - 10,
          top: targetRect.top + targetRect.height / 2 - arrowSize / 2,
        };
        break;
      case 'right':
        ArrowIcon = ChevronLeft;
        arrowStyle = {
          ...arrowStyle,
          left: targetRect.right + 10,
          top: targetRect.top + targetRect.height / 2 - arrowSize / 2,
        };
        break;
    }

    return (
      <ArrowIcon
        size={arrowSize}
        style={arrowStyle}
        className="animate-bounce"
      />
    );
  };

  return (
    <div ref={overlayRef} className={cn("fixed inset-0 pointer-events-none", className)}>
      {renderHighlight()}
    </div>
  );
}

export function TourSpotlight({
  targetSelector,
  isVisible,
  onInteraction,
  children,
}: {
  targetSelector?: string;
  isVisible: boolean;
  onInteraction?: () => void;
  children?: React.ReactNode;
}) {
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!targetSelector || !isVisible) {
      setTargetElement(null);
      setTargetRect(null);
      return;
    }

    const findElement = () => {
      const element = document.querySelector(targetSelector) as HTMLElement;
      if (element) {
        setTargetElement(element);
        const rect = element.getBoundingClientRect();
        setTargetRect(rect);
      }
    };

    findElement();

    const handleUpdate = () => {
      if (targetElement) {
        const rect = targetElement.getBoundingClientRect();
        setTargetRect(rect);
      }
    };

    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('resize', handleUpdate);

    return () => {
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('resize', handleUpdate);
    };
  }, [targetSelector, isVisible, targetElement]);

  // Add click handler to target element
  useEffect(() => {
    if (targetElement && onInteraction) {
      const handleClick = () => {
        onInteraction();
      };

      targetElement.addEventListener('click', handleClick);
      return () => {
        targetElement.removeEventListener('click', handleClick);
      };
    }
  }, [targetElement, onInteraction]);

  if (!isVisible || !targetRect) {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/70" />
      
      {/* Spotlight hole */}
      <div
        className="absolute bg-transparent rounded-lg"
        style={{
          left: targetRect.left - 8,
          top: targetRect.top - 8,
          width: targetRect.width + 16,
          height: targetRect.height + 16,
          boxShadow: `
            0 0 0 8px rgba(59, 130, 246, 0.3),
            0 0 0 9999px rgba(0, 0, 0, 0.7)
          `,
        }}
      />
      
      {/* Content overlay */}
      {children && (
        <div className="absolute pointer-events-auto">
          {children}
        </div>
      )}
    </div>
  );
}