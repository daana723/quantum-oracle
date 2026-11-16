import React, { useState, useCallback, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { History, Info, Sparkles, Sun, BarChart3, Moon, User, LayoutGrid, Calendar, Settings, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import CardBack from "@/components/oracle/CardBack";
import IntentSelector from "@/components/oracle/IntentSelector";
import SpreadSelector from "@/components/oracle/SpreadSelector";
import ReadingDisplay from "@/components/oracle/ReadingDisplay";
import SpreadReadingDisplay from "@/components/oracle/SpreadReadingDisplay";
import HistoryDrawer from "@/components/oracle/HistoryDrawer";
import InstallBanner from "@/components/oracle/InstallBanner";
import GuidedMeditation from "@/components/oracle/GuidedMeditation";
import HowItsBuilt from "@/components/oracle/HowItsBuilt";
import NotificationSettings from "@/components/oracle/NotificationSettings";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useReadingHistory } from "@/hooks/useReadingHistory";
import {
  selectCardWithIntent,
  selectEchoCards,
  type ThemeType,
  type TarotCard,
} from "@/data/tarotCards";
import { getDeck, getDeckMode, setDeckMode, type DeckMode } from "@/data/fullDeck";
import { getCurrentCosmicWeather } from "@/data/cosmicWeather";
import { type SpreadType, getCardCount } from "@/data/spreadMeanings";
import {
  primeEntropyPool,
  getLastEntropySource,
  type EntropySource,
} from "@/lib/quantumEntropy";
import QuantumEntropyBadge from "@/components/oracle/QuantumEntropyBadge";
import DecisionPanel from "@/components/oracle/DecisionPanel";
import UnstickFlow from "@/components/oracle/UnstickFlow";
import TrialBanner from "@/components/oracle/TrialBanner";
import { useTrial } from "@/hooks/useTrial";

type OracleState = "intent" | "meditation" | "cosmic-moment" | "hidden" | "collapsing" | "revealed";
type OracleMode = "reflection" | "decision" | "unstick";

const OracleScreen: React.FC = () => {
  const [state, setState] = useState<OracleState>("intent");
  const [mode, setMode] = useState<OracleMode>("reflection");
  const [selectedTheme, setSelectedTheme] = useState<ThemeType | null>(null);
  const [customIntent, setCustomIntent] = useState("");
  const [spreadType, setSpreadType] = useState<SpreadType>("single");
  const [deckMode, setDeckModeState] = useState<DeckMode>(getDeckMode);
  const changeDeckMode = useCallback((mode: DeckMode) => {
    setDeckMode(mode);
    setDeckModeState(mode);
  }, []);
  const [primaryCard, setPrimaryCard] = useState<TarotCard | null>(null);
  const [echoCards, setEchoCards] = useState<TarotCard[]>([]);
  const [spreadCards, setSpreadCards] = useState<TarotCard[]>([]);
  const [entropySource, setEntropySource] = useState<EntropySource>("local");
  const [poolSource, setPoolSource] = useState<EntropySource>("local");

  const { readings, saveReading, deleteReading, clearAllReadings } = useReadingHistory();
  const { unlocked, hasAccess, daysLeft, readingsLeft, consumeReading, unlockWithCode } = useTrial();

  const [cosmicWeather] = useState(() => getCurrentCosmicWeather());

  // Warm the quantum entropy pool so a draw never waits on the network
  useEffect(() => {
    primeEntropyPool();
    let ticks = 0;
    const id = window.setInterval(async () => {
      const { isQuantumPoolReady } = await import("@/lib/quantumEntropy");
      if (isQuantumPoolReady()) {
        setPoolSource("quantum");
        window.clearInterval(id);
      } else if (++ticks > 10) {
        window.clearInterval(id);
      }
    }, 700);
    return () => window.clearInterval(id);
  }, []);


  const handleProceedToCard = useCallback(() => {
    if (!hasAccess) return;
    setState("meditation");
  }, [hasAccess]);

  const handleMeditationComplete = useCallback(() => {
    setState("cosmic-moment");
    setTimeout(() => {
      setState("hidden");
    }, 2500);
  }, []);

  const handleCardClick = useCallback(() => {
    if (state !== "hidden") return;

    setState("collapsing");
    navigator.vibrate?.(15);

    setTimeout(async () => {
      const intent = selectedTheme || (customIntent ? null : null);
      const cardCount = getCardCount(spreadType);

      if (cardCount > 1) {
        // Draw N unique cards for the spread
        const drawn: TarotCard[] = [];
        for (let i = 0; i < cardCount; i++) {
          const card = await selectCardWithIntent(intent, drawn.map((c) => c.id), getDeck(deckMode));
          drawn.push(card);
        }
        setEntropySource(getLastEntropySource());
        setSpreadCards(drawn);
        setPrimaryCard(drawn[0]);
        setEchoCards(drawn.slice(1));

        saveReading(selectedTheme, customIntent || null, drawn[0], drawn.slice(1), spreadType);
      } else {
        const primary = await selectCardWithIntent(intent, [], getDeck(deckMode));
        const echoes = await selectEchoCards(primary, intent, 2, getDeck(deckMode));
        setEntropySource(getLastEntropySource());
        setPrimaryCard(primary);
        setEchoCards(echoes);

        saveReading(selectedTheme, customIntent || null, primary, echoes, "single");
      }

      consumeReading();

      setTimeout(() => {
        setState("revealed");
      }, 800);
    }, 700);
  }, [state, selectedTheme, customIntent, spreadType, deckMode, saveReading, consumeReading]);


  const handleNewReading = useCallback(() => {
    setState("intent");
    setSelectedTheme(null);
    setCustomIntent("");
    setPrimaryCard(null);
    setEchoCards([]);
    setSpreadCards([]);
  }, []);

  const getParticleColor = (index: number) => {
    const colors = [
      "bg-gold/20", "bg-gold/25", "bg-gold/20", "bg-gold/30",
      "bg-rose-400/20", "bg-rose-300/15", "bg-rose-500/20",
      "bg-amber-100/15",
    ];
    return colors[index % colors.length];
  };

  return (
    <>
    <Helmet>
      <title>Victorian Quantum Veil — Tarot Oracle & Cosmic Reflection</title>
      <meta name="description" content="A meditative tarot oracle blending quantum metaphor with cosmic astrology. Draw a card, explore planetary resonance, and reflect on archetypal wisdom." />
      <meta property="og:title" content="Victorian Quantum Veil — Tarot Oracle" />
      <meta property="og:description" content="A meditative tarot reflection oracle with quantum astrology and cosmic weather." />
      <meta property="og:type" content="website" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="Victorian Quantum Veil — Tarot Oracle" />
      <meta name="twitter:description" content="Draw a card from the quantum veil. Explore cosmic weather & planetary resonance." />
      <link rel="canonical" href="/" />
      <script type="application/ld+json">{JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Victorian Quantum Veil",
        description: "A meditative tarot oracle blending quantum metaphor with cosmic astrology.",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      })}</script>
    </Helmet>
    <div className="min-h-screen bg-cosmic bg-nebula-overlay bg-vignette flex flex-col relative">
      {/* Twinkling stars layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(20)].map((_, i) => (
          <div
            key={`star-${i}`}
            className="absolute w-0.5 h-0.5 bg-gold/40 rounded-full animate-twinkle"
            style={{
              left: `${10 + (i * 17) % 80}%`,
              top: `${5 + (i * 23) % 90}%`,
              animationDelay: `${i * 0.4}s`,
              animationDuration: `${2 + (i % 3)}s`,
            }}
          />
        ))}
        {[...Array(10)].map((_, i) => (
          <div
            key={`star-rose-${i}`}
            className="absolute w-0.5 h-0.5 bg-rose-300/30 rounded-full animate-twinkle"
            style={{
              left: `${20 + (i * 29) % 60}%`,
              top: `${15 + (i * 31) % 70}%`,
              animationDelay: `${i * 0.6 + 1}s`,
              animationDuration: `${2.5 + (i % 2)}s`,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="relative z-20 px-4 py-4 md:py-6 flex items-center justify-between">
        <HistoryDrawer
          readings={readings}
          onDeleteReading={deleteReading}
          onClearAll={clearAllReadings}
        >
          <Button
            variant="ghost"
            size="icon"
            className="text-gold/60 hover:text-gold hover:bg-gold/10"
          >
            <History className="h-5 w-5" />
          </Button>
        </HistoryDrawer>

        <div className="flex items-center gap-2">
          <Link
            to="/gallery"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Card Gallery"
          >
            <LayoutGrid className="h-5 w-5" />
          </Link>
          <Link
            to="/patterns"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Pattern Analytics"
          >
            <BarChart3 className="h-5 w-5" />
          </Link>
          <Link
            to="/lunar-calendar"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Lunar Calendar"
          >
            <Moon className="h-5 w-5" />
          </Link>
          <Link
            to="/birth-chart"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Birth Chart"
          >
            <User className="h-5 w-5" />
          </Link>
          <Link
            to="/daily"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Daily Oracle"
          >
            <Sun className="h-5 w-5" />
          </Link>
          <Link
            to="/rituals"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Ritual Calendar"
          >
            <Calendar className="h-5 w-5" />
          </Link>
          <Link
            to="/install"
            className="text-gold/60 hover:text-gold transition-colors"
            title="Install App"
          >
            <Download className="h-5 w-5" />
          </Link>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-gold/60 hover:text-gold hover:bg-gold/10"
                title="Settings"
                aria-label="Settings"
              >
                <Settings className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 max-w-[calc(100vw-2rem)] bg-card border-border space-y-5 max-h-[80vh] overflow-y-auto" align="end">
              <h2 className="font-display text-gold">Settings</h2>
              <div className="flex items-center justify-between gap-4 border-b border-border pb-5">
                <label htmlFor="full-deck-mode" className="font-body text-foreground">
                  Full deck mode
                  <span className="block text-sm text-muted-foreground">
                    {deckMode === "full" ? "Major + Minor Arcana · 78 cards" : "Major Arcana · 22 cards"}
                  </span>
                </label>
                <Switch id="full-deck-mode" checked={deckMode === "full"} onCheckedChange={(checked) => changeDeckMode(checked ? "full" : "major")} />
              </div>
              <NotificationSettings />
            </PopoverContent>
          </Popover>
          <h1 className="font-display text-lg md:text-xl text-gold-gradient tracking-widest">
            <span className="md:hidden">Quantum Veil</span>
            <span className="hidden md:inline">Victorian Quantum Veil</span>
          </h1>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-gold/60 hover:text-gold hover:bg-gold/10"
            >
              <Info className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-gold/30 max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display text-gold text-lg">
                About This Oracle
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 font-body text-foreground/80">
              <p>
                This is not fortune-telling. It is a reflection tool built for
                brains that stall — decision paralysis, looping thoughts, too many
                open tabs at once.
              </p>
              <p>
                Every draw is seeded by real quantum randomness measured at the
                Australian National University, so the shuffle is genuinely
                unbiased. What you do with it is entirely yours.
              </p>
              <p>
                Like quantum particles existing in superposition until observed,
                possibilities coexist until consciousness collapses them into experience.
                The cards you receive are not predictions—they are symbolic lenses
                through which to examine your inner landscape.
              </p>
              <p>
                The "echoes" represent paths not taken, parallel possibilities
                that remain ghostly real. Notice which resonates. Notice what you feel.
              </p>
              <p className="text-gold/60 italic text-sm">
                There are no answers here—only clearer questions.
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-8 relative z-10">
        {/* Intent selection phase */}
        {state === "intent" && (
          <div className="flex flex-col items-center gap-6 md:gap-10 animate-fade-in-up">
            <QuantumEntropyBadge source={poolSource} state="idle" />

            <TrialBanner
              unlocked={unlocked}
              daysLeft={daysLeft}
              readingsLeft={readingsLeft}
              onUnlock={unlockWithCode}
            />

            {/* Mode toggle */}
            <div className="inline-flex flex-wrap justify-center rounded-full border border-gold/30 p-1">
              {([
                { id: "reflection" as const, label: "Reflect" },
                { id: "decision" as const, label: "Decide (yes / no)" },
                { id: "unstick" as const, label: "Unstick (step by step)" },
              ]).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`px-4 py-1.5 rounded-full font-display text-sm tracking-wide transition-colors ${
                    mode === m.id
                      ? "bg-gold/15 text-gold"
                      : "text-gold/50 hover:text-gold/80"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <HowItsBuilt />

            {mode === "decision" ? (
              <DecisionPanel />
            ) : mode === "unstick" ? (
              <UnstickFlow />
            ) : (
              <>
                <div className="text-center space-y-2">
                  <h2 className="font-display text-xl md:text-2xl text-gold/90">
                    Set Your Intention
                  </h2>
                  <p className="font-body text-sm md:text-base text-muted-foreground italic">
                    What draws your attention inward?
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-2 max-w-md" aria-label="Sample intentions">
                  {([
                    { label: "Career pivot", theme: "career", text: "Should I pivot my career, and what is holding me back?" },
                    { label: "Creative block", theme: "self", text: "What would help me move through this creative block?" },
                    { label: "Too many choices", theme: "clarity", text: "I'm overwhelmed by options — what matters most right now?" },
                  ] as const).map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => { setSelectedTheme(p.theme); setCustomIntent(p.text); }}
                      className="px-3 py-1 rounded-full border border-gold/25 font-body text-sm text-gold/70 hover:text-gold hover:border-gold/60 transition-colors"
                    >
                      Try: {p.label}
                    </button>
                  ))}
                </div>

                <IntentSelector
                  selectedTheme={selectedTheme}
                  customIntent={customIntent}
                  onThemeSelect={setSelectedTheme}
                  onCustomIntentChange={setCustomIntent}
                />

                {/* Spread selector */}
                <SpreadSelector selected={spreadType} onSelect={setSpreadType} />

                {/* Deck selector: Major Arcana (default) or full 78-card deck */}
                <RadioGroup value={deckMode} onValueChange={(value) => { if (value === "major" || value === "full") changeDeckMode(value); }} aria-label="Deck" className="flex flex-wrap justify-center gap-4 font-display text-sm">
                  {([["major", "Major Arcana · 22"], ["full", "Full deck · 78"]] as const).map(([m, label]) => (
                    <div key={m} className="flex items-center gap-2">
                      <RadioGroupItem value={m} id={`deck-${m}`} />
                      <label htmlFor={`deck-${m}`} className="cursor-pointer text-gold">{label}</label>
                    </div>
                  ))}
                </RadioGroup>

                <button
                  onClick={handleProceedToCard}
                  disabled={!hasAccess}
                  className="
                    mt-4 px-8 py-3 rounded-full
                    font-display text-base tracking-wider
                    border border-gold/50 text-gold
                    bg-transparent hover:bg-gold/10 hover:border-gold
                    transition-all duration-300
                    disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent
                  "
                >
                  {hasAccess ? "Approach the Veil" : "Trial complete — unlock to draw"}
                </button>
                {!hasAccess && (
                  <p className="font-body text-xs text-muted-foreground italic max-w-xs text-center">
                    Decide (yes / no) and Unstick stay free, always. Card readings
                    reopen once you unlock.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* Guided Meditation */}
        {state === "meditation" && (
          <GuidedMeditation
            onComplete={handleMeditationComplete}
            onSkip={handleMeditationComplete}
          />
        )}

        {/* Cosmic Moment */}
        {state === "cosmic-moment" && (
          <div className="flex flex-col items-center gap-6 animate-fade-in-up text-center">
            <Sparkles className="w-8 h-8 text-gold/60 animate-gentle-pulse" />
            <div className="space-y-3">
              <p className="font-display text-lg md:text-xl text-gold/90">
                The veil opens during a {cosmicWeather.moonPhase}...
              </p>
              <p className="font-body text-sm md:text-base text-foreground/70 italic">
                {cosmicWeather.dominantElement.charAt(0).toUpperCase() + cosmicWeather.dominantElement.slice(1)} energies flow through this moment
              </p>
              {spreadType !== "single" && (
                <p className="font-body text-xs text-gold/50 italic mt-2">
                  {getCardCount(spreadType)} threads of fate await your observation…
                </p>
              )}
            </div>
          </div>
        )}

        {/* Hidden card phase */}
        {(state === "hidden" || state === "collapsing") && (
          <div className="flex flex-col items-center gap-6 md:gap-8 animate-fade-in-up">
            <QuantumEntropyBadge source={poolSource} state="idle" />
            {(selectedTheme || customIntent) && (
              <p className="font-body text-sm text-gold/60 italic">
                {customIntent || selectedTheme}
              </p>
            )}

            {spreadType !== "single" ? (
              <div className="flex items-center justify-center gap-2 md:gap-4 flex-wrap max-w-md">
                {Array.from({ length: getCardCount(spreadType) }).map((_, i) => {
                  const isCenterCard = i === Math.floor(getCardCount(spreadType) / 2);
                  return (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div
                        onClick={isCenterCard ? handleCardClick : undefined}
                        className={isCenterCard ? "cursor-pointer" : "opacity-50"}
                      >
                        <CardBack
                          onClick={isCenterCard ? handleCardClick : () => {}}
                          isAnimating={state === "collapsing"}
                          size={isCenterCard ? "full" : "small"}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <CardBack onClick={handleCardClick} isAnimating={state === "collapsing"} />
            )}

            <p className="font-body text-center text-sm md:text-base text-muted-foreground italic max-w-xs">
              {state === "collapsing"
                ? "The wave collapses…"
                : spreadType !== "single"
                ? "Focus your intention… then touch the center card to observe"
                : "Focus your intention… then touch to observe"}
            </p>
          </div>
        )}

        {/* Revealed phase */}
        {state === "revealed" && primaryCard && (
          <div className="w-full flex flex-col items-center">
            {spreadType !== "single" && spreadCards.length > 0 ? (
              <SpreadReadingDisplay
                cards={spreadCards}
                spreadType={spreadType}
                onNewReading={handleNewReading}
                intent={selectedTheme}
                customIntent={customIntent || null}
              />
            ) : (
              <ReadingDisplay
                primaryCard={primaryCard}
                echoCards={echoCards}
                onNewReading={handleNewReading}
                intent={selectedTheme}
                customIntent={customIntent || null}
              />
            )}
            <div className="mt-6 flex justify-center">
              <QuantumEntropyBadge source={entropySource} state="live" />
            </div>
          </div>
        )}

      </main>


      {/* Ambient particles */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className={`absolute w-1 h-1 rounded-full animate-float-particles ${getParticleColor(i)}`}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${i * 0.7}s`,
              animationDuration: `${8 + Math.random() * 4}s`,
            }}
          />
        ))}
      </div>
    </div>
    </>
  );
};

export default OracleScreen;
