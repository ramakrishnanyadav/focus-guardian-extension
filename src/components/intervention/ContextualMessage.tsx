import { motion, AnimatePresence } from 'framer-motion';
import { Clock, RefreshCw, Moon, AlertTriangle } from 'lucide-react';

interface ContextualMessageProps {
  isDeepWorkHours: boolean;
  justCheckedRecently: boolean;
  isLateNight: boolean;
  showAdaptiveMessage: boolean;
}

export const ContextualMessage = ({
  isDeepWorkHours,
  justCheckedRecently,
  isLateNight,
  showAdaptiveMessage,
}: ContextualMessageProps) => {
  // Priority order: adaptive > deep work > just checked > late night
  const getMessage = () => {
    if (showAdaptiveMessage) {
      return {
        icon: AlertTriangle,
        text: "This pattern suggests we need to adjust your intervention strategy",
        color: 'text-danger',
        bgColor: 'bg-danger/10',
        borderColor: 'border-danger/20',
      };
    }
    
    if (isDeepWorkHours) {
      return {
        icon: Clock,
        text: "You set this time for focused work",
        color: 'text-info',
        bgColor: 'bg-info/10',
        borderColor: 'border-info/20',
      };
    }
    
    if (justCheckedRecently) {
      return {
        icon: RefreshCw,
        text: "You just checked this — still need to?",
        color: 'text-primary',
        bgColor: 'bg-primary/10',
        borderColor: 'border-primary/20',
      };
    }
    
    if (isLateNight) {
      return {
        icon: Moon,
        text: "Tomorrow morning you will thank yourself for choosing rest",
        color: 'text-energy',
        bgColor: 'bg-energy/10',
        borderColor: 'border-energy/20',
      };
    }
    
    return null;
  };

  const message = getMessage();

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          className={`flex items-center gap-3 p-4 rounded-xl mb-6 ${message.bgColor} border ${message.borderColor}`}
          initial={{ opacity: 0, y: -10, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -10, height: 0 }}
          transition={{ duration: 0.3 }}
        >
          <message.icon className={`w-5 h-5 flex-shrink-0 ${message.color}`} aria-hidden="true" />
          <p className={`text-sm ${message.color} font-medium`}>
            {message.text}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
