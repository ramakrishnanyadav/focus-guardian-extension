import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { 
  Target, BarChart3, Clock, Palette, Bell, User,
  Check, ChevronLeft, ArrowLeft, Home
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

import { SettingsInterventions } from "@/components/settings/SettingsInterventions";
import { SettingsAnalytics } from "@/components/settings/SettingsAnalytics";
import { SettingsSchedule } from "@/components/settings/SettingsSchedule";
import { SettingsAppearance } from "@/components/settings/SettingsAppearance";
import { SettingsNotifications } from "@/components/settings/SettingsNotifications";
import { SettingsAccount } from "@/components/settings/SettingsAccount";

const sections = [
  { id: "interventions", label: "Focus Interventions", icon: Target },
  { id: "analytics", label: "Privacy", icon: BarChart3 },
  { id: "schedule", label: "Schedule", icon: Clock },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "account", label: "Account", icon: User },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState("interventions");
  const [savedIndicator, setSavedIndicator] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  const showSaved = () => {
    setSavedIndicator(true);
    setTimeout(() => setSavedIndicator(false), 2000);
  };

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const renderSection = () => {
    switch (activeSection) {
      case "interventions":
        return <SettingsInterventions onSave={showSaved} />;
      case "analytics":
        return <SettingsAnalytics onSave={showSaved} />;
      case "schedule":
        return <SettingsSchedule onSave={showSaved} />;
      case "appearance":
        return <SettingsAppearance onSave={showSaved} />;
      case "notifications":
        return <SettingsNotifications onSave={showSaved} />;
      case "account":
        return <SettingsAccount onSave={showSaved} />;
      default:
        return <SettingsInterventions onSave={showSaved} />;
    }
  };

  const NavItems = ({ onSelect }: { onSelect?: () => void }) => (
    <nav className="space-y-1">
      {sections.map((section) => {
        const Icon = section.icon;
        const isActive = activeSection === section.id;
        
        return (
          <button
            key={section.id}
            onClick={() => {
              setActiveSection(section.id);
              onSelect?.();
            }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200",
              isActive
                ? "bg-primary/10 text-primary border-l-2 border-primary"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="font-medium">{section.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Save Indicator */}
      <AnimatePresence>
        {savedIndicator && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2 rounded-full bg-success/20 border border-success/30 text-success"
          >
            <Check className="w-4 h-4" />
            <span className="text-sm font-medium">All changes saved</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        {!isMobile && (
          <motion.aside
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="w-64 shrink-0 border-r border-border bg-sidebar p-6 sticky top-0 h-screen"
          >
            {/* Back navigation */}
            <div className="flex items-center gap-2 mb-6">
              <button
                onClick={handleBack}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5 text-muted-foreground" />
              </button>
              <Link
                to="/"
                className="p-2 rounded-lg hover:bg-muted transition-colors"
                aria-label="Go to dashboard"
              >
                <Home className="w-5 h-5 text-muted-foreground" />
              </Link>
            </div>

            <div className="mb-8">
              <h1 className="text-xl font-bold text-foreground">Settings</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Customize your experience
              </p>
            </div>
            <NavItems />
          </motion.aside>
        )}

        {/* Mobile Header */}
        {isMobile && (
          <div className="fixed top-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBack}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                  aria-label="Go back"
                >
                  <ArrowLeft className="w-5 h-5 text-foreground" />
                </button>
                <Link
                  to="/"
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                  aria-label="Go to dashboard"
                >
                  <Home className="w-5 h-5 text-muted-foreground" />
                </Link>
              </div>
              <h2 className="font-semibold text-foreground">
                {sections.find(s => s.id === activeSection)?.label}
              </h2>
              <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <ChevronLeft className="w-5 h-5 rotate-180" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 bg-sidebar">
                  <div className="mb-8 mt-4">
                    <h1 className="text-xl font-bold text-foreground">Settings</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      Customize your experience
                    </p>
                  </div>
                  <NavItems onSelect={() => setMobileNavOpen(false)} />
                </SheetContent>
              </Sheet>
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className={cn(
          "flex-1 min-w-0",
          isMobile && "pt-16"
        )}>
          <ScrollArea className="h-screen">
            <div className="max-w-4xl mx-auto p-6 lg:p-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  {renderSection()}
                </motion.div>
              </AnimatePresence>
            </div>
          </ScrollArea>
        </main>
      </div>
    </div>
  );
}
